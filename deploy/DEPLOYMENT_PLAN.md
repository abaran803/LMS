# Deployment plan

How the LMS (`client/` and `server/`) is built, released and deployed. The first target is
Linode (Akamai Cloud), but the setup is meant to move to any cloud with little work.

- **Status:** in progress. Progress is tracked in [Implementation steps](#implementation-steps).
- **Branch for this work:** `chore/deployment-pipeline`.

---

## Contents

1. [Guiding rule: keep the cloud replaceable](#guiding-rule-keep-the-cloud-replaceable)
2. [Decisions at a glance](#decisions-at-a-glance)
3. [Environments: SIT, UAT, PROD](#environments-sit-uat-prod)
4. [Branches and tags](#branches-and-tags)
5. [Pipeline flow](#pipeline-flow)
6. [Hosts and runtime layout](#hosts-and-runtime-layout)
7. [IP now, domain later](#ip-now-domain-later)
8. [Secrets and configuration](#secrets-and-configuration)
9. [Database and backups](#database-and-backups)
10. [Rollback](#rollback)
11. [Repository layout](#repository-layout)
12. [Changes needed in the existing code](#changes-needed-in-the-existing-code)
13. [Implementation steps](#implementation-steps)
14. [Moving to another cloud](#moving-to-another-cloud)
15. [All options considered](#all-options-considered)

---

## Guiding rule: keep the cloud replaceable

Only two layers know which cloud we are on:

1. **Provisioning:** creating the VMs, the firewall and (later) DNS records.
2. **Host address in the deploy step:** the IP or hostname that CI connects to over SSH.

Everything else stays the same on any cloud: the Docker images, the registry (GHCR), the
compose files, the Caddy config, the version tags and the GitHub Actions workflows. A host
is just "a Linux VM with Docker and SSH".

---

## Decisions at a glance

| #   | Topic               | Decision                                                                                                  |
| --- | ------------------- | --------------------------------------------------------------------------------------------------------- |
| 1   | Release flow        | Manual tags on the release branches, with an app prefix; CI checks that the tag is on its release branch  |
| 2   | Runtime             | Linode VMs running Docker Compose (no Kubernetes)                                                         |
| 3   | Database            | Postgres in a container per environment, on a named volume, with nightly `pg_dump` to Object Storage      |
| 4   | Image registry      | GitHub Container Registry (GHCR)                                                                          |
| 5   | Deploy mechanism    | GitHub Actions SSH into the host and run `docker compose pull` + `up -d` for the one service that changed |
| 6   | Provisioning        | By hand in the Linode console plus a bootstrap script; Terraform/OpenTofu later                           |
| 7   | Reverse proxy / TLS | Caddy in front of each host; plain HTTP on the IP now, automatic HTTPS once a domain is set               |
| 8   | Environments        | SIT, UAT, PROD                                                                                            |
| 9   | Secrets             | The app `.env` lives only on the host (placed once by hand); CI holds only the SSH key and host address   |
| —   | `main` → release    | By pull request                                                                                           |
| —   | Image build in CI   | Docker's official actions (`login`, `setup-buildx`, `build-push`) with the GitHub Actions layer cache     |
| —   | Backup upload       | rclone in a throwaway container; dumps are not encrypted client-side (private bucket, bucket-scoped key)  |
| —   | Release verify      | The release workflows call `ci.yml` / `client.yml` (`workflow_call`), so a release runs the same checks   |
| —   | Later upgrade       | Release-please (automatic version bump + changelog from conventional commits)                             |

---

## Environments: SIT, UAT, PROD

| Env  | Purpose                            | Host          | Address now (IP only)      | Address later (domain) | Approval before deploy |
| ---- | ---------------------------------- | ------------- | -------------------------- | ---------------------- | ---------------------- |
| SIT  | System integration testing (yours) | `lms-nonprod` | `http://<NONPROD_IP>:8081` | `https://sit.<domain>` | No                     |
| UAT  | User acceptance testing (testers)  | `lms-nonprod` | `http://<NONPROD_IP>:8082` | `https://uat.<domain>` | No (optional)          |
| PROD | Real users                         | `lms-prod`    | `http://<PROD_IP>`         | `https://<domain>`     | Yes                    |

- **Two VMs.** SIT and UAT share one non-production VM; PROD gets its own VM, so testing
  can never slow down or break production. A 2 GB Linode for non-prod and a 1–2 GB Linode
  for prod are enough to start. Check current prices in the Linode console.
- **Fully separate stacks.** Each environment has its own Postgres, API, web container,
  data volume and `.env`. Only Caddy (the front door) is shared on a host.
- **The same images go everywhere.** The client bundle uses the same-origin path `/api/v1`,
  so one client image works in every environment. Only runtime env vars differ.
- **Approvals** use GitHub Environments (`sit`, `uat`, `prod`). PROD has a required reviewer
  (you), so a PROD tag waits for your approval in the Actions tab before it deploys. The repo
  is public, so required reviewers are free.

---

## Branches and tags

### Branches

```
feature/* ──PR──▶ main ──PR──▶ release/server   (server releases)
                       └─PR──▶ release/client   (client releases)
```

- `main` is the integration branch, as today.
- `release/server` and `release/client` receive changes **only through pull requests
  from `main`**. Protect both branches: no direct pushes and no force pushes.
- Each app is released on its own schedule.

### Tags decide the environment

Tags are made on the release branch's head commit, with an app prefix and a SemVer version:

| Tag                     | Deploys to | Notes                                                   |
| ----------------------- | ---------- | ------------------------------------------------------- |
| `server-v2.1.0-sit.1`   | SIT        | Pre-release; bump `.2`, `.3` … for each new SIT build   |
| `server-v2.1.0-uat.1`   | UAT        | Pre-release; bump `.2`, `.3` … for each new UAT build   |
| `server-v2.1.0`         | PROD       | The final release, usually on the commit UAT signed off |
| `client-v1.4.0-sit.1` … | same rules | The client uses the `client-` prefix                    |

- The workflow **refuses to deploy** if the tagged commit is not on the matching release
  branch (`server-*` → `release/server`, `client-*` → `release/client`).
- SemVer sorts these correctly: `2.1.0-sit.1 < 2.1.0-uat.1 < 2.1.0`.

### Releasing (manual)

```bash
# 1. Open a PR main → release/server and merge it.
git switch release/server && git pull

# 2. Send to SIT.
git tag -a server-v2.1.0-sit.1 -m "server 2.1.0 SIT build 1"
git push origin server-v2.1.0-sit.1

# 3. When SIT passes, send the same commit to UAT.
git tag -a server-v2.1.0-uat.1 -m "server 2.1.0 UAT build 1"
git push origin server-v2.1.0-uat.1

# 4. When UAT signs off, release to PROD (approval required in GitHub).
git tag -a server-v2.1.0 -m "server 2.1.0"
git push origin server-v2.1.0
```

---

## Pipeline flow

There is one release workflow per app (`server-release.yml`, `client-release.yml`). Both
call one shared, reusable deploy workflow. The existing `ci.yml` and `client.yml` stay
as they are for pull requests and `main`.

```
push tag server-v2.1.0-uat.1
        │
        ▼
1. resolve      parse the tag → app=server, version=2.1.0-uat.1, env=uat
2. guard        is the tagged commit on release/server?            no → fail
3. verify       lint, format check, tests, audit (calls ci.yml / client.yml)
4. build        docker build (runtime + migrate images)
5. push         ghcr.io/<owner>/lms-server:2.1.0-uat.1
                ghcr.io/<owner>/lms-server-migrate:2.1.0-uat.1
6. deploy       GitHub Environment "uat" (approval gate for prod)
                upload compose.yml, deploy.sh and backup-db.sh to /opt/lms/uat
                SSH: deploy.sh --env uat --app server --version 2.1.0-uat.1
                  docker compose pull api migrate
                  docker compose run --rm migrate      (prisma migrate deploy)
                  record SERVER_TAG=2.1.0-uat.1 in versions.env
                  docker compose up -d --wait api      (until the container is healthy)
                  GET /health/ready inside the api container (database reachable)
7. smoke test   from CI: curl $APP_URL/healthz through Caddy → web; fail the job if it is down
```

- The API's `/health` is not exposed through nginx, so its readiness is checked on the host
  by `deploy.sh`. The CI smoke test checks the public path (edge → web) for both apps.
- `deploy.sh` also appends each deploy to `/opt/lms/<env>/deploy-history.log` (old → new
  version, ok or failed) and prunes unused images older than 14 days.

- **Only the tagged app is redeployed.** A server tag never restarts the client, and the
  other way round.
- **Images are immutable and versioned.** `latest` is never used for deploys, so you can
  always tell what is running and roll back to an exact version.
- **One deploy at a time per environment** (a `concurrency` group per env).

---

## Hosts and runtime layout

```
lms-nonprod VM                                   lms-prod VM
┌────────────────────────────────────────┐      ┌───────────────────────────────┐
│ edge: Caddy  :8081 → sit-web           │      │ edge: Caddy  :80 → prod-web   │
│              :8082 → uat-web           │      │                               │
│  ┌─ /opt/lms/sit ─┐ ┌─ /opt/lms/uat ─┐ │      │  ┌─ /opt/lms/prod ─┐          │
│  │ web → api → pg │ │ web → api → pg │ │      │  │ web → api → pg  │          │
│  └────────────────┘ └────────────────┘ │      │  └─────────────────┘          │
└────────────────────────────────────────┘      └───────────────────────────────┘
```

- **Edge stack** (`/opt/lms/edge`): one Caddy container per host, on a shared Docker
  network called `edge`. It is the only container that publishes ports.
- **Environment stacks** (`/opt/lms/<env>`): the same `deploy/compose.yml` from this repo,
  run as compose projects `lms-sit`, `lms-uat` and `lms-prod`. Their `web` container joins
  the `edge` network under an alias like `sit-web`. Postgres and the API are not reachable
  from outside the host.
- **Request path:** browser → Caddy → `web` (nginx: SPA files, and `/api/` → `api`) → Postgres.
- **Firewall** (Linode Cloud Firewall): allow inbound 22 from anywhere. GitHub's runners
  deploy over SSH and their addresses change, so limiting 22 to your own IP would block CI.
  Key-only login (no passwords, no root) is what protects it. Also allow 80 and 443 on prod; 8081 and 8082 on non-prod (80 and 443 once a domain is set). Block
  everything else.
- **Host bootstrap** (`deploy/scripts/bootstrap-host.sh`, run once per VM as root): install
  Docker Engine and the compose plugin; create a `deploy` user in the `docker` group with the
  CI public key (no sudo); create your admin user (key login, passwordless sudo), since root
  login goes off; turn on unattended security upgrades (no automatic reboot); turn off SSH
  password and root login, only once the admin user has a key; create `/opt/lms/edge` and
  `/opt/lms/<env>` for the host's role, and the `edge` Docker network.

---

## IP now, domain later

The Caddy site addresses come from env vars in `/opt/lms/edge/.env`, so adding a domain
changes config only, with no code change. `EDGE_HOST` (`nonprod` or `prod`) in the same file
picks which sites a host serves, so a host never requests a certificate for the other host's
name:

| Var            | Now (IP) | Later (domain)    |
| -------------- | -------- | ----------------- |
| `SIT_ADDRESS`  | `:8081`  | `sit.example.com` |
| `UAT_ADDRESS`  | `:8082`  | `uat.example.com` |
| `PROD_ADDRESS` | `:80`    | `example.com`     |

With a bare port, Caddy serves plain HTTP. With a hostname, Caddy gets and renews a
Let's Encrypt certificate and redirects HTTP to HTTPS on its own.

**Switching to the domain later:**

1. Add DNS A records: `example.com` → PROD IP; `sit.` and `uat.` → non-prod IP.
2. Change the three addresses in each host's edge `.env` and restart Caddy.
3. Open ports 80 and 443 on the non-prod firewall; close 8081 and 8082.
4. Change `CLIENT_URL` in each environment's `.env` to the new https URL (email links use it).
5. Change the smoke-test URLs (GitHub Environment variable `APP_URL`).

---

## Secrets and configuration

| What                                                            | Where                                                                                                | Who sets it         |
| --------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- | ------------------- |
| App secrets (`JWT_*`, `POSTGRES_PASSWORD`, `RESEND_API_KEY`, …) | `/opt/lms/<env>/.env` on the host, mode `600`                                                        | You, once, over SSH |
| Which image version runs (`SERVER_TAG`, `CLIENT_TAG`)           | `/opt/lms/<env>/versions.env`                                                                        | The deploy job      |
| Caddy addresses                                                 | `/opt/lms/edge/.env`                                                                                 | You                 |
| SSH private key, host, user                                     | GitHub Environment secrets `DEPLOY_SSH_KEY`, `DEPLOY_HOST`, `DEPLOY_USER`, plus `DEPLOY_KNOWN_HOSTS` | You, in GitHub      |
| Backup bucket and its access key                                | `/opt/lms/backup.env` on the host, mode `600` (kept out of the env `.env`, which the API loads)      | You, once, over SSH |
| Smoke-test URL                                                  | GitHub Environment variable `APP_URL`                                                                | You, in GitHub      |
| GHCR login                                                      | CI: built-in `GITHUB_TOKEN`. Host: a read-only PAT (`read:packages`), or make the packages public    | You                 |

- CI never sees app secrets, so a leaked workflow log cannot expose them.
- Each environment gets **different** JWT secrets and database passwords.
- A `deploy/env.example` lists every variable for an environment `.env`.

---

## Database and backups

- One Postgres 18 container per environment, data on the named volume `postgres-data` of
  that compose project. It is not published outside the host.
- **Migrations** run as a one-shot `migrate` container (`prisma migrate deploy`) before
  the new API starts. Write migrations so they also work with the previous API version
  (add first, remove in a later release), so a rollback does not need a database rollback.
- **Backups** (PROD and UAT): a nightly cron job on the host runs `backup-db.sh`, which
  dumps with `pg_dump` (custom format) and uploads with rclone (in a container) to a Linode
  Object Storage bucket. That bucket speaks the S3 API, so any S3-compatible store can replace
  it by changing `/opt/lms/backup.env`. Dumps older than 14 days are deleted, after each
  successful upload.
- **Restore** is written down in `deploy/README.md` and tried once on SIT, so the backups
  are known to work.
- **Later:** to move to a managed database, change `DATABASE_URL` and remove the
  `postgres` service. Nothing else changes.

---

## Rollback

- Every deploy records the version it ran (`versions.env`), and images stay in GHCR.
- A manual **Deploy** workflow (`workflow_dispatch`) takes `app`, `env` and `version`, and
  redeploys any earlier image. This needs no rebuild and no new tag.
- Because migrations are backward-compatible (see above), rolling the API back does not
  need a database rollback.

---

## Repository layout

```
.github/workflows/
  ci.yml                 existing: server PR/main checks
  client.yml             existing: client PR/main checks
  server-release.yml     new: on tag server-v*  → verify, build, push, deploy
  client-release.yml     new: on tag client-v*  → verify, build, push, deploy
  deploy.yml             new: reusable deploy job, also runnable by hand (rollback)
deploy/
  DEPLOYMENT_PLAN.md     this file
  README.md              runbook: first-time setup, release, rollback, restore
  compose.yml            one environment's stack: postgres, migrate, api, web
  env.example            variables for /opt/lms/<env>/.env
  backup.env.example     variables for /opt/lms/backup.env (bucket and rclone remote)
  edge/
    compose.yml          Caddy
    env.example          EDGE_HOST and the site addresses
    caddy/
      Caddyfile          shared site settings; imports this host's sites
      hosts/nonprod.caddy  SIT and UAT, addresses from env vars
      hosts/prod.caddy     PROD, address from env var
  scripts/
    bootstrap-host.sh    one-time host setup
    deploy.sh            run on the host by CI: pull, migrate, up, health check
    backup-db.sh         pg_dump → Object Storage
```

`server/docker-compose.yml` stays as the local development stack and is not used in
deployment.

---

## Changes needed in the existing code

1. **Proxy hops (server). Done.** `server/src/app.js` had `trust proxy` fixed at `1`. With
   Caddy in front of nginx there are two hops, so `req.ip` (used by the rate limiter) would
   have been Caddy's address for every user, and everyone would share one rate limit. It now
   comes from `TRUST_PROXY_HOPS` (default `1`), which is set to `2` in every deployed
   environment's `.env`.
2. **Forwarded scheme (client nginx). Done.** nginx set `X-Forwarded-Proto $scheme`, which is
   `http` behind Caddy. Pass on the value Caddy sends instead, so the API sees `https`
   once a domain is set.
3. **Migrate image (server). Done.** The runtime image has no Prisma CLI. CI also builds and
   pushes the Dockerfile's `build` stage as `lms-server-migrate`, used by the `migrate`
   service. (Later this could be a smaller dedicated stage.)
4. **CI on release branches. Done.** `ci.yml` and `client.yml` already run on pull requests
   into any branch (no `branches` filter), so the `main` → release PRs are checked. A comment
   in each now says so.

---

## Implementation steps

Each step is one commit on `chore/deployment-pipeline` (you commit). Steps 1–9 are repo
work; 10–13 are setup outside the repo. Tick a step in the same commit that finishes it.

- [x] 1. This plan.
- [x] 2. Server: configurable proxy hops (`TRUST_PROXY_HOPS`).
- [x] 3. Client: pass on the forwarded scheme in nginx.
- [x] 4. `deploy/compose.yml` + `deploy/env.example` (one environment's stack, images from GHCR).
- [x] 5. `deploy/edge/` (Caddy with env-driven addresses).
- [x] 6. `deploy/scripts/bootstrap-host.sh`.
- [x] 7. `deploy/scripts/deploy.sh` + the reusable `deploy.yml` workflow.
- [x] 8. `server-release.yml` and `client-release.yml` (tag parse, branch guard, verify, build, push, deploy).
- [x] 9. `deploy/scripts/backup-db.sh`, `deploy/README.md` runbook, and CI on `release/**` PRs.
- [x] 10. GitHub: create `release/server` and `release/client` from `main`; branch protection;
      environments `sit`, `uat`, `prod` with their secrets and variables; prod approval.
- [x] 11. Linode: create the two VMs (Ubuntu LTS), the Cloud Firewalls and the Object Storage
      bucket; run the bootstrap script; place the `.env` files; start the edge stack.
      _Backups postponed: the bucket, the access keys, `backup.env` and the cron jobs are not
      set up yet. Do them together with step 13._
- [ ] 12. First release: tag `server-v…-sit.1` and `client-v…-sit.1`; check SIT; then UAT, then PROD.
- [ ] 13. Restore test from a backup on SIT.

---

## Moving to another cloud

1. Create a VM (or two) on the new cloud and run `bootstrap-host.sh`.
2. Copy the `.env` files; restore the database from the latest dump.
3. Change `DEPLOY_HOST` (and `DEPLOY_KNOWN_HOSTS`) in the GitHub Environments.
4. Point DNS at the new IPs.
5. Optionally move backups to the new cloud's S3-compatible storage (change the endpoint
   and keys).

The workflows, images, compose files and Caddy config do not change.

---

## All options considered

The options compared before deciding, kept for reference. ✅ = chosen.

### 1. Release flow

- ✅ **A. Manual tag on the release branch.** Merge `main` into the release branch by PR,
  push a prefixed tag; CI checks the tag is on that branch. Simplest; you control each version.
- **B. Automated tagging** (release-please / semantic-release) from conventional commits,
  with changelog. _Planned as a later upgrade; it does not change the deploy part._
- **C. GitHub Release UI** creates the tag.

### 2. Where it runs

- ✅ **A. Linode VM(s) + Docker Compose.** Reuses the existing compose setup; cheapest;
  works on any cloud that has a Linux VM.
- **B. LKE (Kubernetes).** Portable through manifests/Helm; much more to learn and run; costs more.
- **C. Frontend on Object Storage + CDN, backend on a VM.** Breaks the same-origin `/api`
  proxy, so it needs CORS and a separate API domain.

### 3. Database

- ✅ **A. Postgres container + volume + nightly dumps to Object Storage.** Cheap, portable.
- **B. Linode Managed PostgreSQL.** Linode handles backups and patching; costs more; the
  switch later is only a `DATABASE_URL` change.

### 4. Image registry

- ✅ **A. GHCR.** Free for the repo; not tied to any cloud; CI logs in with `GITHUB_TOKEN`.
- **B. Docker Hub.** Neutral, but has rate and private-repo limits.
- **C. Self-hosted registry / Harbor.** Extra work; ties you to the host.

### 5. Deploy mechanism

- ✅ **A. GitHub Actions over SSH** running compose on the host. Simple and transparent;
  rollback through a manual workflow.
- **B. Kamal.** Zero-downtime deploys and TLS over SSH; another tool; doesn't use compose.
- **C. Self-hosted GitHub runner on the VM.** No inbound SSH, but the runner lives on the production box.
- **D. Coolify / Dokploy.** Self-hosted PaaS; hides the CI/CD mechanics.

### 6. Provisioning

- ✅ **A. By hand + bootstrap script.** Fastest to start.
- **B. Terraform / OpenTofu.** Infrastructure as code; switching clouds means rewriting about one file. _Later._
- **C. Ansible.** Host configuration as code.

### 7. Reverse proxy / TLS

- ✅ **A. Caddy.** Automatic HTTPS; tiny config; works on a bare IP over HTTP until a domain is set.
- **B. Traefik.** TLS through Docker labels; more configuration.
- **C. nginx + certbot.** The most manual.

### 8. Environments

- PROD only, **or** ✅ staging + PROD. Chosen: **SIT + UAT + PROD**, selected by tag suffix.

### 9. Secrets

- **A. GitHub Environment secrets** written into `.env` at deploy time.
- ✅ **B. `.env` only on the host**, placed once by hand; CI holds only the SSH details.
- **C. SOPS / age-encrypted env files** in the repo.
