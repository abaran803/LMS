# 3. GitHub: branches, rules, environments, CI keys

[← 2. Repository files](02-repository-files.md) · [Guide](README.md) · Next: [4. Linode →](04-linode.md)

This part prepares GitHub and creates the SSH keys CI will use. The environment **secrets**
come later, in [part 8](08-connect-ci.md), once the hosts exist.

---

## 1. Release branches

Create both from `main`, which already has every file from part 2:

```bash
git fetch origin
git push origin origin/main:refs/heads/release/server
git push origin origin/main:refs/heads/release/client
```

## 2. Protect the branches

Settings → **Rules** → **Rulesets** → **New branch ruleset**:

- **Name:** `protected branches`. **Enforcement status:** Active.
- **Target branches:** add `main`, and the pattern `release/*`.
- **Rules:** tick **Restrict deletions**, **Require a pull request before merging**, and
  **Block force pushes**.
- Under **Require a pull request before merging**, set **Required approvals** to `0` if you
  work alone. GitHub doesn't let you approve your own pull request, so `1` would block every
  merge. With a team, set it to `1` or more.

The ruleset must say **Active**. A ruleset that is saved as **Disabled** protects nothing.

Leave **Require status checks** off. `ci.yml` and `client.yml` run only when their app's files
change, and a required check that never runs leaves the pull request blocked for good.

## 3. Environments

Settings → **Environments** → **New environment**, three times: `sit`, `uat`, `prod`.

Give every environment the same **Deployment branches and tags** rule: choose **Selected
branches and tags**, then add:

| Type   | Pattern     |
| ------ | ----------- |
| Tag    | `server-v*` |
| Tag    | `client-v*` |
| Branch | `release/*` |

The tags are how releases deploy. The `release/*` branches are for a rollback run by hand
from the Actions tab.

Then, per environment:

| Setting             | `sit` | `uat` | `prod`  |
| ------------------- | ----- | ----- | ------- |
| Required reviewers  | none  | none  | **you** |
| Prevent self-review | —     | —     | off     |
| Wait timer          | off   | off   | off     |

Leave the wait timer off everywhere: it delays every deploy, and deleting it later cancels
any deploy that is waiting on it. The reviewer on `prod` is the only gate.

Leave **Prevent self-review** off on `prod` if you work alone. You push the tags yourself, and
with it on, GitHub wouldn't let you approve your own deploy.

**Check:**

```bash
for e in sit uat prod; do
  echo "== $e"
  gh api repos/<owner>/<repo>/environments/$e --jq '.protection_rules[] | "\(.type) \([.reviewers[]?.reviewer.login] | join(","))"'
  gh api repos/<owner>/<repo>/environments/$e/deployment-branch-policies --jq '.branch_policies[] | "  \(.type) \(.name)"'
done
```

Every environment lists `branch_policy` with the three patterns. Only `prod` lists
`required_reviewers`, and none lists `wait_timer`.

**Check the ruleset** too:

```bash
gh api repos/<owner>/<repo>/rulesets --jq '.[] | "\(.name): \(.enforcement)"'
```

Your ruleset shows `active`.

## 4. CI keys, one per host

Make them on your machine, **outside the repo**, so a private key can never be committed:

```bash
mkdir -p ~/.ssh/lms && chmod 700 ~/.ssh/lms
ssh-keygen -t ed25519 -N '' -C lms-ci-nonprod -f ~/.ssh/lms/lms-ci-nonprod
ssh-keygen -t ed25519 -N '' -C lms-ci-prod    -f ~/.ssh/lms/lms-ci-prod
```

- The `.pub` halves go to the hosts in [part 5](05-host-bootstrap.md).
- The private halves go to GitHub in [part 8](08-connect-ci.md), and are then deleted here.

A separate key per host means that a leaked non-prod key can't reach production.

## Check

- `release/server` and `release/client` exist on GitHub.
- The ruleset is Active, on `main` and `release/*`.
- The three environments match the table above.
- `ls ~/.ssh/lms` shows four files: two keys and their `.pub` halves.
