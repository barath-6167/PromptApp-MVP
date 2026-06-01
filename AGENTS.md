# AGENTS.md — PromptPilot

> Machine-readable context for Claude Code and other AI coding agents.
> Humans: see CLAUDE.md for the guardrail rules. See docs/ for research and decisions.
> Last updated: 2026-05-25.

---

## Project identity

- **App:** PromptPilot — transforms rough AI prompts into advanced, LLM-friendly versions
- **Stack:** Node 22 LTS, Express 4, better-sqlite3, Firebase Admin 13, OpenAI SDK 6.37, Capacitor 8, Fly.io
- **ADR:** `docs/decisions/0001-stack-express-sqlite-vanilla-react.md`
- **Role defaults:** `.claude/rules/role-defaults.md`

---

## Repository layout

```
server.js              — single monolithic Express backend (~2,630 lines)
public/                — PWA / mobile frontend (Capacitor shell points here)
  index.html           — app shell
  app.js               — all frontend logic (vanilla JS, CDN React)
  sw.js                — service worker
  manifest.json        — PWA manifest
public-web/            — web / desktop frontend
  index.html
  app.js
docs/                  — all process and product documentation
  decisions/           — Architecture Decision Records (Nygard format)
  research/            — competitive research (Sections 1–2 of playbook)
  specs/               — feature specs
  runbooks/            — operational procedures
  ...
.claude/rules/         — agent role defaults and constraints
.claude/prompts/       — session protocol for worker sessions
android/               — Capacitor Android shell
ios/                   — Capacitor iOS shell
data/                  — SQLite database volume (gitignored; Fly.io persistent volume)
```

---

## Key patterns (read before editing)

### API routes (`server.js`)

Every API route follows this pattern:

```js
app.post('/api/example', authenticateToken, limiter, async (req, res) => {
  const { field } = req.body; // destructure only what you need
  if (!field) return res.status(400).json({ error: 'field required' });
  // ... business logic using db.prepare().run() or .get() or .all()
  res.json({ result: value });
});
```

- `authenticateToken` — JWT middleware; sets `req.user = { id, email }`
- `limiter` — express-rate-limit instance (15 req / 15 min default)
- All DB calls are synchronous (`better-sqlite3` — no await)
- Never return raw DB rows; project only the fields the client needs

### Database (`server.js`, top section)

```js
const db = new Database(DB_PATH);
const stmt = db.prepare('SELECT * FROM users WHERE id = ?');
const row = stmt.get(userId);
```

- Schema initialised via `db.exec(CREATE TABLE IF NOT EXISTS ...)` at startup
- All writes use prepared statements with `?` parameter binding — never string interpolation
- User isolation: every query touching user data includes `WHERE user_id = ?`

### Frontend (both `public/app.js` and `public-web/app.js`)

- Vanilla JS — no import/export, no bundler, no TypeScript
- React 18 loaded via CDN: `React`, `ReactDOM` are globals
- Firebase loaded via CDN: `firebase`, `auth`, `googleProvider`, `appleProvider` are globals
- State management: plain JS variables + `render()` calls
- API calls via `fetch('/api/...')` with JWT in `Authorization: Bearer <token>` header

### Auth flow

1. Social login (Google/Apple) → Firebase client SDK → `idToken`
2. `POST /api/auth/firebase` with `{ idToken }` → server validates with Firebase Admin → returns JWT
3. JWT stored in `localStorage` → sent with every subsequent API call
4. Email/password login → `POST /api/auth/login` → returns JWT directly

---

## Vendor pins and known issues

### Node.js 22 LTS — EOL: April 2027

**Upgraded 2026-05-28** (was Node 20, which reached EOL 2026-04-30). ADR: `docs/decisions/0002-upgrade-node-22.md`.

