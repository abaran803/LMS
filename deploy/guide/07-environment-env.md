# 7. Environment `.env` files

[← 6. Edge proxy](06-edge-caddy.md) · [Guide](README.md) · Next: [8. Connect CI →](08-connect-ci.md)

Each environment has one `.env` on its host, with its secrets and settings. It never goes
through GitHub or CI. Do this for `sit` and `uat` on `lms-nonprod`, and for `prod` on
`lms-prod`.

---

## 1. Put the template in place

As your admin user (the template from part 5 is in your home):

```bash
sudo install -o deploy -g deploy -m 600 ~/env.example /opt/lms/<env>/.env
```

## 2. Generate the secrets

As `deploy`. This fills in the database password and both JWT secrets with fresh random
values:

```bash
sudo -iu deploy
cd /opt/lms/<env>
sed -i \
  -e "s|^POSTGRES_PASSWORD=.*|POSTGRES_PASSWORD=$(openssl rand -hex 32)|" \
  -e "s|^JWT_ACCESS_SECRET=.*|JWT_ACCESS_SECRET=$(openssl rand -base64 48 | tr -d '\n=/+')|" \
  -e "s|^JWT_REFRESH_SECRET=.*|JWT_REFRESH_SECRET=$(openssl rand -base64 48 | tr -d '\n=/+')|" \
  .env
```

Run it once per environment, so each one gets its own values. Run it **before the first
deploy**: Postgres reads `POSTGRES_PASSWORD` only when it creates its database volume, so a new
password later locks the API out of the database.

## 3. Set the rest

`nano .env`, and set:

| Setting            | `sit`                             | `uat`                      | `prod`             |
| ------------------ | --------------------------------- | -------------------------- | ------------------ |
| `DEPLOY_ENV`       | `sit`                             | `uat`                      | `prod`             |
| `IMAGE_PREFIX`     | `ghcr.io/<owner>`                 | `ghcr.io/<owner>`          | `ghcr.io/<owner>`  |
| `CLIENT_URL`       | `http://<NONPROD_IP>:8081`        | `http://<NONPROD_IP>:8082` | `http://<PROD_IP>` |
| `TRUST_PROXY_HOPS` | `2`                               | `2`                        | `2`                |
| `API_DOCS_ENABLED` | `true` if you want Swagger on SIT | empty                      | empty              |

- `IMAGE_PREFIX` is lowercase, with no trailing `/`. The images are pulled from
  `<IMAGE_PREFIX>/lms-server`, `lms-server-migrate` and `lms-client`.
- `CLIENT_URL` is the address users open, with no trailing `/`. Links in emails point there,
  so it must match the edge address from part 6.
- Leave `MAIL_PROVIDER=log` for now. Real email comes in [part 10](10-email-resend.md).
- Keep the other values as they are in the template. Each has a comment explaining it.

## Check

As `deploy`, in `/opt/lms/<env>`:

```bash
grep -c change-me .env                               # 0
grep -E '^(DEPLOY_ENV|IMAGE_PREFIX|CLIENT_URL|TRUST_PROXY_HOPS)=' .env
ls -l .env                                           # -rw------- deploy deploy
```
