# 11. Backups and restore

[← 10. Email with Resend](10-email-resend.md) · [Guide](README.md) · Next: [12. Day-to-day operations →](12-operations.md)

A nightly job dumps the PROD and UAT databases with `pg_dump` and uploads them to Object
Storage. Dumps older than 14 days are deleted after each successful upload. SIT isn't backed
up: it's for testing, and it's where you try a restore.

You need the bucket and the two access keys from [part 4, step 3](04-linode.md#3-object-storage-for-backups).

---

## 1. `backup.env`, once per host

As your admin user (the template from part 5 is in your home):

```bash
sudo install -o deploy -g deploy -m 600 ~/backup.env.example /opt/lms/backup.env
```

Then as `deploy`, `nano /opt/lms/backup.env`:

| Setting                                  | Value                                                    |
| ---------------------------------------- | -------------------------------------------------------- |
| `BACKUP_BUCKET`                          | Your bucket, e.g. `lms-backups`                          |
| `BACKUP_KEEP_DAYS`                       | `14`                                                     |
| `RCLONE_CONFIG_BACKUP_ENDPOINT`          | The bucket's endpoint, e.g. `in-maa-1.linodeobjects.com` |
| `RCLONE_CONFIG_BACKUP_ACCESS_KEY_ID`     | This host's access key                                   |
| `RCLONE_CONFIG_BACKUP_SECRET_ACCESS_KEY` | This host's secret key                                   |

Use `lms-backup-nonprod` on `lms-nonprod` and `lms-backup-prod` on `lms-prod`. Keep the
format `KEY=value`, with no quotes and no spaces around `=`.

## 2. Run one by hand

The script is uploaded by every server deploy, so the environment needs one server deploy
first. As `deploy`:

```bash
bash /opt/lms/prod/backup-db.sh --env prod      # on lms-prod
bash /opt/lms/uat/backup-db.sh --env uat        # on lms-nonprod
```

Then list the bucket:

```bash
docker run --rm --env-file /opt/lms/backup.env rclone/rclone:1 lsl backup:<BACKUP_BUCKET>/prod
```

## 3. Schedule it nightly

As `deploy`, `crontab -e`, and add the line for that host:

```cron
# lms-prod (times are the host's clock, UTC on most cloud images)
15 3 * * * bash /opt/lms/prod/backup-db.sh --env prod >> /opt/lms/prod/backup.log 2>&1
```

```cron
# lms-nonprod
45 3 * * * bash /opt/lms/uat/backup-db.sh --env uat >> /opt/lms/uat/backup.log 2>&1
```

Nothing alerts you when a backup fails, so read `backup.log` now and then:

```bash
tail -n 20 /opt/lms/prod/backup.log
```

## 4. Try a restore on SIT

A backup is only proven once it has been restored. Restoring **replaces the whole database**
of the environment you run it in, so do this on SIT. As `deploy`, on `lms-nonprod`:

```bash
cd /opt/lms/sit
compose() { docker compose --env-file .env --env-file versions.env "$@"; }

# 1. Pick a dump from UAT, and download it here.
docker run --rm --env-file /opt/lms/backup.env rclone/rclone:1 lsl backup:<BACKUP_BUCKET>/uat
docker run --rm --user "$(id -u):$(id -g)" --env-file /opt/lms/backup.env -v "$PWD:/data" \
  rclone/rclone:1 copyto backup:<BACKUP_BUCKET>/uat/<file>.dump /data/restore.dump

# 2. Stop the API, so nothing writes during the restore.
compose stop api

# 3. Restore: drop what's there and load the dump, in one transaction.
compose exec -T postgres pg_restore -U lms -d lms --clean --if-exists --no-owner \
  --single-transaction < restore.dump

# 4. Bring the schema up to the running API's version, then start it.
compose run --rm migrate
compose up -d --wait api
compose exec -T api wget -q -O - http://127.0.0.1:3000/health/ready

rm restore.dump
```

To test with a **prod** dump instead, use the `prod/` folder in step 1: each host's key can
read the whole bucket. That data belongs to real users, so delete it from SIT after the test.

## Check

- The bucket has a fresh dump under `prod/` and `uat/` every morning.
- After the restore, SIT shows UAT's data, and you can log in with a UAT account.
