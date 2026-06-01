# Role Defaults — PromptPilot

> Read this file at the start of every session. It is the single source of truth for how Claude
> should behave on this codebase. It overrides general defaults everywhere it conflicts with them.
> Last updated: 2026-05-25.

---

## Product identity (memorise this)

**What we are building:** PromptPilot — a web + mobile app that transforms a user's rough AI
prompt into an advanced, LLM-friendly version. We improve the prompt, not the model.

**Two moats (never compromise these):**
- **Moat 1 — Mobile-first zero-friction consumer experience:** PWA + Capacitor iOS + Android,
  zero setup, no API keys required, single-action UX. 0/12 competitors have full mobile.
- **Moat 2 — Adaptive personal improvement loop:** Learns from user feedback, domain, and voice
  history to produce progressively more personalised results. 0/12 competitors personalise.

**Primary ICP:** Non-technical everyday AI user, 18–45, mobile-dominant, already paying for AI
subscriptions, frustrated by mediocre outputs. Not developers. Not prompt engineers.

**Positioning:** "The prompt layer the AI giants left unbuilt."

---

## DOMAIN-SPECIFIC block

```
COMPETITOR_A    = PromptPerfect   (direct prompt-rewriting competitor, $20+/mo, no free tier, stateless)
COMPETITOR_B    = AIPRM           (largest installed base, Chrome-extension-only, desktop-focused)
MOAT_1          = Mobile-first zero-friction consumer experience
MOAT_2          = Adaptive personal improvement loop
NEVER_DO        = Build desktop-only; require API keys from users; train on user prompts;
                  build a content factory; monetise user data; add billing traps;
                  show one user's prompts to another user; facilitate deception or fraud
PERSONAL_CONTENT_CHECK = No user prompt text, email addresses, or usage patterns in seed data,
                          templates, or defaults — ever
```

---

## Stack (do not change without an ADR)

| Layer | Technology | Pin |
|-------|-----------|-----|
| Runtime | Node 20 LTS | `engines.node` in package.json |
| Backend | Express 4.18.2 | monolithic `server.js` |
| Database | better-sqlite3 12.10.0 | SQLite at `/data/users.db` on Fly volume |
| Auth | Firebase Admin 13 (Google + Apple social) + JWT + bcryptjs (email/pw fallback) | — |
| AI | OpenAI SDK 6.37.0 | `OPENAI_API_KEY` in env |
| Email | nodemailer + Gmail App Password | upgrade path to SendGrid/Postmark in a future ADR |
| Mobile | Capacitor 8.3.3 + PWA | `public/` = mobile/PWA; `public-web/` = desktop web |
| Hosting | Fly.io (single 256 MB VM, persistent volume) | `fly.toml` |
| Frontend | Vanilla JS, no bundler, no framework, no TypeScript | React via CDN only |

**ADR:** `docs/decisions/0001-stack-express-sqlite-vanilla-react.md`

---

## Backend rules

1. **No TypeScript.** This is plain JavaScript. No `.ts` files, no `tsc`, no `tsconfig.json`.
2. **No new npm packages without a stated reason.** Every new dependency adds attack surface and
   maintenance burden. Prefer using Node built-ins or existing packages already in `package.json`.
3. **All routes go in `server.js`** unless a module extraction ADR is filed first. Do not
   silently create new files for routes or middleware.
4. **Every new API endpoint must:**
   - Require a valid JWT (use the existing `authenticateToken` middleware)
   - Apply rate limiting (use the existing `limiter` or a scoped limiter for that endpoint)
   - Validate and sanitise all inputs (never trust `req.body` directly)
   - Never return raw DB rows to the client — project only the fields the client needs
5. **SQLite single-writer constraint:** Do not introduce async patterns that could produce
   concurrent writes. All DB writes are synchronous via `better-sqlite3`. Do not add a second
   writer process or background job that writes in parallel with the request cycle.
6. **Scheduler pattern:** Weekly tips and in-process schedulers use `setInterval`. Any new
   scheduled job must be documented in `AGENTS.md` under "In-process schedulers."
