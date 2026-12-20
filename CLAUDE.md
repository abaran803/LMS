# CLAUDE.md — LMS repo root

The app code has its own standards: [server/CLAUDE.md](server/CLAUDE.md) (API) and
[client/CLAUDE.md](client/CLAUDE.md) (web app). This file covers what spans both: CI/CD and
deployment.

## Deployment (CI/CD)

**Source of truth:** [deploy/DEPLOYMENT_PLAN.md](deploy/DEPLOYMENT_PLAN.md). It holds every
decision, the options considered, and the **Implementation steps** checklist, which is the
progress tracker. Read it before any deployment work. Don't create a separate remaining-steps
file.

**In short:** tag-based releases from `release/server` and `release/client` (fed from `main`
by PR). The tag suffix picks the environment: `server-v1.2.0-sit.N` → SIT,
`server-v1.2.0-uat.N` → UAT, `server-v1.2.0` → PROD (with a required-reviewer approval; the
`client-` prefix follows the same rules). CI builds versioned images and pushes them to GHCR,
then SSHes into a Linode VM to run Docker Compose for that one service. SIT and UAT share an
`lms-nonprod` VM; PROD has its own `lms-prod` VM. Caddy is the edge proxy. Today it serves the
bare IP over HTTP (SIT `:8081`, UAT `:8082`, PROD `:80`); a domain later is a config-only
switch. Postgres runs in a container per environment, with nightly dumps to Object Storage.

**Rules for this work:**

- **Stay cloud-portable.** Only provisioning and the host address may know about Linode.
  Images, compose files, Caddy config, scripts and workflows must work on any Linux VM with
  Docker. Use no Linode-only CLI or API in the pipeline.
- **IP now, domain later.** Never hard-code an IP, port or hostname: site addresses,
  `CLIENT_URL` and smoke-test URLs come from env vars or GitHub Environment variables.
- **App secrets never go through CI.** They live in `/opt/lms/<env>/.env` on the host. CI
  holds only SSH details (`DEPLOY_*`) per GitHub Environment.
- **Deployed environments run behind two proxies** (Caddy → client nginx), so the API's
  `TRUST_PROXY_HOPS` must be `2` there (default `1` for local compose).
- **Never deploy `latest`.** Images are tagged with the release version, so rollback is
  redeploying an earlier version.
- **Branch:** `chore/deployment-pipeline`. One plan step per turn. Tick it in the plan in the
  same change, stop, and suggest a Conventional Commit message. The developer commits and
  pushes; Claude never does.
- Any new tool or library choice not already decided in the plan: offer options with a
  recommendation and let the developer choose.
