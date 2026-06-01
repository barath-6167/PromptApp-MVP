# 0001 — Stack: Express 4 + SQLite (better-sqlite3) + Vanilla JS + Capacitor 8

- **Status:** Accepted
- **Date:** 2026-05-25
- **Deciders:** Founder (solo)
- **Tags:** `infra` `backend` `frontend` `mobile`

---

## Context

PromptPilot is a prompt-improvement web + mobile app built by a solo founder with no TypeScript
or bundler preference. The first three commits shipped a working product: Express monolith,
SQLite persistence, vanilla JS frontends, Capacitor iOS/Android shells, and Fly.io hosting.
This ADR records why those choices were made and what the known trade-offs are — serving as the
canonical reference for future architectural decisions.

**Constraints at the time of the decision:**

- Solo founder; speed-to-MVP is paramount
- No-build-step requirement: the frontend must be editable without a build pipeline
- Mobile presence (iOS + Android) is a primary moat — must be achievable without a native dev team
- No user-supplied API keys: the service must work out-of-the-box for non-technical users
- Fly.io is already provisioned with a persistent volume for SQLite
- Budget: minimal — serverless cost unpredictability is a concern at early stage

---

## Decision

We will use — and continue to use until a new ADR supersedes this one:

- **Runtime:** Node.js 20 LTS (upgrade to Node 22 by Q2 2026 — see AGENTS.md)
- **Backend:** Express 4.18.x — single monolithic `server.js`
- **Database:** SQLite via better-sqlite3 — file at `/data/users.db` on Fly.io persistent volume
- **Auth:** Firebase Admin 13 (Google + Apple social login) + JWT (jsonwebtoken) + bcryptjs (email/pw fallback)
- **AI:** OpenAI SDK 6.37.x — no user-supplied API keys; keys in server env only
- **Email:** nodemailer + Gmail App Password (upgrade path to SendGrid/Postmark in a future ADR)
- **Frontend:** Vanilla JavaScript, no bundler, no TypeScript, React 18 + Firebase via CDN
- **Mobile:** Capacitor 8 + PWA — `public/` is the shared PWA; Capacitor wraps it for App Store / Play Store
- **Hosting:** Fly.io, single 256 MB VM, one persistent volume

---

## Options considered

| Option                               | Pros                                                                        | Cons                                                                                             | Why rejected                                                          |
| ------------------------------------ | --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------- |
| **Express 4 + SQLite (chosen)**      | No build step; fast iteration; well-understood; Fly.io volume maps directly | Monolith grows large; single-writer; limited horizontal scale                                    | N/A — chosen                                                          |
| Next.js 14 + Postgres (Supabase)     | Full SSR; TypeScript; managed DB; Vercel deploy                             | Build pipeline required; TS learning curve; Supabase costs at scale; kills "no-build" constraint | Violates no-build requirement; TS overhead for solo MVP               |
| Fastify + Turso (distributed SQLite) | Faster than Express; distributed reads                                      | Less mature ecosystem; Turso cost; unfamiliar to founder                                         | Complexity not warranted at MVP scale                                 |
| Express + Postgres (Fly Postgres)    | Better horizontal scale; richer SQL                                         | Postgres VM = more cost; more moving parts; backup complexity                                    | SQLite is sufficient for 5K–15K MAU (Month 6 target); simpler ops     |
| React Native (fully native)          | Native performance; full platform APIs                                      | Requires two codebases; iOS/Android expertise; no PWA fallback                                   | Capacitor achieves mobile distribution without splitting the codebase |
| Electron (desktop)                   | Cross-platform desktop                                                      | Desktop-only destroys Moat 1 (mobile-first)                                                      | Directly contradicts primary moat                                     |

---

## Consequences

**Positive:**

- Zero build step: frontend changes are immediately testable by refreshing a browser
- Single codebase serves web PWA, Capacitor iOS shell, and Capacitor Android shell — mobile moat achieved with minimal added complexity
- SQLite on a Fly.io volume is zero-ops: no connection pooling, no managed DB cost, no separate infrastructure process
- Express is well-understood by the Node ecosystem; easy to hire or onboard help later
- No user API keys required: the entire OpenAI integration is server-side, removing the biggest consumer adoption blocker identified in research (see `docs/research/05_problem_solution_fit.md`, GAP-B)

**Negative / trade-offs:**

- `server.js` is a 2,630-line monolith — grows harder to navigate over time; will need module extraction ADR before it reaches ~5,000 lines
- SQLite is single-writer: concurrent write contention is possible under high load; acceptable at MVP scale (< 50K MAU) but will need migration to Postgres or Turso at scale
- Single 256 MB Fly.io VM: in-process schedulers (weekly tips, progress tracker) and the HTTP server compete for memory; restart = brief downtime
- Vanilla JS + CDN React: no tree-shaking, no type safety, no import analysis; per-file kB budget enforced manually (see `.claude/rules/role-defaults.md`)
- Gmail App Password for email: not production-grade; rate-limited; tracked as Tier 2 upgrade in `docs/SUPERVISOR_TODO.md`

**Risks:**

- **Node 20 EOL April 30, 2026 (HIGH):** Cloud providers enforce hard cutoffs. Must upgrade to Node 22 LTS by Q2 2026. See AGENTS.md for migration notes.
- **better-sqlite3 + Node 24:** Known build failures (deprecated V8 API). Do not upgrade Node past 22 without verifying better-sqlite3 compatibility first.
- **Express 5 migration:** Express 5 stable since October 2024. Breaking changes include: async error forwarding, `req.body` default, static dotfile default, route param wildcards. Plan migration after Node 22 upgrade (target Q3 2026).
- **Single VM data loss:** If the Fly.io volume is deleted, all user data is lost. Backup strategy is a Tier 2 supervisor item.

---

## Compliance notes

- **GDPR:** Deletion-on-request must cascade across all SQLite tables keyed to `user_id`. Build and test deletion paths before any EU marketing.
- **CCPA:** California users get opt-out and deletion from day one. Same deletion path as GDPR.
- **COPPA (June 2025):** Hard 13+ age gate required before any student-segment marketing. $51,744/child penalty.
- **Apple iOS 5.1.2(i) (November 2025):** Onboarding must name "OpenAI GPT-4o" (or whichever model is active) and obtain explicit consent before transmitting prompt text. Generic "we use AI" language triggers App Store rejection.
- **EU AI Act:** PromptPilot likely qualifies as "minimal risk." Maintain documentation of which OpenAI model is in use and how prompt improvement outputs are generated. This ADR and `AGENTS.md` serve as that documentation.
- **Owner-secret backdoor** (`/?k=<OWNER_SECRET>`): MVP convenience only. Must be removed from `server.js` before any public launch or external user can reach the production endpoint. Tracked in `docs/PRODUCT_BRIEF.md` under "Explicitly never" item 9.

---

## Related decisions

- Supersedes: —
- Superseded by: —
- Related:
  - `docs/research/07_product_strategy.md` — Moat 1 (mobile-first) validates Capacitor choice; no-API-key requirement validates server-side OpenAI
  - `docs/research/05_problem_solution_fit.md` GAP-B — confirms mobile is the primary distribution gap in the category
  - `AGENTS.md` — vendor pin details, known issues, pre-launch checklist
  - `docs/SUPERVISOR_TODO.md` — Tier 2 items: email upgrade, backup strategy, Stripe billing
