#!/usr/bin/env bash
# One-time setup of an LMS host: a fresh Ubuntu LTS (or Debian) VM on any cloud.
#
#   sudo ./bootstrap-host.sh --role nonprod \
#     --ci-key   'ssh-ed25519 AAAA... lms-ci-nonprod' \
#     --admin-user ayush \
#     --admin-key  'ssh-ed25519 AAAA... ayush@laptop'
#
# What it does (safe to run again; each step skips what is already done):
#   1. Installs Docker Engine and the compose plugin from Docker's apt repository.
#   2. Creates the `deploy` user (docker group, no sudo, no password) with the CI public key.
#      CI connects as this user. Being in the docker group makes it root-equivalent on this
#      host, so its private key lives only in the GitHub Environment secrets.
#   3. Creates the admin user (sudo without a password, key login only) for you. Root login is
#      turned off in step 5, so this is how you get in to administer the host.
#   4. Turns on unattended security upgrades (no automatic reboot: check for
#      /var/run/reboot-required and reboot when it suits you).
#   5. Turns off SSH password and root login, but only once the admin user has a key.
#   6. Creates /opt/lms/edge and /opt/lms/<env> for this role's environments, owned by `deploy`,
#      and the shared `edge` Docker network.
#
# --role picks the environments: nonprod → sit, uat; prod → prod.
# Keep your current SSH session open until you have logged in as the admin user in a new one.
#
# Nothing here knows the cloud: inbound ports are left to the cloud firewall (Docker bypasses
# host firewalls like ufw for published ports anyway).

set -euo pipefail

DEPLOY_USER=deploy
LMS_ROOT=/opt/lms

usage() {
	sed -n '2,8p' "$0" | sed 's/^# \{0,1\}//'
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

role= ci_key= admin_user= admin_key=
while [[ $# -gt 0 ]]; do
	case "$1" in
	--role) role=${2-} && shift 2 ;;
	--ci-key) ci_key=${2-} && shift 2 ;;
	--admin-user) admin_user=${2-} && shift 2 ;;
	--admin-key) admin_key=${2-} && shift 2 ;;
	-h | --help) usage 0 ;;
	*) printf 'unknown argument: %s\n\n' "$1" >&2 && usage 1 ;;
	esac
done

case "$role" in
nonprod) envs=(sit uat) ;;
prod) envs=(prod) ;;
*) die "--role must be nonprod or prod" ;;
esac
[[ -n "$ci_key" ]] || die "--ci-key is required (the public half of the CI deploy key)"
[[ -n "$admin_user" ]] || die "--admin-user is required (your login once root login is off)"
[[ "$admin_user" =~ ^[a-z_][a-z0-9_-]*$ ]] || die "--admin-user must be a lowercase user name"
[[ "$admin_user" != "$DEPLOY_USER" && "$admin_user" != root ]] ||
	die "--admin-user must not be $DEPLOY_USER or root"

[[ $EUID -eq 0 ]] || die "run as root (sudo)"
[[ -r /etc/os-release ]] || die "cannot read /etc/os-release"
# shellcheck source=/dev/null
. /etc/os-release
[[ "$ID" == ubuntu || "$ID" == debian ]] || die "only Ubuntu and Debian are supported (found $ID)"

# Fail early on a mistyped key rather than locking anyone out.
check_key() {
	local tmp
	tmp=$(mktemp)
	printf '%s\n' "$2" >"$tmp"
	ssh-keygen -l -f "$tmp" >/dev/null 2>&1 || {
		rm -f "$tmp"
		die "$1 is not a valid SSH public key"
	}
	rm -f "$tmp"
}
check_key --ci-key "$ci_key"
[[ -z "$admin_key" ]] || check_key --admin-key "$admin_key"

export DEBIAN_FRONTEND=noninteractive

# Adds a public key to a user's authorized_keys unless it is already there.
add_key() {
	local user=$1 key=$2 home ssh_dir
	home=$(getent passwd "$user" | cut -d: -f6)
	ssh_dir=$home/.ssh
	install -d -m 700 -o "$user" -g "$user" "$ssh_dir"
	touch "$ssh_dir/authorized_keys"
	grep -qxF "$key" "$ssh_dir/authorized_keys" || printf '%s\n' "$key" >>"$ssh_dir/authorized_keys"
	chown "$user:$user" "$ssh_dir/authorized_keys"
	chmod 600 "$ssh_dir/authorized_keys"
}

# ---------------------------------------------------------------------------------------------
# 1. Docker Engine + compose plugin (https://docs.docker.com/engine/install/)
# ---------------------------------------------------------------------------------------------

log "Docker"
if command -v docker >/dev/null && docker compose version >/dev/null 2>&1; then
	echo "already installed: $(docker --version)"