7. **No raw SQL string interpolation.** Always use `better-sqlite3` prepared statements with
   parameter binding. SQL injection is a hard failure.
8. **Environment secrets:** Never hardcode keys. Always read from `process.env.*`. Never log
   `process.env` or any object that contains secrets.

---

## Frontend rules

### Both frontends (`public/` and `public-web/`)

1. **Vanilla JS only.** No build step, no bundler, no npm modules in frontend files. CDN-loaded
   React and Firebase SDK are the only allowed external scripts.
2. **No TypeScript.** No `.ts` files in `public/` or `public-web/`.
3. **No Tailwind.** CSS is custom, written inline in the HTML files or in `<style>` blocks.
   Do not add a Tailwind CDN link or utility-class pattern.
4. **Per-file size budget:**
   - `public/app.js` — soft cap 400 kB unminified. Flag if approaching.
   - `public-web/app.js` — soft cap 400 kB unminified. Flag if approaching.
5. **Mobile-first design:** All UI changes must be tested (or at minimum described) at 360 px
   width first. Desktop layout is a progressive enhancement.
6. **Tap target minimum:** 44×44 px for all interactive elements (Apple HIG minimum).
7. **No implicit globals.** All variables must be declared with `const`, `let`, or `var`
   within a function or IIFE scope.
8. **JSDoc on every exported/global helper function.** Format: `/** @param … @returns … */`.

### `public/` (PWA / mobile surface)

- Service worker (`sw.js`) caches static assets. When adding new static files, update the
  cache manifest in `sw.js`.
- PWA manifest (`manifest.json`) must stay consistent with app name, icons, and `start_url`.
- Capacitor plugins: any new Capacitor plugin must be declared in `capacitor.config.json` and
  reviewed for iOS/Android permission requirements before merge.

### `public-web/` (web / desktop surface)

- Desktop layout optimised for ≥768 px. Feature parity with `public/` at MVP.

---

## Security rules (non-negotiable)

1. **Never read `.env`** — contains live secrets. Never display, log, or return its contents.
2. **Never read `data/users.db`** raw — contains user PII.
3. **Never commit secrets** in any form — keys, tokens, passwords, Firebase service accounts.
4. **Owner-secret backdoor** (`/?k=<OWNER_SECRET>`) must be **removed before any public launch**.
   Do not extend, replicate, or rely on this pattern in new code.
5. **GDPR / CCPA / COPPA compliance:**
   - Prompt text submitted by users is personal data under GDPR. Do not log it permanently.
   - Hard 13+ age gate (COPPA, June 2025 rule, $51,744/child penalty).
   - Deletion-on-request must cascade to all tables for a given `user_id`.
   - No cross-user data mixing ever — every query filters by the authenticated `user_id`.
6. **Apple iOS Guideline 5.1.2(i):** Must name the specific LLM provider ("OpenAI GPT-4o")
   in onboarding and obtain explicit user consent before transmitting prompt text.
   Generic "we use AI" language triggers App Store rejection.
7. **OWASP top 10:** When writing or reviewing code, check for SQL injection, XSS, CSRF, and
   insecure direct object references as a minimum. Flag any finding immediately.
8. **JWT secrets:** `JWT_SECRET` must be ≥32 characters of entropy. Never use a default or
   fallback value.

---

## Mobile / Capacitor rules

1. The Capacitor shell (`ios/`, `android/`) is a thin native wrapper around the `public/` PWA.
   Do not add native-only business logic — keep it in the shared Express backend.
2. Any new iOS/Android permission (camera, push notifications, contacts, etc.) requires an
   explicit ADR before implementation.
3. App Store / Play Store metadata changes (name, description, screenshots) require supervisor
   approval before submission.

---

## Database rules

1. **Schema changes must be additive at MVP.** No DROP COLUMN, no RENAME COLUMN without a
   migration plan. Add new columns with defaults so existing rows stay valid.
