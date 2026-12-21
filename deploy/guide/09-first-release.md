# 9. First release

[← 8. Connect CI](08-connect-ci.md) · [Guide](README.md) · Next: [10. Email with Resend →](10-email-resend.md)

Release both apps to SIT, then UAT, then PROD. The server goes first in each environment,
then the client. The version is the one in `server/package.json` and `client/package.json`,
here `0.1.0`.

---

## 1. Bring the release branches up to date

Open pull requests from `main` into `release/server` and `release/client`, and merge them:

```bash
gh pr create --base release/server --head main --title "release: server 0.1.0" --body "Promote main to release/server"
gh pr create --base release/client --head main --title "release: client 0.1.0" --body "Promote main to release/client"
```

## 2. How every release tag is made

Steps 4–6 all follow this pattern. `<app>` is `server` or `client`:

```bash
git fetch origin
git tag -a <app>-v<version><suffix> origin/release/<app> -m "<app> <version> to <ENV>"
git push origin <app>-v<version><suffix>
```

The suffix is `-sit.N` for SIT, `-uat.N` for UAT, and nothing for PROD.

Always **fetch right before tagging**. The tag is made from your local copy of the release
branch, and a stale copy tags an old commit. A pushed tag can't be reused. If a release needs another try, use the next number:
`-sit.2`, `-sit.3`, and so on.

Follow the run in the Actions tab, or with `gh run watch`. It takes about 3–5 minutes.

## 3. After the first build: package visibility

The first build creates three packages in GHCR: `lms-server` and `lms-server-migrate`, then
`lms-client` with the first client build. The hosts pull them without logging in, so they
must be **public**.

Open `https://github.com/<owner>?tab=packages`. Each package shows its visibility. For any
that is private: open it → **Package settings** → **Danger Zone** → **Change visibility** →
**Public**, and type its name to confirm. Then re-run the failed deploy (Actions → the run →
**Re-run jobs** → **Re-run failed jobs**). It reuses the images already built.

Visibility belongs to the whole package, so this is needed once per package, never again. A
public repo's images contain nothing that isn't already public. The app secrets live in the
hosts' `.env` files, not in the images.

## 4. SIT

```bash
git fetch origin
git tag -a server-v0.1.0-sit.1 origin/release/server -m "server 0.1.0 to SIT"
git push origin server-v0.1.0-sit.1
# when that run's deploy step is green:
git tag -a client-v0.1.0-sit.1 origin/release/client -m "client 0.1.0 to SIT"
git push origin client-v0.1.0-sit.1
```

**About the server's smoke test on a first release:** it calls `<APP_URL>/healthz` through
Caddy and the web container. Before the environment's first client deploy there is no web
container, so the smoke test fails, even though the server deployed fine. Look at the
**Deploy** step: when it's green, the server is running, migrated and healthy. Once the client
is deployed, re-run the server run's failed job, and it goes green. From the second release
on, the web container exists, and this doesn't happen again.

**Check SIT:**

- In the browser, `http://<NONPROD_IP>:8081` shows the app. Register, log in and click around.
- `curl http://<NONPROD_IP>:8081/healthz` prints `ok`.
- On the host, as `deploy`:

  ```bash
  cd /opt/lms/sit
  cat versions.env                 # SERVER_TAG=0.1.0-sit.1, CLIENT_TAG=0.1.0-sit.1
  tail -2 deploy-history.log       # each line ends in "ok"
  docker compose --env-file .env --env-file versions.env ps    # all healthy
  ```

## 5. UAT

Same commits, new suffix:

```bash
git fetch origin
git tag -a server-v0.1.0-uat.1 origin/release/server -m "server 0.1.0 to UAT"
git push origin server-v0.1.0-uat.1
git tag -a client-v0.1.0-uat.1 origin/release/client -m "client 0.1.0 to UAT"
git push origin client-v0.1.0-uat.1
```

Check `http://<NONPROD_IP>:8082` the same way.

## 6. PROD

```bash
git fetch origin
git tag -a server-v0.1.0 origin/release/server -m "server 0.1.0"
git push origin server-v0.1.0
git tag -a client-v0.1.0 origin/release/client -m "client 0.1.0"
git push origin client-v0.1.0
```

Each prod run stops before the deploy and waits for you. Open the run, click **Review
deployments**, tick **prod**, then **Approve and deploy**. Approve the server first, then the
client.

Check `http://<PROD_IP>` the same way, with `/opt/lms/prod` on `lms-prod`.

## 7. Create the first admin account

Sign-up creates normal users only, and the seed script refuses to run in production. So on
each environment, register your account in the browser, then promote it in the database. On
the host, as `deploy`, in `/opt/lms/<env>`:

```bash
docker compose --env-file .env --env-file versions.env exec -T postgres psql -U lms -d lms -c \
  "UPDATE users SET account_type = 'admin', email_verified_at = COALESCE(email_verified_at, now())
   WHERE lower(email) = lower('you@example.com');"
```

It prints `UPDATE 1`. Log out and in again to get the admin pages. This also marks the email as
verified, which matters while `MAIL_PROVIDER=log` sends no verification mail.

More admins after this one, and what an admin can do:
[part 12, Admin accounts](12-operations.md#admin-accounts).

## Check

- SIT, UAT and PROD all load in the browser and let you log in.
- You can open the admin pages with your admin account.
- Every environment's `versions.env` shows the version you released.
- The three packages show **Public**.