- `.nvmrc` → `22`
- Dockerfile base image: `node:22-slim`
- **Do NOT upgrade to Node 24** — better-sqlite3 12.x has known build failures on Node 24+ (GitHub issue #1411)

### Express 4.18.2 — Stable; Express 5 available

- Express 5 released stable October 2024; breaking changes affect route params, static dotfiles, `req.body` default
- Safe on Express 4 through 2026; plan migration to Express 5 after Node 22 upgrade (target Q3 2026)
- No CVEs in Express 4 itself in 2025–2026 (some historical CVEs in `res.redirect` and `res.location` — fixed in 4.18.x)

### better-sqlite3 12.10.0 — Safe on Node 22; Node 24+ incompatible

- **Do NOT upgrade to Node 24** without first verifying better-sqlite3 builds successfully (known build failures via deprecated V8 API calls — GitHub issue #1411)
- Node 22 LTS: confirmed compatible
- SQLite 3.52.0 had a critical WAL-reset bug; use 3.51.3 or 3.52.1+
- Fly.io: data lives at `/data/users.db` on a persistent volume — do not delete the volume

### Capacitor 8.3.3 — Actively maintained; safe through 2026

- iOS deployment target minimum: iOS 15.0 (some plugins require 16.0)
- Android: Kotlin 2.0+ required; `kotlinOptions` deprecated, use `compilerOptions`
- PWA + native shell pattern: fully supported, no deprecations
- Xcode 26.0+ required for iOS builds

### Firebase Admin 13.0.0

- Required for Apple Sign-In server-side validation (App Store requirement)
- Do not log Firebase service account credentials — they are read from env at startup
- Files matching `*adminsdk*`, `*serviceAccount*`, `*credentials*` are gitignored and must never be committed

### OpenAI SDK 6.37.0

- Model: configured via `OPENAI_MODEL` env var
- All completions must set explicit `max_tokens`
- User prompt text is private: never log it, never pass it outside the configured OpenAI call
- Rate limiting on `/api/generate`, `/api/diagnose`, `/api/adapt`, `/api/translate` is critical — OpenAI costs money per call

---

## In-process schedulers

These run inside the Node process (not as separate workers):

| Scheduler         | File / line                                              | Frequency    | Purpose                                              |
| ----------------- | -------------------------------------------------------- | ------------ | ---------------------------------------------------- |
| Weekly tips email | `server.js` (search: `weeklyTips` or `setInterval`)      | Weekly       | Sends tips to opted-in users                         |
| Progress tracker  | `server.js` (search: `progressTracker` or `setInterval`) | Configurable | Updates user prompt quality scores                   |
| Daily DB backup   | `server.js` (search: `runDailyBackup`)                   | Daily (24 h) | Backs up SQLite to `DATA_DIR/backups/`; keeps 7 days |

**Note:** Both schedulers share the HTTP server process. A crash restarts both. Fly.io
auto-restarts. This is an accepted MVP trade-off (see ADR 0001).

If adding a new scheduler: document it in this table before merging.

---

## Environment variables (reference — never read `.env` directly)

All variables are documented in `.env.example`. Key ones:

| Variable                | Purpose                                              |
| ----------------------- | ---------------------------------------------------- |
| `PORT`                  | Express listen port (default 3000)                   |
| `JWT_SECRET`            | ≥32-char secret for JWT signing                      |
| `OPENAI_API_KEY`        | OpenAI API key                                       |
| `OPENAI_MODEL`          | Model to use (e.g. `gpt-4o-mini`)                    |
| `FIREBASE_PROJECT_ID`   | Firebase project                                     |
| `FIREBASE_CLIENT_EMAIL` | Firebase service account (never commit)              |
| `FIREBASE_PRIVATE_KEY`  | Firebase service account key (never commit)          |
| `EMAIL_USER`            | Gmail address for nodemailer                         |
| `EMAIL_PASS`            | Gmail App Password (upgrade path: SendGrid/Postmark) |
| `OWNER_SECRET`          | MVP backdoor — **remove before public launch**       |

---

## Fly.io deployment

```bash
fly deploy --app promptpilot          # standard deploy
fly logs --app promptpilot            # tail logs
fly status --app promptpilot          # VM health + recent deploys
fly ssh console --app promptpilot     # SSH into the VM
```

Persistent volume is mounted at `/data`. The SQLite file is `/data/users.db`.
Do not delete the volume — it contains all user data.

Full procedure: `docs/runbooks/0001-deploy-to-fly.md` (to be written).

---

## Pre-launch checklist (critical items)

- [x] Remove owner-secret backdoor (`/?k=<OWNER_SECRET>`) from `server.js` (done 2026-05-28, commit 34b5756)
- [x] Upgrade Node 20 → Node 22 LTS (done 2026-05-28, ADR 0002)
- [x] Add GDPR deletion cascade for all user-linked tables (done 2026-05-28)
- [x] Add hard 13+ age gate (COPPA) (done 2026-05-28)
- [x] Update onboarding to name "OpenAI GPT-4o-mini" specifically (Apple iOS 5.1.2(i)) (done 2026-05-28)
- [x] Daily SQLite backup with 7-day retention (done 2026-05-28, commit d67bc1f, ADR 0003)
- [x] Migrate to Oracle Cloud Always Free VM (done 2026-06-01 — IP 64.181.222.33, pm2 + Caddy + UFW)
- [ ] Integrate Stripe billing (currently deferred — tracked in `docs/SUPERVISOR_TODO.md`)
- [ ] Upgrade email provider from Gmail App Password to SendGrid/Postmark
- [ ] Purchase custom domain and configure HTTPS via Caddy + Let's Encrypt
- [ ] Add domain to Firebase authorized domains (OCI Console + Firebase Console)

---

## Enterprise development workflow

This is the canonical process. Every change — bug fix, feature, doc — must follow it.
The CEO never directs individual changes. Agents pull from the issue queue.

### Pipeline

```
Sentry error ──────────────────────────────────────────────────┐
                                                               ▼
                                               GitHub Issue (Inbox column)
                                                               │
                                               Triage: label + priority
                                                               │
                                               Backlog ──► This Sprint
                                                               │
                                               Agent picks up issue (max 2 parallel)
                                                               │
                                               Branch: <type>/<issue#>-<slug>
                                                               │
                                               Code → npm test → npm run lint
                                                               │
                                               PR (Closes #<issue>)
                                                               │
                                               CI passes → CEO reviews → Merge
                                                               │
                                               Railway auto-deploys
                                                               │
                                               Sentry monitors runtime ──────────────┘
```

### Agent rules

- **Maximum 2 agents running in parallel** at any time. Never start a third.
- Each agent owns exactly **one issue**. No combining unrelated issues in a single PR.
- Agent reads `CLAUDE.md → AGENTS.md → .claude/rules/role-defaults.md → docs/SUPERVISOR_TODO.md` before touching any code.
- Agent **never commits to `main`** — always branch → PR → merge.
- Agent marks issue `status:in-progress` when it starts; closes it on merge.
- If an issue is blocked (`status:blocked`), agent comments on the issue explaining the blocker and stops.

### Issue priority order for agents

Agents always pick the highest-priority unblocked issue:

1. `priority:critical` + not `status:blocked`
2. `priority:high` + not `status:blocked`
3. `priority:medium` + not `status:blocked`

Never start `status:blocked` issues — comment and move on.

### Error monitoring pipeline

Sentry (free tier, 5,000 errors/month) is the runtime error source.
Errors flow to GitHub issues via the native Sentry–GitHub integration:

1. Sentry → Settings → Integrations → GitHub → Connect `barath-6167/Barath-PromptpilotTake2`
2. Create an alert rule: **"New issue with level ≥ error"** → action: **"Create a GitHub issue"**
3. GitHub issue auto-lands in Inbox column of the Projects board
4. Agent picks it up as a `type:bug priority:critical` issue

### Board columns and what lives in each

| Column      | What goes here                                        |
| ----------- | ----------------------------------------------------- |
| Inbox       | Auto-added new issues (from Sentry or manual filing)  |
| Backlog     | Triaged but not yet scheduled                         |
| This Sprint | Issues the agents will work on this week              |
| In Progress | Agent has a branch open                               |
| In Review   | PR open, awaiting merge                               |
| Done        | Merged and deployed                                   |
| Blocked     | Waiting on supervisor (external account, legal, etc.) |

### How to enable board auto-add (one-time supervisor setup)

1. Open the Projects board on GitHub
2. Click **⚙ Settings** (top-right of board)
3. Under **Workflows** → enable **"Item added to repository"**
4. Filter: all issues in `barath-6167/Barath-PromptpilotTake2`
5. This auto-adds every new issue to the **Inbox** column

---

## What NOT to do (agent hard constraints)

See `.claude/rules/role-defaults.md` for the full list. Short version:

- Never read `.env`, `data/users.db`, or Firebase credential files
- Never add SQL string interpolation — always use prepared statement parameters
- Never log user prompt text
- Never mix data across users (every query must filter by `user_id`)
- Never add a new endpoint without JWT auth + rate limiting
- Never add a new npm package without a stated reason
- Never create new route files without an ADR (routes go in `server.js` for now)

<!-- CI smoke test: this line will be removed -->
