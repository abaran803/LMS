# 1. How it fits together

[← Guide](README.md) · Next: [2. Repository files →](02-repository-files.md)

Read this once before you build anything. Every later part assumes this picture.

---

## Environments

| Env  | Purpose           | Host          | Address now                | Address with a domain  | Approval |
| ---- | ----------------- | ------------- | -------------------------- | ---------------------- | -------- |
| SIT  | Your own testing  | `lms-nonprod` | `http://<NONPROD_IP>:8081` | `https://sit.<domain>` | No       |
| UAT  | Testing by others | `lms-nonprod` | `http://<NONPROD_IP>:8082` | `https://uat.<domain>` | No       |
| PROD | Real users        | `lms-prod`    | `http://<PROD_IP>`         | `https://<domain>`     | Yes      |

- **Two VMs.** SIT and UAT share one VM; PROD has its own, so testing can never slow down or
  break production. A 2 GB VM for non-prod and a 1–2 GB VM for prod are enough to start.
- **Fully separate stacks.** Each environment has its own Postgres, API, web container,
  database volume and `.env`. Only Caddy, the front door, is shared on a host.
- **One image for every environment.** The client calls the API on the same origin
  (`/api/v1`), so the same client image works everywhere. Only the host's `.env` differs.

## On each host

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

- **Edge stack**, in `/opt/lms/edge`: one Caddy container. It is the only container that
  publishes ports. It joins a shared Docker network called `edge`.
- **Environment stacks**, in `/opt/lms/<env>`: Docker Compose projects `lms-sit`, `lms-uat`,
  `lms-prod`. Their `web` container joins the `edge` network as `sit-web`, `uat-web` or
  `prod-web`, which is the name Caddy proxies to. Postgres and the API publish no ports.
- **Request path:** browser → Caddy → `web` (nginx: the app's files, and `/api/` → `api`) →
  Postgres. That is **two proxies** in front of the API, which is why `TRUST_PROXY_HOPS=2` on
  every deployed environment.

## Users on each host

| User      | Who uses it                           | Can do                                               |
| --------- | ------------------------------------- | ---------------------------------------------------- |
| `deploy`  | CI, and you through `sudo -iu deploy` | Run Docker; owns `/opt/lms`. No sudo, key login only |
| `<admin>` | You                                   | `sudo`; key login only. Not in the `docker` group    |
| `root`    | Nobody                                | SSH login turned off by the bootstrap                |

## Releasing

```
feature/* ──PR──▶ main ──PR──▶ release/server  ──tag──▶ server-v1.2.0-sit.1 → SIT
                       │                                server-v1.2.0-uat.1 → UAT
                       │                                server-v1.2.0       → PROD (approval)
                       └─PR──▶ release/client  ──tag──▶ client-v1.2.0-…     (same rules)
```

- Changes reach a release branch only by pull request from `main`.
- The **tag suffix picks the environment**. The workflow refuses a tag whose commit is not on
  the matching release branch.
- Each app is released on its own. A server tag never restarts the client, and the other way
  round.

What a tag does, in order:

1. **resolve:** parse the tag into app, version and environment, and check the commit is on
   the release branch.
2. **verify:** the same lint, format, test and audit checks a pull request runs.
3. **build:** build the images and push them to GHCR, tagged with the exact version
   (`ghcr.io/<owner>/lms-server:1.2.0-sit.1`). `latest` is never used.
4. **deploy:** in the GitHub Environment of that name. Over SSH as `deploy`: upload
   `compose.yml` and the scripts, then run `deploy.sh`, which pulls, migrates the database
   (server only), starts the containers and checks their health.
5. **smoke test:** from GitHub, call `<APP_URL>/healthz` through Caddy and the web container.

## Where settings and secrets live

| What                                                         | Where                                       | Set by         |
| ------------------------------------------------------------ | ------------------------------------------- | -------------- |
| App secrets (`JWT_*`, `POSTGRES_PASSWORD`, `RESEND_API_KEY`) | `/opt/lms/<env>/.env` on the host, mode 600 | You, once      |
| Which version runs (`SERVER_TAG`, `CLIENT_TAG`)              | `/opt/lms/<env>/versions.env`               | `deploy.sh`    |
| Caddy role and site addresses                                | `/opt/lms/edge/.env`                        | You, once      |
| Backup bucket and its key                                    | `/opt/lms/backup.env`                       | You, once      |
| SSH key, host, user, host key for CI                         | GitHub Environment secrets `DEPLOY_*`       | You, in GitHub |
| Address for the smoke test                                   | GitHub Environment variable `APP_URL`       | You, in GitHub |

App secrets never pass through CI, so a leaked workflow log can't expose them.

## Rules this setup keeps

- **Cloud-portable.** Only the VM creation (part 4) and the host addresses know about Linode.
  Images, compose files, Caddy config, scripts and workflows work on any Linux VM with Docker.
- **IP now, domain later.** No IP, port or hostname is written in a file in the repo. Site
  addresses, `CLIENT_URL` and `APP_URL` are settings, so a domain is a config change only.
- **Versioned images only.** Rollback means deploying an earlier version again.
