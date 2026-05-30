# Runbook 0002 — Restore SQLite from Daily Backup

**Scope:** Recovering the `users.db` database from a local daily backup snapshot.  
**Related ADR:** `docs/decisions/0003-sqlite-backup-strategy.md`  
**RTO (Recovery Time Objective):** ~10 minutes  
**RPO (Recovery Point Objective):** Up to 24 hours of data loss (last backup may be ~24h old)

---

## When to use this runbook

- The live `users.db` is corrupted or missing
- A bad migration left the database in an inconsistent state
- Data was accidentally deleted and needs to be recovered
- A VM was rebuilt and you need to restore data onto it

---

## What is lost in a restore

A restore replaces the live database with the most recent daily snapshot. Any data written **since the last backup completed** is permanently lost. Check the server logs for `[backup] completed → users-YYYY-MM-DD.db` to know when the last successful backup ran.

---

## Step 1 — SSH into the server

```bash
# Railway (if still active)
railway shell

# Oracle Cloud
ssh ubuntu@<oracle-ip>
```

---

## Step 2 — Confirm backup files exist

```bash
ls -lh $DATA_DIR/backups/
# Expected output: up to 7 files named users-YYYY-MM-DD.db
# Example:
#   users-2026-05-23.db   4.2M
#   users-2026-05-24.db   4.3M
#   users-2026-05-25.db   4.4M
#   ...
#   users-2026-05-29.db   4.5M  ← most recent
```

If `$DATA_DIR` is not set:

```bash
DATA_DIR=/data   # production Oracle path
ls -lh $DATA_DIR/backups/
```

---

## Step 3 — Stop the application

Stopping the app prevents new writes from arriving while you swap the database file.

```bash
# Oracle (pm2)
pm2 stop promptpilot

# Railway — scale down to 0 replicas in the Railway dashboard, or stop the service
```

Verify no app process is holding the DB open:

```bash
lsof $DATA_DIR/users.db 2>/dev/null && echo "STILL OPEN — wait and retry" || echo "Clear to restore"
```

---

## Step 4 — Back up the current (broken) database

Before overwriting, save the broken file in case it contains recoverable data:

```bash
cp $DATA_DIR/users.db $DATA_DIR/users.db.broken-$(date +%Y%m%d-%H%M%S)
```

---

## Step 5 — Copy the backup over the live database

Use the most recent backup (last in the sorted list):

```bash
BACKUP=$DATA_DIR/backups/$(ls $DATA_DIR/backups/ | grep '^users-' | sort | tail -1)
echo "Restoring from: $BACKUP"
cp "$BACKUP" $DATA_DIR/users.db
```

Verify the file looks healthy:

```bash
sqlite3 $DATA_DIR/users.db "PRAGMA integrity_check;"
# Expected: ok
sqlite3 $DATA_DIR/users.db "SELECT COUNT(*) FROM users;"
# Expected: a non-zero number
```

---

## Step 6 — Restart the application

```bash
# Oracle (pm2)
pm2 start promptpilot
pm2 logs promptpilot --lines 20
```

---

## Step 7 — Verify with a health check

```bash
curl https://your-domain.com/health
# Expected: {"status":"ok","db":"connected","aiBackend":"openai",...}
```

Also:

- Open the app in a browser and sign in
- Generate one prompt to confirm the full stack is working

---

## Step 8 — Notify affected users (if significant data loss)

If the restore caused visible data loss (e.g. users' recent prompts are gone), send a notification email. Draft it honestly: state the date/time of the backup, what was lost, and that you've restored service.

---

## Disaster scenario — no local backups available

If `DATA_DIR/backups/` is empty (e.g. volume was deleted):

1. Check if Railway/Oracle has a volume snapshot — both platforms offer point-in-time volume snapshots in their dashboards
2. If no snapshots exist, the data is unrecoverable
3. This is why **Litestream offsite replication** (ADR 0003 Phase 2) is the next priority — file issue #10 comment to track progress

---

## Preventing future incidents

- Confirm `[backup] completed` appears in server logs daily
- Phase 2: add Litestream replication to Backblaze B2 for offsite continuous backup (supervisor: create B2 bucket, add `B2_APPLICATION_KEY_ID` and `B2_APPLICATION_KEY` to env)
