# ADR 0002 — Upgrade runtime from Node 20 LTS to Node 22 LTS

**Status:** Accepted
**Date:** 2026-05-28
**Deciders:** Solo project — Barath

---

## Context

Node 20 LTS reached end-of-life on **30 April 2026**. After that date:

- No further security patches are issued for Node 20.
- Cloud providers (AWS Lambda, Google Cloud Functions, Fly.io) begin enforcing
  hard cutoffs, which can prevent new deploys or flag existing ones as non-compliant.
- CVEs discovered after EOL will not be patched in the 20.x line.

This project has been running on Node 20 since the initial commit (`af36943`).
The upgrade was tracked in `docs/SUPERVISOR_TODO.md` item 1.5 with a deadline of
2026-04-30. It is being actioned on 2026-05-28 — approximately one month overdue.

## Decision

Upgrade to **Node 22 LTS** across all environments:

| Artefact                      | Before         | After                             |
| ----------------------------- | -------------- | --------------------------------- |
| `.nvmrc`                      | `20`           | `22`                              |
| `Dockerfile`                  | `node:20-slim` | `node:22-slim`                    |
| `package.json` `engines`      | `>=20`         | `>=22`                            |
| CI (`ci.yml`, `security.yml`) | reads `.nvmrc` | reads `.nvmrc` — no change needed |

Node 24 is explicitly **not** chosen because `better-sqlite3` 12.x has a known
build failure on Node 24+ caused by deprecated V8 API calls (GitHub issue #1411).
Node 22 LTS is supported until April 2027 and is confirmed compatible with
`better-sqlite3` 12.10.0.

## Consequences

**Positive:**

- Restores active security support.
- Unblocks Fly.io deploy pipeline.
- Node 22 ships V8 12.4, with performance improvements to async/await and
  compiled code caches that benefit the Express request cycle.

**Negative / risks:**

- `better-sqlite3` must be rebuilt against Node 22 bindings on first `npm ci`.
  The Dockerfile already installs `python3 make g++` for native builds — no
  change needed.
- If any `npm ci` step in CI fails with a native-build error, check the
  `better-sqlite3` GitHub issue tracker before proceeding.

**Not changed:**

- Express 4.18.x — fully compatible with Node 22.
- Firebase Admin 13 — fully compatible with Node 22.
- OpenAI SDK 6.37 — fully compatible with Node 22.

## Upgrade path to Node 24 (future)

Do **not** upgrade to Node 24 until `better-sqlite3` explicitly declares Node 24
support. Monitor https://github.com/WiseLibs/better-sqlite3/issues/1411.
Node 22 LTS EOL is April 2027 — plenty of runway.
