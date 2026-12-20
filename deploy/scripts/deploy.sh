#!/usr/bin/env bash
# Deploys one app version to one environment on this host. CI runs it over SSH as `deploy`
# (see .github/workflows/deploy.yml), after uploading this script and compose.yml next to the
# environment's .env:
#
#   bash /opt/lms/sit/deploy.sh --env sit --app server --version 2.1.0-sit.1
#
#   server: pull api + migrate → prisma migrate deploy → start api → wait for healthy → /health/ready
#   client: pull web → start web → wait for healthy
#
# Only the named app's services are touched: a server deploy never restarts web, and the other
# way round. The deployed versions are written to versions.env (SERVER_TAG, CLIENT_TAG) and
# every deploy is appended to deploy-history.log, so you can see what ran before and roll back
# by deploying that version again.
#
# Nothing here knows the cloud: it needs only Docker with the compose plugin and flock.

set -Eeuo pipefail # -E: the ERR trap also fires inside functions

LMS_ROOT=${LMS_ROOT:-/opt/lms}
# Seconds `up --wait` waits for the containers to report healthy. The API's healthcheck has a
# 15 s start period and a 30 s interval, so a healthy start takes up to about 45 s.
WAIT_TIMEOUT=${WAIT_TIMEOUT:-180}

usage() {
	sed -n '2,7p' "$0" | sed 's/^# \{0,1\}//'
	exit "${1:-0}"
}

log() { printf '\n==> %s\n' "$*"; }
die() {
	printf 'error: %s\n' "$*" >&2
	exit 1
}

# ---------------------------------------------------------------------------------------------
# Arguments and checks
# ---------------------------------------------------------------------------------------------

env= app= version=
while [[ $# -gt 0 ]]; do
	case "$1" in
	--env) env=${2-} && shift 2 ;;
	--app) app=${2-} && shift 2 ;;
	--version) version=${2-} && shift 2 ;;
	-h | --help) usage 0 ;;
	*) printf 'unknown argument: %s\n\n' "$1" >&2 && usage 1 ;;
	esac
done

[[ "$env" =~ ^(sit|uat|prod)$ ]] || die "--env must be sit, uat or prod"
[[ "$app" =~ ^(server|client)$ ]] || die "--app must be server or client"
# The image tag: the release tag without its app prefix and "v" (server-v2.1.0-uat.1 → 2.1.0-uat.1).
[[ "$version" =~ ^[0-9]+\.[0-9]+\.[0-9]+(-(sit|uat)\.[0-9]+)?$ ]] ||
	die "--version must look like 2.1.0, 2.1.0-sit.1 or 2.1.0-uat.1 (got '$version')"

dir=$LMS_ROOT/$env
[[ -d "$dir" ]] || die "$dir does not exist; run bootstrap-host.sh for this host's role"
cd "$dir"
[[ -f compose.yml ]] || die "$dir/compose.yml is missing (CI uploads it before running this)"
[[ -f .env ]] || die "$dir/.env is missing; create it from deploy/env.example"

# One deploy at a time per environment, also when someone runs this by hand during a CI deploy.
exec 9>.deploy.lock
flock -n 9 || die "another deploy to $env is running"

# ---------------------------------------------------------------------------------------------
# Versions
# ---------------------------------------------------------------------------------------------

# Last value of KEY in versions.env, or nothing if the file or the key is missing.
read_version() { [[ -f versions.env ]] && sed -n "s/^$1=//p" versions.env | tail -n 1 || true; }

server_tag=$(read_version SERVER_TAG)
client_tag=$(read_version CLIENT_TAG)
if [[ "$app" == server ]]; then
	previous=$server_tag
	server_tag=$version
else
	previous=$client_tag
	client_tag=$version
fi

# compose.yml requires both tags just to read the file. Before the other app's first deploy
# there is no tag for it, so a placeholder fills the gap: it is never pulled or started, because
# only this app's services are touched. Exported variables win over env files in compose.
export SERVER_TAG=${server_tag:-not-deployed}
export CLIENT_TAG=${client_tag:-not-deployed}

compose() { docker compose --env-file .env "$@"; }

# Records what is running. Written just before the new containers start, so it matches them
# even when the health check that follows fails.
write_versions() {
	local tmp
	tmp=$(mktemp versions.env.XXXXXX)
	{
		echo "# Written by deploy.sh. The image versions this environment runs."
		[[ -z "$server_tag" ]] || echo "SERVER_TAG=$server_tag"
		[[ -z "$client_tag" ]] || echo "CLIENT_TAG=$client_tag"
	} >"$tmp"
	chmod 644 "$tmp"
	mv "$tmp" versions.env
}

record_history() {
	printf '%s %s %s %s -> %s %s\n' "$(date -u +%FT%TZ)" "$env" "$app" "${previous:-none}" \
		"$version" "$1" >>deploy-history.log
}

on_error() {
	record_history failed
	printf '\nerror: deploying %s %s to %s failed (see above).\n' "$app" "$version" "$env" >&2
	if [[ -n "$previous" ]]; then
		printf 'Previous %s version: %s. Roll back by deploying it again (Deploy workflow).\n' \
			"$app" "$previous" >&2
	fi
}
trap on_error ERR

# ---------------------------------------------------------------------------------------------
# Deploy
# ---------------------------------------------------------------------------------------------

printf 'Deploying %s %s to %s (was: %s)\n' "$app" "$version" "$env" "${previous:-not deployed}"

if [[ "$app" == server ]]; then
	# A failed pull usually means a wrong version, or private packages without
	# `docker login ghcr.io` done once as this user.
	log "Pull"
	compose pull api migrate

	# Starts postgres first if it is not running (migrate depends on it being healthy).
	log "Migrate"
	compose run --rm migrate

	log "Start api"
	write_versions
	compose up -d --wait --wait-timeout "$WAIT_TIMEOUT" postgres api

	# The container healthcheck is liveness only; readiness also checks the database.
	log "Readiness"
	ready=
	for _ in 1 2 3 4 5; do
		if compose exec -T api wget -q -O - http://127.0.0.1:3000/health/ready; then
			ready=1
			break
		fi
		sleep 3
	done
	echo
	[[ -n "$ready" ]] || false
else
	log "Pull"
	compose pull web

	# --no-deps: leave the API as it is. nginx resolves the API per request, so web starts and
	# serves the app even before the server's first deploy.
	log "Start web"
	write_versions
	compose up -d --no-deps --wait --wait-timeout "$WAIT_TIMEOUT" web
fi

trap - ERR
record_history ok

# Unused images older than 14 days, so old versions don't fill a small disk. A rollback to one
# of them pulls it from the registry again.
log "Clean up"
docker image prune -af --filter until=336h >/dev/null
echo "ok"

printf '\nDeployed %s %s to %s.\n' "$app" "$version" "$env"
