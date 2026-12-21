# 5. Host bootstrap

[← 4. Linode](04-linode.md) · [Guide](README.md) · Next: [6. Edge proxy →](06-edge-caddy.md)

Run once per VM: first `lms-nonprod`, then `lms-prod`. The table shows what differs:

| VM            | `<role>`  | CI key                          | Folders it creates                              |
| ------------- | --------- | ------------------------------- | ----------------------------------------------- |
| `lms-nonprod` | `nonprod` | `~/.ssh/lms/lms-ci-nonprod.pub` | `/opt/lms/edge`, `/opt/lms/sit`, `/opt/lms/uat` |
| `lms-prod`    | `prod`    | `~/.ssh/lms/lms-ci-prod.pub`    | `/opt/lms/edge`, `/opt/lms/prod`                |

---

## 1. Run the bootstrap

From the repo root on your machine:

```bash
scp deploy/scripts/bootstrap-host.sh ~/.ssh/lms/lms-ci-<role>.pub ~/.ssh/id_ed25519.pub root@<host>:
ssh root@<host>
```

On the host, as root:

```bash
bash bootstrap-host.sh --role <role> \
  --ci-key "$(cat lms-ci-<role>.pub)" \
  --admin-user <admin> --admin-key "$(cat id_ed25519.pub)"
```

**Keep this root session open.** In a **new** terminal, check your admin login before you
close it, because root login is now off:

```bash
ssh <admin>@<host> 'sudo true && echo ok'
```

## 2. Name the VM

Ubuntu images start with the hostname `localhost`, which makes the two consoles look alike:

```bash
sudo hostnamectl set-hostname lms-nonprod   # or lms-prod
```

## 3. Copy the deploy files

From the repo root on your machine:

```bash
scp -r deploy/edge deploy/env.example deploy/backup.env.example <admin>@<host>:
```

They land in your admin user's home. Parts 6, 7 and 11 install them into `/opt/lms`.

## Working on the host from now on

- Log in as yourself: `ssh <admin>@<host>`.
- `/opt/lms` belongs to `deploy` (mode 750), and your admin user isn't in the `docker`
  group. For anything in `/opt/lms` or with Docker, switch user: `sudo -iu deploy`.
- If SSH ever locks you out, use the **LISH console** (Linode → the VM → **Launch LISH
  Console**). It works without SSH.

## Check

On the host:

```bash
hostname                                         # lms-nonprod or lms-prod
sudo -iu deploy docker network ls | grep edge    # the edge network exists
sudo ls -l /opt/lms                              # edge, plus sit and uat, or prod
sudo ssh-keygen -lf /home/deploy/.ssh/authorized_keys
```

The last line must print the same fingerprint as `ssh-keygen -lf ~/.ssh/lms/lms-ci-<role>.pub`
on your machine. If it doesn't, fix it now: see
[Troubleshooting](13-troubleshooting.md#ci-ssh-permission-denied-publickey).
