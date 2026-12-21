# 8. Connect CI to the hosts

[← 7. Environment `.env` files](07-environment-env.md) · [Guide](README.md) · Next: [9. First release →](09-first-release.md)

GitHub needs four secrets and one variable per environment to reach its host. Run the
commands from the repo folder on your machine, logged in with `gh`.

| Environment | Host           | CI key           | `APP_URL`                  |
| ----------- | -------------- | ---------------- | -------------------------- |
| `sit`       | `<NONPROD_IP>` | `lms-ci-nonprod` | `http://<NONPROD_IP>:8081` |
| `uat`       | `<NONPROD_IP>` | `lms-ci-nonprod` | `http://<NONPROD_IP>:8082` |
| `prod`      | `<PROD_IP>`    | `lms-ci-prod`    | `http://<PROD_IP>`         |

---

## 1. Verify each host's SSH key

CI connects only to a host whose key it already knows (`DEPLOY_KNOWN_HOSTS`). Take that key
from the network, but first prove it's really your VM's, by comparing with what the VM reports
in its own console.

**On the VM**, in its LISH console (Linode → the VM → **Launch LISH Console**):

```bash
hostname -I; ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub
```

The first line shows which VM this is. Check the IP before you compare anything.

**On your machine**, for the same IP:

```bash
ssh-keyscan -t ed25519 <host> 2>/dev/null | ssh-keygen -lf -
```

The two `SHA256:…` fingerprints must be the same. Compare only lines from the same VM: the two
VMs have different keys by design. If one VM's two fingerprints differ, stop. Something may
sit between you and the host. Don't go on until you know why.

## 2. Set the secrets and variables

`gh secret set` reads the value from a file or a pipe, so the private keys are never pasted
or shown:

```bash
# sit and uat: the non-prod host
for e in sit uat; do
  gh secret set DEPLOY_HOST        --env $e --body <NONPROD_IP>
  gh secret set DEPLOY_USER        --env $e --body deploy
  gh secret set DEPLOY_SSH_KEY     --env $e < ~/.ssh/lms/lms-ci-nonprod
  ssh-keyscan -t ed25519 <NONPROD_IP> 2>/dev/null | gh secret set DEPLOY_KNOWN_HOSTS --env $e
done

# prod
gh secret set DEPLOY_HOST        --env prod --body <PROD_IP>
gh secret set DEPLOY_USER        --env prod --body deploy
gh secret set DEPLOY_SSH_KEY     --env prod < ~/.ssh/lms/lms-ci-prod
ssh-keyscan -t ed25519 <PROD_IP> 2>/dev/null | gh secret set DEPLOY_KNOWN_HOSTS --env prod

# the address each smoke test calls
gh variable set APP_URL --env sit  --body http://<NONPROD_IP>:8081
gh variable set APP_URL --env uat  --body http://<NONPROD_IP>:8082
gh variable set APP_URL --env prod --body http://<PROD_IP>
```

## 3. Test each key the way CI uses it

Strict host key checking, with only the verified key known:

```bash
ssh-keyscan -t ed25519 <NONPROD_IP> 2>/dev/null > /tmp/kh-nonprod
ssh-keyscan -t ed25519 <PROD_IP>    2>/dev/null > /tmp/kh-prod

ssh -i ~/.ssh/lms/lms-ci-nonprod -o IdentitiesOnly=yes -o StrictHostKeyChecking=yes \
  -o UserKnownHostsFile=/tmp/kh-nonprod deploy@<NONPROD_IP> 'hostname; ls /opt/lms'
ssh -i ~/.ssh/lms/lms-ci-prod -o IdentitiesOnly=yes -o StrictHostKeyChecking=yes \
  -o UserKnownHostsFile=/tmp/kh-prod deploy@<PROD_IP> 'hostname; ls /opt/lms'
```

- The first prints `lms-nonprod` and `edge sit uat`. The second prints `lms-prod` and
  `edge prod`.
- Each key must be **refused** by the other host: the prod key on `<NONPROD_IP>`, and the
  non-prod key on `<PROD_IP>`, both answer `Permission denied (publickey)`.

`Permission denied` from the right key on its own host:
see [Troubleshooting](13-troubleshooting.md#ci-ssh-permission-denied-publickey).

## 4. Delete the local private keys

Once both tests pass, the private keys only need to exist in GitHub:

```bash
rm -rf ~/.ssh/lms /tmp/kh-nonprod /tmp/kh-prod
```

If you ever need a key again, make a new pair. Put the public half in the host's
`/home/deploy/.ssh/authorized_keys` and the private half in `DEPLOY_SSH_KEY`.

## Check

```bash
for e in sit uat prod; do echo "== $e"; gh secret list --env $e; gh variable list --env $e; done
```

Each environment lists `DEPLOY_HOST`, `DEPLOY_KNOWN_HOSTS`, `DEPLOY_SSH_KEY`, `DEPLOY_USER`, and
`APP_URL` with its address.
