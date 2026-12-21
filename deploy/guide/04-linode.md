# 4. Linode: VMs, firewalls, storage

[← 3. GitHub](03-github.md) · [Guide](README.md) · Next: [5. Host bootstrap →](05-host-bootstrap.md)

Done in the Linode Cloud Manager. This is the only part that knows the provider: on another
cloud, create the same things there and the rest of the guide is unchanged.

---

## 1. Two VMs

Create two Linodes:

| Label         | Image            | Size to start | Runs     |
| ------------- | ---------------- | ------------- | -------- |
| `lms-nonprod` | Ubuntu 24.04 LTS | 2 GB          | SIT, UAT |
| `lms-prod`    | Ubuntu 24.04 LTS | 1–2 GB        | PROD     |

- Put both in the same region.
- Under **SSH Keys**, add your own public key, so you can log in as root for the bootstrap.
- After creation, note each VM's **public IPv4** as `<NONPROD_IP>` and `<PROD_IP>`.

## 2. A Cloud Firewall per VM

Networking → **Firewalls** → **Create Firewall**. One per VM, each attached to its Linode.

- **Inbound policy:** Drop. **Outbound policy:** Accept.
- **Inbound rules,** all TCP, source any IPv4 and IPv6:

| Firewall      | Ports                                          |
| ------------- | ---------------------------------------------- |
| `lms-nonprod` | 22, 8081 (SIT), 8082 (UAT)                     |
| `lms-prod`    | 22, 80, 443 (443 is used once a domain is set) |

- After adding or changing rules, click **Save Changes**. Until you do, the firewall keeps
  its old rules.

Keep port 22 open to every address. GitHub's runners deploy over SSH, and their addresses
change, so limiting 22 to your own IP would block CI. Key-only login, set up by the
bootstrap, is what protects it.

## 3. Object Storage, for backups

You can do this now or when you reach [part 11](11-backups.md).

1. Object Storage → **Create Bucket**, in the same region as the VMs, e.g. `lms-backups`.
   Note its endpoint, e.g. `in-maa-1.linodeobjects.com`.
2. Object Storage → **Access Keys** → **Create Access Key**, once per host:
   `lms-backup-nonprod` and `lms-backup-prod`. Choose **Limited Access**, with **Read/Write**
   on that bucket only. Copy each secret key straight away: it is shown once.

One key per host means you can revoke one without touching the other.

## Check

- From your machine, `ssh root@<NONPROD_IP> true` and `ssh root@<PROD_IP> true` both work.
- Each Linode's **Network** tab shows its firewall, with status Enabled.
- `curl -m 5 http://<NONPROD_IP>:8081` fails with "connection refused". That means the
  firewall lets it through and nothing is listening yet, which is right at this point.
