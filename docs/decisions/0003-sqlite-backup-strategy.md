# ADR 0003 — SQLite Backup Strategy

**Status:** Accepted  
**Date:** 2026-05-29  
**Author:** Agent (chore/10-sqlite-backup)  
**GitHub issue:** #10

---

## Context

PromptPilot runs a single SQLite database (`users.db`) on a single VPS (currently Railway, migrating to Oracle Cloud Always Free). There is no replication, no standby, and no offsite backup. A disk failure, accidental deletion, or corrupted write cycle would result in permanent, total loss of all user data with no recovery path.

better-sqlite3 v12 ships a built-in `.backup(path)` method that uses SQLite's Online Backup API. It produces a consistent snapshot without locking out active reads/writes during the copy.

Two options were considered:

| Option                                          | Description                                                                                                                  | Cost                     | Offsite? |
| ----------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | ------------------------ | -------- |
| **A — Local daily backup (chosen for Phase 1)** | `db.backup()` on a 24h interval; keep last 7 snapshots in `DATA_DIR/backups/`; prune older ones automatically                | $0                       | No       |
| **B — Litestream continuous replication**       | Open-source binary replicates every WAL frame to S3-compatible storage (e.g. Backblaze B2 free 10 GB tier) in near-real-time | $0 (within B2 free tier) | Yes      |

Phase 1 ships Option A immediately. Option B is the upgrade path once the supervisor creates a Backblaze B2 bucket and provides credentials.

---

## Decision

Implement a daily in-process backup scheduler (Option A):

- Uses `db.backup(destPath)` — SQLite Online Backup API, consistent and non-blocking
- Runs every 24 hours via `setInterval` inside the Node process (same pattern as the weekly-tips scheduler)
- Backups are stored in `<DATA_DIR>/backups/users-YYYY-MM-DD.db`
- Keeps the 7 most recent daily backups; prunes older ones automatically
- Logs success/failure to stdout for Railway/Oracle log monitoring

---

## Consequences

**Good:**

- Zero external dependencies — no new npm packages, no cloud accounts required
- Non-blocking backup (SQLite Online Backup API allows concurrent reads/writes during copy)
- 7-day local retention window for point-in-time restore
- Follows existing in-process scheduler pattern — easy to understand and operate

**Bad:**

- Local-only — a full disk failure or accidental `rm -rf /data` destroys both the live DB and all backups
- Up to 24 hours of data loss on failure (last backup may be ~24h old)
- Backup survives process crashes but not VM/volume failures

**Future work (Option B):**

- Add Litestream replication to Backblaze B2 for offsite continuous backup
- Requires supervisor to create B2 bucket and add `B2_APPLICATION_KEY_ID` and `B2_APPLICATION_KEY` to env
- ADR will be updated when Litestream is added

---

## References

- [better-sqlite3 `.backup()` API](https://github.com/WiseLibs/better-sqlite3/blob/master/docs/api.md#backupdestination-options---promise)
- [SQLite Online Backup API](https://www.sqlite.org/backup.html)
- [Litestream](https://litestream.io/) — future Phase 2 upgrade
- `docs/runbooks/0002-restore-from-backup.md` — restore procedure
