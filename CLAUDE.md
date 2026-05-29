@AGENTS.md

# Claude Code — Project Rules

## Never read these files

- `.env` — contains live secrets (API keys, private keys, passwords). Never read, display, or log its contents.
- `data/users.db` — contains user PII. Never read raw DB contents.
- Any `*.json` file that contains `private_key` or `client_email` (Firebase service account keys).
- Any file matching `*adminsdk*`, `*serviceAccount*`, `*credentials*`.

## Never commit or expose

- Secrets, API keys, tokens, passwords, or private keys in any form.
- The `.env` file (already in `.gitignore` — keep it that way).

## General

- This is a PromptPilot MVP — a prompt-improvement web app with Express + SQLite + vanilla React (no build step).
- Auth uses Firebase (Google + Apple) for social login and email/password as fallback.
- Mobile: `public/` served as PWA. Web: `public-web/`. Shared Express backend: `server.js`.

---

## Architecture principles

1. **No build step.** Frontend files in `public/` and `public-web/` are plain HTML + vanilla JS served directly. Never introduce a bundler, transpiler, or TypeScript to the frontend.
2. **Mobile-first always.** Every UI change must work at 360 px width. Desktop is a progressive enhancement.
3. **Single monolith.** Routes go in `server.js`. Do not silently create new route files without an ADR.
4. **SQLite single-writer.** All DB writes are synchronous via `better-sqlite3`. No concurrent writers.
5. **User isolation.** Every query touching user data must include `WHERE user_id = ?` bound to the authenticated user. No cross-user data mixing ever.
6. **Secrets stay in env.** Never hardcode API keys, JWT secrets, or Firebase credentials. Read only from `process.env.*`.
7. **OpenAI prompt text is private.** Never log, store, or pass user prompt text anywhere except the configured OpenAI API call.

## Stack reference

Stack pinned in `docs/decisions/0001-stack-express-sqlite-vanilla-react.md`.
Vendor advisories and pre-launch checklist in `AGENTS.md`.

| Layer    | Technology                                                                        |
| -------- | --------------------------------------------------------------------------------- |
| Runtime  | Node 22 LTS (upgraded 2026-05-28 — ADR 0002; do NOT go to Node 24, see AGENTS.md) |
| Backend  | Express 4 — monolithic `server.js`                                                |
| Database | SQLite via better-sqlite3 — `/data/users.db`                                      |
| Auth     | Firebase Admin 13 + JWT + bcryptjs                                                |
| AI       | OpenAI SDK 6.37 (no user-supplied API keys)                                       |
| Mobile   | Capacitor 8 + PWA (`public/`)                                                     |
| Hosting  | Fly.io single VM                                                                  |
| Frontend | Vanilla JS, CDN React 18, no bundler, no TypeScript                               |

## What NOT to build

- Desktop-only or extension-only features (destroys Moat 1: mobile-first)
- Anything requiring users to supply their own API key (proven adoption killer)
- Features that train on, aggregate, or sell user prompt data
- Full content generation / ghostwriting (we improve prompts, not replace the author)
- Cross-user data exposure in any form
- Anything facilitating deception, fraud, impersonation, or manipulation
- Features targeting under-13 users without full COPPA controls
- A production backdoor — the `/?k=<OWNER_SECRET>` bypass must be removed before public launch

## Research reference

| File                                   | What it contains                                 |
| -------------------------------------- | ------------------------------------------------ |
| `docs/PRODUCT_BRIEF.md`                | Canonical product definition, moats, constraints |
| `docs/research/FINAL_REPORT.md`        | Research executive summary                       |
| `docs/research/07_product_strategy.md` | ICP, pricing, positioning                        |
| `docs/decisions/`                      | Architecture Decision Records                    |
| `.claude/rules/role-defaults.md`       | Full role defaults and PR review checklist       |

## Locked decisions (file an ADR before changing)

| Decision    | Locked choice                                     |
| ----------- | ------------------------------------------------- |
| Language    | Vanilla JavaScript — no TypeScript, no build step |
| Backend     | Express 4, monolithic `server.js`                 |
| Database    | SQLite via better-sqlite3                         |
| Auth        | Firebase social + JWT + bcryptjs                  |
| Mobile      | Capacitor 8 + PWA                                 |
| Hosting     | Fly.io                                            |
| AI provider | OpenAI (server-side, no user API keys)            |
