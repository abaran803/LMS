# 12. Day-to-day operations

[← 11. Backups and restore](11-backups.md) · [Guide](README.md) · Next: [13. Troubleshooting →](13-troubleshooting.md)

Everything you do once the deployment runs.

---

## Release a new version

1. Merge your work into `main` as usual.
2. Bump the version in `server/package.json` or `client/package.json`, e.g. `0.2.0`.
3. Pull request `main` → `release/server` (or `release/client`), and merge it.
4. Tag and push, fetching first:

   ```bash
   git fetch origin
   git tag -a server-v0.2.0-sit.1 origin/release/server -m "server 0.2.0 to SIT"
   git push origin server-v0.2.0-sit.1
   ```

5. When SIT is good, tag the **same commit** for UAT (`server-v0.2.0-uat.1`). When UAT is
   good, tag it for PROD (`server-v0.2.0`) and approve the run.

A fix found on SIT: merge it into `main`, promote it to the release branch again, and tag
`server-v0.2.0-sit.2`.

## Roll back

Deploy an earlier version again. Nothing is rebuilt, and no tag is needed.

1. Find the version that worked: on the host, `tail /opt/lms/<env>/deploy-history.log`, or
   the repo's tags.
2. Actions → **Deploy** → **Run workflow**.
   - **Branch:** the app's release branch (`release/server` or `release/client`). It supplies
     the `compose.yml` that's uploaded to the host.
   - **App**, **Environment**, and **Version**: the tag without its prefix
     (`server-v0.1.0` → `0.1.0`).

A prod rollback waits for your approval like any prod deploy. Migrations are written to work
with the previous API version, so the database stays as it is.

## Change a setting in an environment's `.env`

As `deploy`, in `/opt/lms/<env>`, edit `.env`, then restart the API, which reads it only
at start:

```bash
docker compose --env-file .env --env-file versions.env up -d api
```

Never change `POSTGRES_PASSWORD` this way: Postgres keeps the password it was created with.

## Admin accounts

Each environment has its own database, so each one needs its own admin.

### The first admin

Sign-up creates normal users only, and the seed script refuses to run in production, so
the first admin is promoted in the database: register in the browser, then follow
[part 9, step 7](09-first-release.md#7-create-the-first-admin-account). Log out and in again
afterwards: the account type is read when you log in, so the old session doesn't see it.

The same SQL also recovers an environment that has no working admin left.

### More admins

Once one admin exists, no SQL is needed:

1. The new person registers in the browser.
2. As an admin, open **`/admin/users`**, find them, open their page, click **Edit**, set
   **Account type** to **Admin**, and save.
3. They log out and in again.

An admin can also create an account directly, admin or not, with `POST /api/v1/users`.

### What an admin can do

| Page                | For                                                 |
| ------------------- | --------------------------------------------------- |
| `/admin/books`      | Add, edit and delete books in the catalogue         |
| `/admin/users`      | List and search accounts, by type and active status |
| `/admin/users/<id>` | Edit an account, deactivate it, or delete it        |

An admin can't delete their own account, deactivate it, or change its account type, so the
last admin can't lock everyone out. Deleting an account is a soft delete: the row stays in
the database.

## On the host

As `deploy`, in `/opt/lms/<env>`, first define:

```bash
compose() { docker compose --env-file .env --env-file versions.env "$@"; }
```

| To                    | Run                                                                                           |
| --------------------- | --------------------------------------------------------------------------------------------- |
| See what runs         | `compose ps` and `cat versions.env`                                                           |
| Deploy history        | `tail deploy-history.log`                                                                     |
| Read logs             | `compose logs -f --tail 100 api` (or `web`, `postgres`)                                       |
| Check the API         | `compose exec -T api wget -qO- http://127.0.0.1:3000/health/ready`                            |
| Open a database shell | `compose exec postgres psql -U lms -d lms`                                                    |
| Edge logs             | `cd /opt/lms/edge && docker compose logs -f caddy`                                            |
| Disk use              | `df -h /` and `docker system df`                                                              |
| Reboot needed?        | `ls /var/run/reboot-required` (security updates install themselves; reboot when it suits you) |

## Move to a domain

Only settings change, no code:

1. DNS A records: `<domain>` → `<PROD_IP>`; `sit.<domain>` and `uat.<domain>` →
   `<NONPROD_IP>`.
2. Firewalls: open 80 and 443 on `lms-nonprod`, then close 8081 and 8082 once the move is done.
3. Each host's `/opt/lms/edge/.env`: set the addresses to the hostnames (`SIT_ADDRESS=sit.<domain>`,
   and so on), then `docker compose up -d --force-recreate`. Caddy gets HTTPS certificates
   on its own.
4. Each environment's `.env`: set `CLIENT_URL=https://…`, then restart the API.
5. GitHub: set each environment's `APP_URL` to the new `https://…` address.

## Move to another cloud

1. Create the VMs there ([part 4](04-linode.md)), and follow parts 5–7.
2. Restore each database from its latest dump ([part 11](11-backups.md#4-try-a-restore-on-sit)).
3. Set `DEPLOY_HOST` and `DEPLOY_KNOWN_HOSTS` again ([part 8](08-connect-ci.md)), and update
   `APP_URL` and `CLIENT_URL`.
4. Point DNS at the new IPs.

The workflows, images, compose files and Caddy config stay the same.
