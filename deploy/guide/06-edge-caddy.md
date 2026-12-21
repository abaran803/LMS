# 6. Edge proxy (Caddy)

[← 5. Host bootstrap](05-host-bootstrap.md) · [Guide](README.md) · Next: [7. Environment `.env` files →](07-environment-env.md)

One Caddy container per VM. It is the only container that publishes ports, and it sends each
site address to that environment's `web` container.

---

## 1. Install the edge files

On the host, as your admin user (the files from part 5 are in your home):

```bash
sudo cp -r ~/edge/. /opt/lms/edge/ && sudo chown -R deploy:deploy /opt/lms/edge
```

## 2. Write its `.env`

```bash
sudo -iu deploy
cd /opt/lms/edge
cp env.example .env
nano .env
```

| Setting        | `lms-nonprod` | `lms-prod` |
| -------------- | ------------- | ---------- |
| `EDGE_HOST`    | `nonprod`     | `prod`     |
| `SIT_ADDRESS`  | `:8081`       | not used   |
| `UAT_ADDRESS`  | `:8082`       | not used   |
| `PROD_ADDRESS` | not used      | `:80`      |

**`EDGE_HOST` must match the VM.** It picks `caddy/hosts/<EDGE_HOST>.caddy`, the sites
that host serves. With `nonprod` on the prod VM, Caddy serves only 8081 and 8082, and port 80
gets no reply at all.

## 3. Start it

Still as `deploy`, in `/opt/lms/edge`:

```bash
docker compose up -d
docker compose exec caddy printenv EDGE_HOST    # nonprod or prod, matching this VM
```

## Changing the settings later

Caddy reads `.env` only when its container starts. A Caddy reload doesn't pick up a `.env`
change. After editing `.env`, recreate the container:

```bash
docker compose up -d --force-recreate
docker compose exec caddy printenv EDGE_HOST
```

After editing a file in `caddy/`, a reload is enough:

```bash
docker compose exec caddy caddy reload --config /etc/caddy/Caddyfile
```

## Check

From your machine:

```bash
curl -s -o /dev/null -w '%{http_code}\n' http://<NONPROD_IP>:8081   # 502
curl -s -o /dev/null -w '%{http_code}\n' http://<NONPROD_IP>:8082   # 502
curl -s -o /dev/null -w '%{http_code}\n' http://<PROD_IP>           # 502
```

`502` is right at this point: Caddy answers, but no app is deployed behind it yet. If one
gives no reply at all (`000`), check that VM's `EDGE_HOST` and its firewall rules.