else
	apt-get update -q
	apt-get install -yq ca-certificates curl
	install -m 0755 -d /etc/apt/keyrings
	curl -fsSL "https://download.docker.com/linux/$ID/gpg" -o /etc/apt/keyrings/docker.asc
	chmod a+r /etc/apt/keyrings/docker.asc
	cat >/etc/apt/sources.list.d/docker.sources <<EOF
Types: deb
URIs: https://download.docker.com/linux/$ID
Suites: ${UBUNTU_CODENAME:-$VERSION_CODENAME}
Components: stable
Signed-By: /etc/apt/keyrings/docker.asc
EOF
	apt-get update -q
	apt-get install -yq docker-ce docker-ce-cli containerd.io docker-compose-plugin
fi
systemctl enable --now docker

# ---------------------------------------------------------------------------------------------
# 2. deploy user (CI)
# ---------------------------------------------------------------------------------------------

log "User $DEPLOY_USER"
# useradd leaves the password locked, so this user can only log in with a key.
id "$DEPLOY_USER" >/dev/null 2>&1 || useradd --create-home --shell /bin/bash "$DEPLOY_USER"
usermod -aG docker "$DEPLOY_USER"
add_key "$DEPLOY_USER" "$ci_key"

# ---------------------------------------------------------------------------------------------
# 3. admin user (you)
# ---------------------------------------------------------------------------------------------

log "User $admin_user"
id "$admin_user" >/dev/null 2>&1 || useradd --create-home --shell /bin/bash "$admin_user"
usermod -aG sudo "$admin_user"
[[ -z "$admin_key" ]] || add_key "$admin_user" "$admin_key"
# No password to type: the user has none, and SSH keys are the only way in.
sudoers=/etc/sudoers.d/90-lms-admin
printf '%s ALL=(ALL) NOPASSWD:ALL\n' "$admin_user" >"$sudoers"
chmod 440 "$sudoers"
visudo -cf "$sudoers" >/dev/null || {
	rm -f "$sudoers"
	die "generated sudoers file is invalid"
}

# ---------------------------------------------------------------------------------------------
# 4. Unattended security upgrades
# ---------------------------------------------------------------------------------------------

log "Unattended upgrades"
apt-get install -yq unattended-upgrades
cat >/etc/apt/apt.conf.d/20auto-upgrades <<'EOF'
APT::Periodic::Update-Package-Lists "1";
APT::Periodic::Unattended-Upgrade "1";
EOF

# ---------------------------------------------------------------------------------------------
# 5. SSH: keys only, no root
# ---------------------------------------------------------------------------------------------

log "SSH hardening"
admin_keys=$(getent passwd "$admin_user" | cut -d: -f6)/.ssh/authorized_keys
if [[ ! -s "$admin_keys" ]]; then
	die "$admin_user has no SSH key yet, so SSH is left as it was. Run again with --admin-key."
fi
grep -qE '^\s*Include\s+/etc/ssh/sshd_config\.d/\*\.conf' /etc/ssh/sshd_config ||
	die "/etc/ssh/sshd_config does not include sshd_config.d/*.conf; harden it by hand"
# sshd keeps the first value it reads for each setting, so this file sorts first and wins over
# the image's own drop-ins (such as Ubuntu's 50-cloud-init.conf, which may allow passwords).
cat >/etc/ssh/sshd_config.d/00-lms-hardening.conf <<'EOF'
# Written by deploy/scripts/bootstrap-host.sh
PermitRootLogin no
PasswordAuthentication no
KbdInteractiveAuthentication no
PubkeyAuthentication yes
EOF
mkdir -p /run/sshd # sshd -t needs it; missing when sshd is socket-activated and idle
sshd -t || die "sshd config test failed; see above"
ssh_unit=ssh
systemctl list-unit-files ssh.service >/dev/null 2>&1 || ssh_unit=sshd
# Open sessions survive this. If sshd is idle (socket-activated), the next login reads it anyway.
systemctl try-reload-or-restart "$ssh_unit"

# ---------------------------------------------------------------------------------------------
# 6. Folders and the edge network
# ---------------------------------------------------------------------------------------------

log "Folders in $LMS_ROOT"
for dir in "$LMS_ROOT" "$LMS_ROOT/edge" "${envs[@]/#/$LMS_ROOT/}"; do
	install -d -m 750 -o "$DEPLOY_USER" -g "$DEPLOY_USER" "$dir"
	echo "$dir"
done

log "Docker network edge"
docker network inspect edge >/dev/null 2>&1 || docker network create edge >/dev/null
echo "ok"

cat <<EOF

Done. Next:
  1. In a NEW terminal, check you can log in:  ssh $admin_user@<this host>  and run  sudo true
  2. Become the deploy user to place files:     sudo -iu $DEPLOY_USER
  3. Put the edge stack in $LMS_ROOT/edge and each env's .env in $LMS_ROOT/<env>
     (deploy/README.md, "First-time setup: a host").
EOF
