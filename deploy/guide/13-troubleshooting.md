# 13. Troubleshooting

[← 12. Day-to-day operations](12-operations.md) · [Guide](README.md)

Symptom first, then the cause and the fix. To see why a run failed:

```bash
gh run view <run-id> --log-failed
gh api repos/<owner>/<repo>/check-runs/<job-id>/annotations --jq '.[].message'
```

---

## A site gives no reply at all

`curl` prints `000`, or the browser times out, instead of a page or a `502`.

- **Firewall:** the port isn't in that VM's Cloud Firewall, or the rules were changed without
  **Save Changes**. See [part 4](04-linode.md#2-a-cloud-firewall-per-vm).
- **`EDGE_HOST` doesn't match the VM:** Caddy serves only the other host's sites. On the VM,
  as `deploy`: `cd /opt/lms/edge && docker compose exec caddy printenv EDGE_HOST`. If it's
  wrong, fix `.env`, then `docker compose up -d --force-recreate`.

## A site answers `502`

Caddy works, but that environment's `web` container isn't running. Before the first client
deploy, this is expected. Otherwise, as `deploy` in `/opt/lms/<env>`:
`docker compose --env-file .env --env-file versions.env ps` and read the `web` logs.

## Host key fingerprints don't match

When comparing LISH with `ssh-keyscan` in [part 8](08-connect-ci.md#1-verify-each-hosts-ssh-key):

1. Run `hostname -I` in the LISH console. Make sure that console belongs to the IP you
   scanned. The two VMs' IPs may differ in the last digit only.
2. Compare the same key type: `ed25519` on both sides.
3. If the two fingerprints of **one** VM still differ, stop. Don't set `DEPLOY_KNOWN_HOSTS`
   until you know why.

## CI SSH: Permission denied (publickey)

The CI key's public half isn't valid in the host's `/home/deploy/.ssh/authorized_keys`.
Compare, in the VM's LISH console and on your machine:

```bash
sudo ssh-keygen -lf /home/deploy/.ssh/authorized_keys   # on the VM
ssh-keygen -lf ~/.ssh/lms/lms-ci-<role>.pub             # on your machine
```

If they differ, or the VM says "is not a public key file", rewrite the file. The LISH console
can break a long paste, so paste this as **one line**, with the contents of your `.pub` file
in the quotes:

```bash
printf '%s\n' 'ssh-ed25519 AAAA… lms-ci-<role>' | sudo tee /home/deploy/.ssh/authorized_keys >/dev/null && sudo chown deploy:deploy /home/deploy/.ssh/authorized_keys && sudo chmod 600 /home/deploy/.ssh/authorized_keys && sudo ssh-keygen -lf /home/deploy/.ssh/authorized_keys
```

It prints the fingerprint, which must match your machine's.

## `secret DEPLOY_SSH_KEY is not set in the '<env>' environment`

- `gh secret list --env <env>` doesn't show it: set it ([part 8](08-connect-ci.md#2-set-the-secrets-and-variables)).
- It's listed: the release workflow doesn't pass secrets to `deploy.yml`. The `deploy` job in
  `server-release.yml` and `client-release.yml` needs `secrets: inherit`
  ([part 2](02-repository-files.md#step-6-the-release-workflows-server-releaseyml-and-client-releaseyml)).
  After fixing it, the fix must reach the release branch, and you need a **new** tag. A re-run
  uses the workflow files of the tagged commit.

## The run uses old code, or says the tag is "not on release/server"

The tag was made from a stale local copy of the release branch. Check what it points to:

```bash
git fetch origin --tags
git log --oneline -1 <tag>^{commit}
git log --oneline -1 origin/release/server
```

If they differ, make a new tag with the next number, after `git fetch origin`.

## The deploy fails at the pull

- **Private package:** open `https://github.com/<owner>?tab=packages`, and make it public
  ([part 9](09-first-release.md#3-after-the-first-build-package-visibility)).
- **Wrong `IMAGE_PREFIX`** in `/opt/lms/<env>/.env`: it must be `ghcr.io/<owner>`, lowercase,
  with no trailing `/`.

## The smoke test fails: `/healthz did not answer within a minute`

- Look at the **Deploy** step first. If it's green, the app itself started and is healthy.
- On an environment's first server release, there's no web container yet, so this is
  expected. Deploy the client, then re-run the failed job.
- Otherwise, check the request path: Caddy (`EDGE_HOST`, firewall), then the `web` container.
- If `APP_URL` doesn't match the address in the edge `.env`, the smoke test calls the wrong
  place. Compare them.

## A deploy waits before it starts

- **prod:** it waits for your approval: open the run → **Review deployments**.
- **sit or uat:** someone set a reviewer or a wait timer on that environment. Remove it
  (Settings → Environments). Removing a wait timer cancels the deploy that's waiting on it,
  so re-run that job afterwards.

## The API can't connect to the database

Usually `POSTGRES_PASSWORD` in `.env` was changed after the database was created. Postgres
keeps its first password. Put the old value back in `.env`, then restart the API.

If the old value is lost, the database can only be started again from empty, which deletes
all its data. Do that only on SIT, or after restoring from a backup elsewhere:
`docker compose --env-file .env --env-file versions.env down -v`, then deploy the server again.

## Emails don't arrive

- `MAIL_PROVIDER=log` only writes them to the log.
- With Resend's test sender `onboarding@resend.dev`, only your Resend account's address gets
  mail.
- After changing `.env`, the API needs a restart ([part 10](10-email-resend.md#3-set-it-in-the-environments-env)).
