# Deployment guide: from scratch to production

This guide sets up the LMS deployment from nothing: the repository files, GitHub, the cloud
VMs, the hosts, the first release, email and backups. Follow the parts in order; each one
ends with a check, so you know it worked before you move on.

- **Why** each choice was made, and the options considered: [DEPLOYMENT_PLAN.md](../DEPLOYMENT_PLAN.md)
- **Quick daily reference** once everything runs: [the runbook](../README.md)

---

## What you end up with

```
                       ┌────────────── lms-nonprod VM ──────────────┐
git tag ──▶ GitHub     │ Caddy :8081 → SIT  (web → api → postgres)  │
            Actions ──▶│ Caddy :8082 → UAT  (web → api → postgres)  │
            (build,    └────────────────────────────────────────────┘
             push to   ┌─────────────── lms-prod VM ────────────────┐
             GHCR,     │ Caddy :80   → PROD (web → api → postgres)  │
             SSH) ────▶└────────────────────────────────────────────┘
```

A tag like `server-v1.2.0-sit.1` builds the server, pushes the image to GitHub Container
Registry, and deploys it to SIT. `-uat.1` deploys to UAT, and a plain `server-v1.2.0` deploys
to PROD after your approval. The client works the same with `client-v…`.

---

## Before you start

| You need                                       | For                                                      |
| ---------------------------------------------- | -------------------------------------------------------- |
| The GitHub repo, admin on it                   | Branches, rulesets, environments, Actions                |
| `git`, `gh` (logged in), `ssh` on your machine | Tags, GitHub secrets, logging in to the hosts            |
| Your own SSH key pair                          | Your admin login on the hosts (`~/.ssh/id_ed25519.pub`)  |
| A Linode (Akamai Cloud) account                | The two VMs, firewalls, and Object Storage for backups   |
| A Resend account (optional)                    | Sending real emails                                      |
| A domain (optional, later)                     | HTTPS. Until then the sites run on the bare IP over HTTP |

**Placeholders** used in every part. Write your values down once:

| Placeholder    | Meaning                                          | Example        |
| -------------- | ------------------------------------------------ | -------------- |
| `<owner>`      | GitHub user or org that owns the repo, lowercase | `my-org`       |
| `<NONPROD_IP>` | Public IPv4 of the `lms-nonprod` VM (SIT, UAT)   | `203.0.113.10` |
| `<PROD_IP>`    | Public IPv4 of the `lms-prod` VM (PROD)          | `203.0.113.20` |
| `<admin>`      | Your admin user name on the hosts                | `alex`         |
| `<env>`        | `sit`, `uat` or `prod`                           |                |
| `<role>`       | Host role: `nonprod` or `prod`                   |                |

The two IPs often differ only in the last digit. Label them clearly, because mixing them up
is the easiest mistake to make in this whole setup.

---

Log `gh` in once, and check it:

```bash
gh auth login     # GitHub.com, HTTPS or SSH, log in with a browser
gh auth status    # logged in, with the "repo" scope
```

---

## The parts, in order

| #   | Part                                                  | Where you work        | Done when                                           |
| --- | ----------------------------------------------------- | --------------------- | --------------------------------------------------- |
| 1   | [How it fits together](01-overview.md)                | Reading               | You know the environments, hosts and release flow   |
| 2   | [Repository files](02-repository-files.md)            | The repo              | All deployment files are on `main`                  |
| 3   | [GitHub: branches, rules, environments](03-github.md) | GitHub, your machine  | Release branches, environments and CI keys exist    |
| 4   | [Linode: VMs, firewalls, storage](04-linode.md)       | Linode Cloud Manager  | Two VMs behind firewalls                            |
| 5   | [Host bootstrap](05-host-bootstrap.md)                | Each VM               | Docker, `deploy` user, your admin login, `/opt/lms` |
| 6   | [Edge proxy (Caddy)](06-edge-caddy.md)                | Each VM               | Each site address answers `502`                     |
| 7   | [Environment `.env` files](07-environment-env.md)     | Each VM               | `/opt/lms/<env>/.env` filled in, no `change-me`     |
| 8   | [Connect CI to the hosts](08-connect-ci.md)           | Your machine, GitHub  | Each environment has its secrets; CI keys tested    |
| 9   | [First release](09-first-release.md)                  | Your machine, Actions | SIT, UAT and PROD open in the browser               |
| 10  | [Email with Resend](10-email-resend.md)               | Resend, each VM       | A password-reset email arrives                      |
| 11  | [Backups and restore](11-backups.md)                  | Linode, each VM       | Nightly dumps in the bucket; a restore tried on SIT |
| 12  | [Day-to-day operations](12-operations.md)             | Your machine, VMs     | Reference: releases, rollback, logs, domain         |
| 13  | [Troubleshooting](13-troubleshooting.md)              | Reference             | Symptom → cause → fix                               |

Parts 3 and 8 are both GitHub, but they're split on purpose: the environment secrets in part
8 need the hosts' IP addresses and SSH host keys, which exist only after parts 4–5.

---

## Final checklist

- [ ] `main`, `release/server`, `release/client` protected by an **Active** ruleset you can merge through
- [ ] Environments `sit`, `uat`, `prod`: only release tags and branches may deploy; `prod` needs your approval; no wait timers
- [ ] Each environment has `DEPLOY_SSH_KEY`, `DEPLOY_HOST`, `DEPLOY_USER`, `DEPLOY_KNOWN_HOSTS` and the variable `APP_URL`
- [ ] Two VMs with hostnames `lms-nonprod` and `lms-prod`, each behind its Cloud Firewall
- [ ] On each VM: Caddy running with the right `EDGE_HOST`, and every `/opt/lms/<env>/.env` filled in
- [ ] The local copies of the CI private keys are deleted
- [ ] `lms-server`, `lms-server-migrate`, `lms-client` packages are public
- [ ] SIT, UAT and PROD load in the browser
- [ ] An admin account on each environment
- [ ] Email sends (if using Resend)
- [ ] Nightly backups for UAT and PROD, and one restore tested on SIT
