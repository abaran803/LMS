# 2. Repository files

[← 1. How it fits together](01-overview.md) · [Guide](README.md) · Next: [3. GitHub →](03-github.md)

Everything the deployment runs on comes from the repo. This part lists those files in the
order they were built, what each one does, and the rules it must keep. In this repo they all
exist already: check they are on `main`, then go on to part 3. On a new project, build them
in this order, one commit each.

```
.github/workflows/
  ci.yml, client.yml      checks for pull requests; also the "verify" step of a release
  server-release.yml      on tag server-v*: verify → build → push → deploy
  client-release.yml      on tag client-v*: verify → build → push → deploy
  deploy.yml              the shared deploy job; also run by hand for a rollback
deploy/
  compose.yml             one environment's stack: postgres, migrate, api, web
  env.example             template for /opt/lms/<env>/.env
  backup.env.example      template for /opt/lms/backup.env
  edge/                   the Caddy stack (compose.yml, env.example, caddy/)
  scripts/
    bootstrap-host.sh     one-time host setup
    deploy.sh             run on the host by CI: pull, migrate, start, health check
    backup-db.sh          pg_dump → Object Storage
```

---

## Step 1: Make the apps ready for two proxies

The deployed request path is Caddy → nginx → API. Two small code changes make that work:

- **Server, `TRUST_PROXY_HOPS`.** `server/src/app.js` sets Express's `trust proxy` from this
  setting (default `1`, validated in `server/src/config/index.js`). Deployed environments set
  it to `2`. With the wrong value, every user gets Caddy's IP and shares one rate limit.
- **Client nginx, forwarded scheme.** `client/nginx/default.conf.template` passes on Caddy's
  `X-Forwarded-Proto` instead of its own `$scheme`, so the API sees `https` once a domain is
  set.
- **Migrate image.** The server's runtime image has no Prisma CLI. The Dockerfile's `build`
  stage has it, so CI pushes that stage as a second image, `lms-server-migrate`, which runs
  the database migrations.
- **CI on release pull requests.** `ci.yml` and `client.yml` run on pull requests into any
  branch, so the `main` → `release/*` pull requests are checked. Both also accept
  `workflow_call`, so a release runs exactly the same checks.

## Step 2: One environment's stack, `deploy/compose.yml` and `deploy/env.example`

One compose file runs every environment. On the host it sits in `/opt/lms/<env>/` next to
`.env` (your settings) and `versions.env` (written by `deploy.sh`).

- **Project name** `lms-${DEPLOY_ENV}`, so SIT and UAT on one host never share containers,
  networks or volumes.
- **Services:** `postgres` (data on a named volume), `migrate` (one-shot
  `prisma migrate deploy`, under a `tools` profile so `up -d` never starts it), `api` (reads
  all its settings from `.env`), `web` (nginx with the app; joins the `edge` network as
  `<env>-web`).
- **Images** are `${IMAGE_PREFIX}/lms-…:${SERVER_TAG}` or `${CLIENT_TAG}`. Nothing is built on
  the host, and there's no `latest`.
- **Log rotation** on every container, so logs can't fill a small disk.

`env.example` lists every setting the environment's `.env` needs, with a comment on each. You
fill it in on the host in [part 7](07-environment-env.md).

## Step 3: The edge proxy, `deploy/edge/`

- `compose.yml`: one Caddy container that publishes 80, 443, 8081 and 8082, on the external
  `edge` network, with volumes for certificates.
- `caddy/Caddyfile`: shared settings for a site (log, `reverse_proxy <env>-web:8080`, hide
  the `Server` header), then `import hosts/{$EDGE_HOST}.caddy`.
- `caddy/hosts/nonprod.caddy`: the SIT and UAT sites. `caddy/hosts/prod.caddy`: the PROD
  site. Their addresses come from `SIT_ADDRESS`, `UAT_ADDRESS` and `PROD_ADDRESS`.
- `env.example`: `EDGE_HOST` (`nonprod` or `prod`) and the three addresses. A bare port such
  as `:8081` means plain HTTP on the IP; a hostname means automatic HTTPS.

## Step 4: Host setup, `deploy/scripts/bootstrap-host.sh`

Run once per VM as root. It is safe to run again. It:

1. installs Docker Engine and the compose plugin from Docker's apt repository;
2. creates the `deploy` user (in the `docker` group, no sudo, no password) with the CI
   public key;
3. creates your admin user (passwordless sudo, key login only);
4. turns on unattended security upgrades (no automatic reboot);
5. turns off SSH password and root login, but only once the admin user has a key;
6. creates `/opt/lms/edge` and `/opt/lms/<env>` for the host's role (owned by `deploy`, mode 750) and the `edge` Docker network.

It knows nothing about the cloud. Inbound ports are left to the cloud firewall.

## Step 5: The deploy, `deploy/scripts/deploy.sh` and `.github/workflows/deploy.yml`

`deploy.sh --env <env> --app server|client --version <version>` runs on the host as `deploy`:

- **server:** pull `api` and `migrate` → run the migrations → write `versions.env` → start
  `api` and wait until healthy → call `/health/ready` inside the container (checks the
  database too).
- **client:** pull `web` → write `versions.env` → start `web` and wait until healthy.
- Only the named app is touched. One deploy at a time per environment (a lock file). Every
  deploy is appended to `deploy-history.log`. Old images (over 14 days, unused) are pruned.

`deploy.yml` is a reusable workflow, and it can also be run by hand from the Actions tab for a
rollback. It runs in the GitHub Environment named by the input, so it gets that environment's
`DEPLOY_*` secrets and `APP_URL`. It writes the SSH key and the known host key, connects
with strict host key checking, uploads `compose.yml`, `deploy.sh` and `backup-db.sh` to
`/opt/lms/<env>/`, runs `deploy.sh`, then smoke-tests `<APP_URL>/healthz`.

## Step 6: The release workflows, `server-release.yml` and `client-release.yml`

Triggered by a pushed tag `server-v*` or `client-v*`. Jobs: **resolve** (parse the tag;
the commit must be on the app's release branch) → **verify** (calls `ci.yml` or
`client.yml`) → **build** (Docker's official actions; push to GHCR with the version tag and
the GitHub Actions layer cache) → **deploy** (calls `deploy.yml`).

The call to `deploy.yml` **must** pass `secrets: inherit`:

```yaml
deploy:
  needs: [resolve, build]
  uses: ./.github/workflows/deploy.yml
  with:
    app: server
    environment: ${{ needs.resolve.outputs.environment }}
    version: ${{ needs.resolve.outputs.version }}
  secrets: inherit
```

Without it, a called workflow gets no secrets at all, environment secrets included, and the
deploy fails with `secret DEPLOY_SSH_KEY is not set`.

## Step 7: Backups and the runbook

- `deploy/scripts/backup-db.sh --env <env>`: `pg_dump` in custom format, upload with rclone
  (in a throwaway container) to `<bucket>/<env>/`, then delete dumps older than
  `BACKUP_KEEP_DAYS`. Set up in [part 11](11-backups.md).
- `deploy/backup.env.example`: the bucket and an S3-compatible rclone remote. Only this file
  names the storage provider.
- `deploy/README.md`: the short runbook for daily work.

## Check

```bash
git fetch origin
git ls-tree -r --name-only origin/main deploy .github/workflows
git show origin/main:.github/workflows/server-release.yml | grep 'secrets: inherit'
git show origin/main:.github/workflows/client-release.yml | grep 'secrets: inherit'
```

All the files above are listed, and both `grep`s print a line.
