# 10. Email with Resend

[← 9. First release](09-first-release.md) · [Guide](README.md) · Next: [11. Backups and restore →](11-backups.md)

With `MAIL_PROVIDER=log`, emails such as "verify your email" and "reset your password" are
only written to the API log. This part sends them for real through
[Resend](https://resend.com). It's a change to an environment's `.env`, so no new release is
needed.

---

## 1. The sender address

Resend sends only from a domain you have verified with it.

| You have          | `MAIL_FROM`                    | Who receives the emails                  |
| ----------------- | ------------------------------ | ---------------------------------------- |
| No domain yet     | `LMS <onboarding@resend.dev>`  | **Only your own Resend account's email** |
| A verified domain | `LMS <no-reply@<your-domain>>` | Anyone                                   |

The test sender is enough to try email on SIT. For real users, verify a domain: Resend →
**Domains** → **Add Domain**, then add the DNS records it shows to your domain.

## 2. An API key per environment

Resend → **API Keys** → **Create API Key**:

- **Name:** `lms-sit`, `lms-uat`, `lms-prod`, one per environment.
- **Permission:** Sending access.

Copy each key when it's shown. A key per environment means you can revoke one without
breaking the others.

## 3. Set it in the environment's `.env`

On the environment's host, as `deploy`:

```bash
sudo -iu deploy
cd /opt/lms/<env>
nano .env
```

```env
MAIL_PROVIDER=resend
MAIL_FROM=LMS <onboarding@resend.dev>
RESEND_API_KEY=re_xxxxxxxx
```

The API reads `.env` only when it starts, so restart it:

```bash
docker compose --env-file .env --env-file versions.env up -d api
```

## Check

Open the environment in the browser and use **Forgot password** with an address that can
receive mail. Without a verified domain, that is your Resend account's email. Then:

```bash
docker compose --env-file .env --env-file versions.env logs --tail 50 api | grep -i mail
```

The email arrives, and the log shows no mail error. The emails' links point to `CLIENT_URL`,
so they open the right environment.
