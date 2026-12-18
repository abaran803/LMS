#!/usr/bin/env bash
# Dumps one environment's Postgres and uploads the dump to S3-compatible object storage, then
# deletes dumps there older than BACKUP_KEEP_DAYS (default 14). Cron runs it nightly as `deploy`:
#
#   bash /opt/lms/prod/backup-db.sh --env prod
#
# CI uploads this script next to compose.yml on every deploy, so it matches the deployed code.
# The bucket and its keys come from /opt/lms/backup.env (see deploy/backup.env.example), never
# from the environment's .env: the API container loads that whole file, and the storage keys
# must not end up inside it.
#
# Dumps use pg_dump's custom format (compressed; restore with pg_restore) and land in
#   <BACKUP_BUCKET>/<env>/lms-<env>-<UTC time>.dump
# Restoring is described in deploy/README.md.
#
# Nothing here knows the cloud: it needs Docker and flock. The upload runs rclone in a throwaway
# container, which talks to any S3-compatible store (and many others) by config alone.

set -Eeuo pipefail

LMS_ROOT=${LMS_ROOT:-/opt/lms}
CONFIG=${BACKUP_CONFIG:-$LMS_ROOT/backup.env}
# Pinned to rclone 1; a minor update is picked up on the next pull.
RCLONE_IMAGE=rclone/rclone:1
# The rclone remote that backup.env defines through RCLONE_CONFIG_BACKUP_* variables.
REMOTE=backup

usage() {
	sed -n '2,6p' "$0" | sed 's/^# \{0,1\}//'
	exit "${1:-0}"
}

log() { printf '%s %s\n' "$(date -u +%FT%TZ)" "$*"; }
die() {
	log "error: $*" >&2
	exit 1
}
trap 'log "error: backup of ${env:-?} failed (see above)" >&2' ERR

# ---------------------------------------------------------------------------------------------
# Arguments and checks
# ---------------------------------------------------------------------------------------------

env=
while [[ $# -gt 0 ]]; do
	case "$1" in
	--env) env=${2-} && shift 2 ;;
	-h | --help) usage 0 ;;
	*) printf 'unknown argument: %s\n\n' "$1" >&2 && usage 1 ;;
	esac
done

[[ "$env" =~ ^(sit|uat|prod)$ ]] || die "--env must be sit, uat or prod"

dir=$LMS_ROOT/$env
[[ -d "$dir" ]] || die "$dir does not exist"
[[ -f "$CONFIG" ]] || die "$CONFIG is missing; create it from deploy/backup.env.example"

# Last value of KEY in the config file (docker --env-file format: KEY=value, no quotes).
config_value() { sed -n "s/^$1=//p" "$CONFIG" | tail -n 1; }

bucket=$(config_value BACKUP_BUCKET)
keep_days=$(config_value BACKUP_KEEP_DAYS)
keep_days=${keep_days:-14}
[[ -n "$bucket" ]] || die "set BACKUP_BUCKET in $CONFIG"
[[ "$keep_days" =~ ^[1-9][0-9]*$ ]] || die "BACKUP_KEEP_DAYS must be a whole number of days"

# One backup at a time per environment (a slow upload must not overlap the next night's run).
exec 9>"$dir/.backup.lock"
flock -n 9 || die "another backup of $env is running"

# The environment's Postgres container, found by the labels compose puts on it. This avoids
# reading compose.yml, which needs versions.env and every variable just to parse.
postgres=$(docker ps -q \
	--filter "label=com.docker.compose.project=lms-$env" \
	--filter "label=com.docker.compose.service=postgres" \
	--filter status=running)
[[ -n "$postgres" ]] || die "the postgres container of lms-$env is not running"

# ---------------------------------------------------------------------------------------------
# Dump, check, upload, prune
# ---------------------------------------------------------------------------------------------

# Next to the environment, on the same disk; removed on exit whatever happens.
work=$(mktemp -d "$dir/.backup.XXXXXX")
trap 'rm -rf "$work"' EXIT

name=lms-$env-$(date -u +%Y%m%dT%H%M%SZ).dump

log "Dump lms-$env"
# pg_dump runs inside the Postgres container, so its version always matches the server's.
docker exec "$postgres" pg_dump -U lms -d lms --format=custom >"$work/$name"

# A truncated or empty dump fails here instead of replacing a good one in the bucket.
docker exec -i "$postgres" pg_restore --list <"$work/$name" >/dev/null
log "Dump ok: $(du -h "$work/$name" | cut -f1)"

# rclone runs as this user, so it can read the dump (mode 600) and never writes files as root.
rclone() {
	docker run --rm --user "$(id -u):$(id -g)" --env-file "$CONFIG" \
		-v "$work:/data:ro" "$RCLONE_IMAGE" "$@"
}

log "Upload to $REMOTE:$bucket/$env/$name"
rclone copyto "/data/$name" "$REMOTE:$bucket/$env/$name"

# Only after a successful upload, so the newest dump is always there even if backups stopped
# for longer than the retention. Only this script's files are touched.
log "Delete dumps older than $keep_days days"
rclone delete --min-age "${keep_days}d" --include "lms-$env-*.dump" "$REMOTE:$bucket/$env"

log "Backup of $env done: $name"
