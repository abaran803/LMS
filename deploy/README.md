# Deployment runbook

How to set up, release, roll back, back up and restore the LMS. The decisions behind this,
and the progress checklist, are in [DEPLOYMENT_PLAN.md](DEPLOYMENT_PLAN.md).

Setting up a new deployment from nothing? Follow the step-by-step
[deployment guide](guide/README.md) instead. This runbook is the short reference.

In the commands below, `<NONPROD_IP>` and `<PROD_IP>` are the hosts' addresses, `<admin>` is
your admin user on the host, and `<env>` is `sit`, `uat` or `prod`.

---

## Contents

1. [What runs where](#what-runs-where)
2. [First-time setup: GitHub](#first-time-setup-github)
3. [First-time setup: Linode](#first-time-setup-linode)
4. [First-time setup: a host](#first-time-setup-a-host)
5. [Releasing](#releasing)
6. [Rollback](#rollback)
7. [Backups](#backups)
8. [Restoring a backup](#restoring-a-backup)
9. [Day to day on the host](#day-to-day-on-the-host)

The first-time setup runs in this order: GitHub steps 1–3, then Linode, then each host, then
GitHub steps 4–5. The environment secrets need the hosts' addresses and keys.

---

## What runs where

| Host          | Environments | Address now                  | Files                                                         |
| ------------- | ------------ | ---------------------------- | ------------------------------------------------------------- |
| `lms-nonprod` | SIT, UAT     | `:8081` (SIT), `:8082` (UAT) | `/opt/lms/edge`, `/opt/lms/sit`, `/opt/lms/uat`, `backup.env` |
| `lms-prod`    | PROD         | `:80`                        | `/opt/lms/edge`, `/opt/lms/prod`, `backup.env`                |

Each `/opt/lms/<env>` holds:

| File                 | Written by           | What                                                      |
| -------------------- | -------------------- | --------------------------------------------------------- |
| `.env`               | You, once (mode 600) | App secrets and settings, from `deploy/env.example`       |
| `compose.yml`        | CI, every deploy     | The stack: postgres, migrate, api, web                    |
| `deploy.sh`          | CI, every deploy     | Pull, migrate, start, health check                        |
| `backup-db.sh`       | CI, every deploy     | Nightly dump to object storage                            |
| `versions.env`       | `deploy.sh`          | `SERVER_TAG` and `CLIENT_TAG` now running                 |
| `deploy-history.log` | `deploy.sh`          | One line per deploy: time, app, old → new version, result |
| `backup.log`         | cron                 | Output of the nightly backups                             |

---

## First-time setup: GitHub

Do this once (plan step 10).

1. **Release branches.** Create `release/server` and `release/client` from `main` and push them.
2. **Branch protection** (Settings → Rules → Rulesets) on `release/*` and `main`: require a pull
   request, block force pushes and deletion. If you also require status checks, note that
   `ci.yml` and `client.yml` only run when their app's files change, and a required check that
   never runs leaves the PR blocked.
3. **A CI key per host.** On your machine, outside the repo, so a private key can never be
   committed:

   ```bash
   mkdir -p ~/.ssh/lms && chmod 700 ~/.ssh/lms
   ssh-keygen -t ed25519 -N '' -C lms-ci-nonprod -f ~/.ssh/lms/lms-ci-nonprod
   ssh-keygen -t ed25519 -N '' -C lms-ci-prod -f ~/.ssh/lms/lms-ci-prod
   ```

   The `.pub` halves go to `bootstrap-host.sh --ci-key`. The private halves go to GitHub (next
   step) and are then deleted from your machine.

4. **Environments** (Settings → Environments): `sit`, `uat`, `prod`.

   | Kind     | Name                 | Value                                                                      |
   | -------- | -------------------- | -------------------------------------------------------------------------- |
   | Secret   | `DEPLOY_SSH_KEY`     | The private CI key of that environment's host                              |
   | Secret   | `DEPLOY_HOST`        | `<NONPROD_IP>` for sit and uat, `<PROD_IP>` for prod                       |
   | Secret   | `DEPLOY_USER`        | `deploy`                                                                   |
   | Secret   | `DEPLOY_KNOWN_HOSTS` | The host key line (see below)                                              |
   | Variable | `APP_URL`            | `http://<NONPROD_IP>:8081`, `http://<NONPROD_IP>:8082`, `http://<PROD_IP>` |

   On `prod`, also add yourself as a **required reviewer** and limit deployment branches and tags
   to `server-v*` and `client-v*` tags plus the release branches.

   For `DEPLOY_KNOWN_HOSTS`, run `ssh-keyscan -t ed25519 <host>` and check that its key matches
   the one the host itself reports. Only then use the keyscan line. Per VM:

   ```bash
   # In that VM's LISH console (Linode web console). The first line proves which VM it is.
   hostname -I; ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub
   # On your machine, for the same IP.
   ssh-keyscan -t ed25519 <host> 2>/dev/null | ssh-keygen -lf -
   ```

   Compare only lines that belong to the same VM. The two VMs have different keys by design, and
   their IPs may differ in the last digit only, so check the IP before you compare. If the
   fingerprints of one VM differ, stop: something may sit between you and the host.

   With the [GitHub CLI](https://cli.github.com/), `gh secret set` reads the value from a file
   or stdin, so the private key is never pasted:

   ```bash
   gh secret set DEPLOY_SSH_KEY --env sit < ~/.ssh/lms/lms-ci-nonprod
   ssh-keyscan -t ed25519 <NONPROD_IP> 2>/dev/null | gh secret set DEPLOY_KNOWN_HOSTS --env sit
   gh secret set DEPLOY_HOST --env sit --body <NONPROD_IP>
   gh variable set APP_URL --env sit --body http://<NONPROD_IP>:8081
   gh secret list --env sit; gh variable list --env sit   # check
   ```

   Before you delete `~/.ssh/lms`, test each key the way CI uses it. It must print the host's
   name, and each key must be refused by the other host:

   ```bash
   ssh -i ~/.ssh/lms/lms-ci-nonprod -o IdentitiesOnly=yes deploy@<NONPROD_IP> hostname
   ssh -i ~/.ssh/lms/lms-ci-prod -o IdentitiesOnly=yes deploy@<PROD_IP> hostname
   ```

   `Permission denied (publickey)` means the host's `/home/deploy/.ssh/authorized_keys` doesn't
   hold that key. In LISH, `sudo ssh-keygen -lf /home/deploy/.ssh/authorized_keys` must print
   the same fingerprint as `ssh-keygen -lf ~/.ssh/lms/lms-ci-<role>.pub` does locally. If it
   doesn't, or reports "not a public key file", rewrite it. LISH can break a long paste, so
   paste this as one line:

   ```bash
   printf '%s\n' '<contents of lms-ci-<role>.pub>' | sudo tee /home/deploy/.ssh/authorized_keys >/dev/null && sudo chown deploy:deploy /home/deploy/.ssh/authorized_keys && sudo chmod 600 /home/deploy/.ssh/authorized_keys && sudo ssh-keygen -lf /home/deploy/.ssh/authorized_keys
   ```

5. **Image access.** After the first release, the packages `lms-server`, `lms-server-migrate`
   and `lms-client` appear under your GitHub profile → Packages. Either make each one public
   (Package settings → Change visibility), or log the hosts in with a read-only token (see
   [the host setup](#first-time-setup-a-host), step 6).

---

## First-time setup: Linode

Do this once, in the Linode Cloud Manager (plan step 11). This is the only part of the setup
that knows the provider. On another cloud, make the same things there.

1. **Two VMs** (Linodes), Ubuntu 24.04 LTS, labelled `lms-nonprod` and `lms-prod`. Add your
   own SSH key for root, which `bootstrap-host.sh` needs. Note each one's IPv4 address. They
   can differ in the last digit only, so write down which is which.

2. **A Cloud Firewall per VM**, attached to its Linode. Inbound policy Drop, outbound Accept.
   Inbound rules, all TCP from any address:

   | VM            | Ports                                      |
   | ------------- | ------------------------------------------ |
   | `lms-nonprod` | 22, 8081 (SIT), 8082 (UAT)                 |
   | `lms-prod`    | 22, 80, 443 (443 is unused until a domain) |

   Leave 22 open to all: GitHub's runners deploy over SSH and their addresses change. Key-only
   login, set up by the bootstrap, is what protects it. Click **Save Changes** after editing
   the rules. Until you do, the firewall still applies its old rules.

3. **Object Storage, for backups.** Create one bucket in the VMs' region, then one access key
   per host, each limited to that bucket with read/write. The bucket's endpoint and the
   host's key go into that host's `backup.env` (see [the host setup](#first-time-setup-a-host),
   step 5). A separate key per host means you can revoke one without touching the other.

After the bootstrap, give each VM its name. Ubuntu images start as `localhost`, which makes
the two consoles look the same:

```bash
sudo hostnamectl set-hostname lms-nonprod   # or lms-prod
```

---

## First-time setup: a host

Do this once per VM (plan step 11). The host needs Ubuntu LTS or Debian, and a cloud firewall
allowing inbound 22, plus 8081 and 8082 on non-prod, or 80 and 443 on prod.

1. **Bootstrap**, as root, from your machine:

   ```bash
   # The script and the two public keys (the CI key's, and your own as admin).
   scp deploy/scripts/bootstrap-host.sh ~/.ssh/lms/lms-ci-nonprod.pub ~/.ssh/id_ed25519.pub root@<host>:
   ssh root@<host>
   bash bootstrap-host.sh --role nonprod \
     --ci-key "$(cat lms-ci-nonprod.pub)" \
     --admin-user <admin> --admin-key "$(cat id_ed25519.pub)"
   ```

   On the prod host, use `--role prod` and `~/.ssh/lms/lms-ci-prod.pub`. Keep this session open, and in a
   **new** terminal check that `ssh <admin>@<host>` and `sudo true` work. Root login is off
   from now on.

2. **Copy the deploy files** to your admin user's home, from the repo root:

   ```bash
   scp -r deploy/edge deploy/env.example deploy/backup.env.example <admin>@<host>:
   ```

3. **Edge stack.** On the host:

   ```bash
   sudo cp -r ~/edge/. /opt/lms/edge/ && sudo chown -R deploy:deploy /opt/lms/edge
   sudo -iu deploy
   cd /opt/lms/edge && cp env.example .env && nano .env   # EDGE_HOST=nonprod or prod
   docker compose up -d
   ```

   Until the first deploy, each site answers `502`. That is expected.

   `EDGE_HOST` must match the VM's role. With `nonprod` on the prod VM, Caddy serves only
   8081 and 8082, and `:80` gets no reply at all. Caddy reads `.env` only when its container
   starts, so a reload doesn't pick up a change. After editing `.env`, recreate it and check:

   ```bash
   docker compose up -d --force-recreate
   docker compose exec caddy printenv EDGE_HOST
   ```

4. **Each environment's `.env`** (sit and uat on non-prod, prod on prod), still as `deploy`.
   First copy the template where `deploy` can read it: as `<admin>`,
   `sudo install -o deploy -g deploy -m 600 ~/env.example /opt/lms/<env>/.env`. Then, as
   `deploy`, edit `/opt/lms/<env>/.env`. Set `DEPLOY_ENV`, `IMAGE_PREFIX`, `CLIENT_URL`, and
   generate every secret fresh for each environment. This fills in all three, as `deploy`:

   ```bash
   cd /opt/lms/<env>
   sed -i \
     -e "s|^POSTGRES_PASSWORD=.*|POSTGRES_PASSWORD=$(openssl rand -hex 32)|" \
     -e "s|^JWT_ACCESS_SECRET=.*|JWT_ACCESS_SECRET=$(openssl rand -base64 48 | tr -d '\n=/+')|" \
     -e "s|^JWT_REFRESH_SECRET=.*|JWT_REFRESH_SECRET=$(openssl rand -base64 48 | tr -d '\n=/+')|" \
     .env
   grep -c change-me .env   # 0 once everything is filled in
   ```

   Run it once, before the first deploy. Postgres reads `POSTGRES_PASSWORD` only when it
   creates its data volume, so a new value later locks the API out of the database.
   `CLIENT_URL` must match the edge address: `http://<NONPROD_IP>:8081` (sit),
   `http://<NONPROD_IP>:8082` (uat), `http://<PROD_IP>` (prod).

5. **Backups** (prod host, and UAT on non-prod), as `<admin>`:
   `sudo install -o deploy -g deploy -m 600 ~/backup.env.example /opt/lms/backup.env`, then fill
   it in as `deploy`. Create the bucket and a key limited to it in the cloud console first. Add
   the cron job after the first server deploy, as described in [Backups](#backups).

6. **Private images only:** log in to GHCR once as `deploy`, with a classic token that has only
   `read:packages`:

   ```bash
   docker login ghcr.io -u <github-user>   # paste the token as the password
   ```

---

## Releasing

Full steps are in the plan, under [Releasing (manual)](DEPLOYMENT_PLAN.md#releasing-manual). In short:

```bash
# main → release/server by pull request, then:
git switch release/server && git pull
git tag -a server-v2.1.0-sit.1 -m "server 2.1.0 SIT build 1" && git push origin server-v2.1.0-sit.1
# SIT ok →  server-v2.1.0-uat.1      UAT ok →  server-v2.1.0   (prod waits for your approval)
```

The client is the same with `release/client` and `client-v…`. Follow the run in the Actions
tab. A failed deploy prints the version to roll back to.

---

## Rollback

Redeploy an earlier image. Nothing is rebuilt, and no tag is needed.

1. Find the version: `/opt/lms/<env>/deploy-history.log` on the host, or the repo's tags.
2. Actions → **Deploy** → Run workflow. Pick the **release branch of that app** as the branch
   (it supplies the `compose.yml` uploaded to the host), then the app, environment and version
   (the tag without its prefix: `server-v2.1.0` → `2.1.0`).

Migrations are written to work with the previous API version, so the database stays as it is.

---

## Backups

`backup-db.sh` dumps one environment's database with `pg_dump` and uploads it with rclone to
`<BACKUP_BUCKET>/<env>/lms-<env>-<time>.dump`. It then deletes dumps there older than
`BACKUP_KEEP_DAYS`. It runs nightly from the `deploy` user's crontab, for prod and uat.

**Turn it on** once the environment has had its first server deploy, so the script is on the
host and Postgres is running. As `deploy`, run `crontab -e` and add the line for each
environment on that host:

```cron
# prod host (times are the host's clock, UTC on most cloud images)
15 3 * * * bash /opt/lms/prod/backup-db.sh --env prod >> /opt/lms/prod/backup.log 2>&1
# non-prod host
45 3 * * * bash /opt/lms/uat/backup-db.sh --env uat >> /opt/lms/uat/backup.log 2>&1
```

**Run one now**, for example before a risky release:

```bash
bash /opt/lms/prod/backup-db.sh --env prod
```

**Check them:**

```bash
tail -n 20 /opt/lms/prod/backup.log
docker run --rm --env-file /opt/lms/backup.env rclone/rclone:1 lsl backup:<BACKUP_BUCKET>/prod
```

Nothing alerts on a failed backup yet, so look at `backup.log` now and then.

---

## Restoring a backup

Restoring replaces the environment's whole database with the dump. Try it on SIT first (plan
step 13). As `deploy`, in the environment's folder:

```bash
cd /opt/lms/<env>
compose() { docker compose --env-file .env --env-file versions.env "$@"; }

# 1. Pick a dump, and download it here.
docker run --rm --env-file /opt/lms/backup.env rclone/rclone:1 lsl backup:<BACKUP_BUCKET>/<from-env>
docker run --rm --user "$(id -u):$(id -g)" --env-file /opt/lms/backup.env -v "$PWD:/data" \
  rclone/rclone:1 copyto backup:<BACKUP_BUCKET>/<from-env>/<file>.dump /data/restore.dump

# 2. Stop the API, so nothing writes during the restore.
compose stop api

# 3. Restore: drop what is there and load the dump, all in one transaction.
compose exec -T postgres pg_restore -U lms -d lms --clean --if-exists --no-owner \
  --single-transaction < restore.dump

# 4. Bring the schema up to the running API's version (the dump may be older), then start it.
compose run --rm migrate
compose up -d --wait api
compose exec -T api wget -q -O - http://127.0.0.1:3000/health/ready

rm restore.dump
```

`<from-env>` may be another environment's folder, for example a prod dump restored into SIT.
In that case the data is real users' data: treat SIT accordingly, and delete it after the test.

---

## Day to day on the host

As `deploy`, in `/opt/lms/<env>`, with
`compose() { docker compose --env-file .env --env-file versions.env "$@"; }`:

| To                    | Run                                                                                        |
| --------------------- | ------------------------------------------------------------------------------------------ |
| See what runs         | `compose ps` and `cat versions.env`                                                        |
| Read logs             | `compose logs -f --tail 100 api` (or `web`, `postgres`)                                    |
| Apply a `.env` change | `compose up -d api` (the API reads `.env` only at start)                                   |
| Open a database shell | `compose exec postgres psql -U lms -d lms`                                                 |
| Edge logs             | `cd /opt/lms/edge && docker compose logs -f caddy`                                         |
| Reload Caddy config   | `cd /opt/lms/edge && docker compose exec caddy caddy reload --config /etc/caddy/Caddyfile` |
| Disk use              | `df -h /` and `docker system df`                                                           |

Moving to a domain: see [IP now, domain later](DEPLOYMENT_PLAN.md#ip-now-domain-later).