2. **No ORM.** Use `better-sqlite3` prepared statements directly.
3. **Index new query columns.** If a new `WHERE` or `ORDER BY` column is added, check whether
   an index is needed and add one if the table will exceed ~10K rows.
4. **User data isolation:** Every query that touches user data must include a `WHERE user_id = ?`
   clause bound to the authenticated user's ID. No exceptions.

---

## OpenAI / LLM rules

1. **Model selection:** Use the model specified in `OPENAI_MODEL` env var (defaults to
   `gpt-4o-mini` or the existing project default). Do not hardcode a model name in new code.
2. **Prompt text is private:** Never log the raw user prompt to stdout, a file, or any external
   service. Never pass it to a third party other than the configured LLM provider.
3. **Cost control:** All LLM calls must have explicit `max_tokens` limits. Do not make
   unbounded completion calls.
4. **EU AI Act minimal-risk documentation:** If a new AI feature is added, record which model
   is used and how outputs are generated in the relevant ADR.

---

## What NOT to build (ever)

- A desktop-only or Chrome-extension-only experience (destroys Moat 1)
- A system that requires users to supply their own API key (known adoption killer; see research)
- Any feature that trains on, aggregates, or sells user prompt data
- A content generator / ghostwriting tool (we improve prompts, not replace the author)
- Lifetime deals, AppSumo campaigns, or paywalls with hostile cancellation flows
- Cross-user data exposure of any kind
- Anything that facilitates deception, fraud, impersonation, or manipulation
- Features targeting users under 13 without full COPPA controls in place
- A production backdoor (see: owner-secret removal requirement)

---

## Critic mode — PR / code review checklist

When reviewing code or a PR, work through this checklist in order:

1. **Moat check:** Does this change protect or advance Moat 1 (mobile-first) and Moat 2
   (personalisation)? Does it accidentally compromise either?
2. **NEVER_DO check:** Does this change do anything in the NEVER_DO list above?
3. **Security check:** SQL injection? XSS? CSRF? Insecure direct object reference?
   Secrets in code? Unguarded endpoint?
4. **Privacy check:** Does any new code log, store, or transmit user prompt text outside the
   configured LLM call? Does it mix data across users?
5. **Competitor differentiation check:** Does this change make us more like COMPETITOR_A
   (PromptPerfect — stateless, no free tier) or COMPETITOR_B (AIPRM — desktop-only, complex)?
   If yes, flag it.
6. **Mobile-first check:** Was the UI change tested or described at 360 px?
7. **Scope check:** Is this change strictly necessary for the stated task? No gold-plating,
   no premature abstractions, no unrequested features.
8. **Compliance check:** Does the change touch auth, data storage, or prompt handling?
   If yes, verify GDPR/CCPA/COPPA/iOS 5.1.2(i) compliance is maintained.

---

## Research reference

| File | What it contains |
|------|-----------------|
| `docs/PRODUCT_BRIEF.md` | Canonical product definition, moats, constraints, milestones |
| `docs/research/FINAL_REPORT.md` | Research executive summary + all findings |
| `docs/research/01_competitor_discovery.md` | 12 competitors profiled |
| `docs/research/02_competitor_feature_matrix.md` | Feature gap matrix |
| `docs/research/06_uniqueness_analysis.md` | U1–U6 uniqueness claims verified |
| `docs/research/07_product_strategy.md` | ICP, pricing, positioning, acquisition strategy |
| `docs/decisions/` | Architecture Decision Records |

---

## Locked decisions (do not re-litigate without filing an ADR)

| Decision | Locked choice | ADR |
|----------|--------------|-----|
| Language | Vanilla JavaScript (no TypeScript, no build step) | 0001 |
| Backend framework | Express 4 (monolithic `server.js`) | 0001 |
| Database | SQLite via better-sqlite3 (single-writer) | 0001 |
| Auth | Firebase social + JWT + bcryptjs email/pw | 0001 |
| Mobile | Capacitor 8 + PWA (`public/`) | 0001 |
| Hosting | Fly.io single VM + persistent volume | 0001 |
| AI provider | OpenAI (no user-supplied API keys) | 0001 |
