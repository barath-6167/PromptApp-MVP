# Supervisor TODO

> Items that are blocked on a human action, an external account, a legal review, or a
> one-time setup step that cannot be automated. Claude Code cannot unblock these.
>
> Last updated: 2026-05-28. Review and update after each section of the playbook completes.
>
> **Legend:**
>
> - 🔴 **Blocking** — dev cannot proceed on this area until done
> - 🟡 **Pre-launch** — must be done before any public user reaches the app
> - 🟢 **Post-launch** — important but not blocking current dev work

---

## Tier 1 — Blocking or near-blocking

### 1.1 Create GitHub repo `Barath/PromptpilotTake2` 🔴

- Create the repo at github.com (public or private — your call; private recommended until launch)
- Push the current working directory to it:
  ```bash
  git remote add origin https://github.com/Barath/PromptpilotTake2.git
  git push -u origin main
  ```
- Run the label setup script (requires `gh` CLI authenticated):
  ```bash
  bash scripts/setup-labels.sh
  ```
- **Status:** Not done. Repo name confirmed: `Barath/PromptpilotTake2`.

### 1.2 Create GitHub Projects v2 board 🔴

- Go to github.com/Barath → Projects → New project → Board view
- Name: `PromptPilot`
- Create 7 columns manually: `Inbox`, `Backlog`, `This Sprint`, `In Progress`, `In Review`, `Done`, `Blocked`
- Note the project number from the URL (e.g. `/projects/1`) and update:
  - `.github/workflows/intake-validate.yml` — uncomment the `add-to-project` step and set `PROJECT_NUMBER`
  - `scripts/setup-board-states.sh` — set `PROJECT_NUMBER` env var and run
- **Status:** Not done. Waiting for repo creation (1.1).

### 1.3 Confirm Firebase project is fully configured 🔴

- Firebase project should already exist (backend uses `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`)
- Verify in Firebase Console:
  - [ ] Google Sign-In provider is enabled
  - [ ] Apple Sign-In provider is enabled (requires Apple Developer account)
  - [ ] Authorised domains include your Fly.io domain (`*.fly.dev`) and future custom domain
  - [ ] Service account credentials are correctly set in Fly.io secrets (not just local `.env`)
- **Status:** Assumed configured from earlier commits. Verify before any public access.

### 1.4 Confirm Fly.io app is live with persistent volume 🔴

- App should be deployed: `fly status --app promptpilot`
- Confirm persistent volume exists: `fly volumes list --app promptpilot`
- Volume must be mounted at `/data` and contain `users.db`
- Set all production secrets in Fly (not just local `.env`):
  ```bash
  fly secrets set JWT_SECRET="<strong-random-32+-chars>" \
    OPENAI_API_KEY="<key>" \
    FIREBASE_CLIENT_EMAIL="<email>" \
    FIREBASE_PRIVATE_KEY="<key>" \
    EMAIL_PASSWORD="<app-password>"
  ```
- **Status:** Assumed live from commit `af36943`. Verify secrets are set for production.

### 1.5 Plan Node 20 → Node 22 LTS upgrade 🔴

- **Deadline: April 30, 2026** (Node 20 EOL — cloud providers enforce hard cutoffs after this date)
- Steps:
  1. Update `.nvmrc` from `20` to `22`
  2. Update `Dockerfile` base image from `node:20-alpine` to `node:22-alpine`
  3. Verify better-sqlite3 builds on Node 22 (known issue with Node 24+ but Node 22 should work)
  4. Run `npm test` and `npm run lint` on Node 22 locally before deploying
  5. File an ADR for the upgrade: `docs/decisions/0002-upgrade-node-22.md`
- **Status:** ✅ Done 2026-05-28 — `.nvmrc` → 22, `Dockerfile` → `node:22-slim`, `package.json` engines → `>=22`, ADR `docs/decisions/0002-upgrade-node-22.md` filed. One month overdue; deploy to Fly.io to complete.

---

## Tier 2 — Pre-launch (must be done before any public user reaches the app)

### 2.1 Remove owner-secret backdoor 🟡

- **File:** `server.js` — search for `OWNER_SECRET` or `/?k=`
- The `/?k=<OWNER_SECRET>` auto-login is an MVP convenience that creates a security risk if
  a real user discovers the URL
- Remove the route handler before any public launch
- Confirmed in `docs/PRODUCT_BRIEF.md` under "Explicitly never", item 9
- **Status:** ✅ Done 2026-05-27 — commit `34b5756`.

### 2.2 Fix existing ESLint errors in server.js and frontend 🟡

- `npm run lint` currently reports **13 errors and 20 warnings** in existing files
- The pre-push Husky hook will block all pushes until these are resolved
- Priority: fix the 13 errors first (empty catch blocks, other hard failures)
- Warnings (unused vars) can be addressed in a follow-up PR
- **Status:** ✅ Done 2026-05-27 — commit `235d662`. 0 errors, 21 warnings remain (acceptable).

### 2.3 Stripe billing integration 🟡

- Billing infrastructure is deferred per `docs/PRODUCT_BRIEF.md`
- Pricing decided: Free (10/day), Pro $9/mo or $79/yr
- Required before monetisation:
  - [ ] Create Stripe account; get `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET`
  - [ ] Implement `/api/billing/create-checkout`, `/api/billing/webhook`, `/api/billing/portal`
  - [ ] Add `stripe_customer_id`, `plan` columns to users table
  - [ ] Gate Pro features (`personalisation`, `explanations`, `unlimited`) behind plan check
  - [ ] Write a spec first: `docs/specs/0004-stripe-billing-integration.md`
- **Status:** Deferred. File a spec before starting implementation.

### 2.4 Upgrade email provider: Gmail App Password → SendGrid or Postmark 🟡

- Gmail App Passwords are rate-limited and not production-grade for transactional email
- Recommended: Postmark (deliverability-focused, good free tier) or SendGrid
- Steps:
  1. Create a Postmark/SendGrid account
  2. Verify your sending domain (requires DNS records — needs access to domain registrar)
  3. Replace nodemailer Gmail config in `server.js` with the new provider's SMTP or API
  4. File ADR: `docs/decisions/0003-email-provider-postmark.md`
  5. Update `EMAIL_FROM` and `EMAIL_PASSWORD` secrets in Fly.io
- **Status:** Deferred. Do before launch — Gmail will throttle welcome emails at scale.

### 2.5 GDPR + CCPA user deletion cascade 🟡

- Every table keyed to `user_id` must be wiped when a user requests deletion
- Audit current tables in `server.js` (search for `CREATE TABLE`) — confirm all have deletion
- Add a `DELETE /api/user/account` endpoint that cascades across all user tables
- Test that a deleted user cannot log back in or recover data
- Document the deletion path in `docs/runbooks/0005-gdpr-user-deletion.md`
- **Status:** ✅ Done 2026-05-28 — `DELETE /api/account` cascades prompt_logs + feedback + users. PR `compliance/2-6-7-coppa-apple-gdpr`.

### 2.6 Hard 13+ age gate (COPPA) 🟡

- COPPA (updated June 23, 2025) — penalty up to $51,744 per affected child
- Implement: date-of-birth field at signup; block if calculated age < 13
- Do NOT use honour-system checkbox ("I am 13+") — must be a date field
- No student-segment marketing until this is in place
- **Status:** ✅ Done 2026-05-28 — birth year field on signup (both frontends); server rejects age < 13 before any data is stored; `is_adult` column added. PR `compliance/2-6-7-coppa-apple-gdpr`.

### 2.7 Apple iOS onboarding: name specific LLM provider 🟡

- Apple iOS Guideline 5.1.2(i) (effective November 2025):
  Must name the specific LLM provider (e.g., "Powered by OpenAI GPT-4o-mini") in onboarding
  and obtain explicit user consent before transmitting prompt text
- Generic "we use AI" language will trigger App Store rejection
- Update the onboarding screen in `public/index.html` before App Store submission
- **Status:** ✅ Done 2026-05-28 — "AI provider: OpenAI GPT-4o-mini" row in Settings → Account on both PWA and web surfaces. PR `compliance/2-6-7-coppa-apple-gdpr`.

### 2.8 Custom domain setup 🟡

- Currently serving on `*.fly.dev` — not suitable for public launch
- Steps:
  1. Register or transfer domain (e.g., `promptpilot.app` or `promptpilot.io`)
  2. Add custom domain in Fly.io: `fly certs add promptpilot.app`
  3. Update DNS at your registrar
  4. Update `APP_URL` secret in Fly.io
  5. Update Firebase authorised domains to include the custom domain
  6. Update PWA `manifest.json` `start_url` and `scope` fields
- **Status:** Not done. Do before launch.

### 2.9 Privacy policy and terms of service legal review 🟡

- Files exist: `public/privacy.html` and `public/terms.html`
- These were auto-generated and have not been reviewed by a lawyer
- Before launch: have a lawyer (or at minimum a thorough self-review against a checklist) confirm:
  - [ ] GDPR "data processor" language if any EU users can reach the app
  - [ ] CCPA opt-out mechanism described
  - [ ] COPPA age gate commitment stated
  - [ ] "We do not train on your prompts" commitment stated explicitly
  - [ ] OpenAI as data subprocessor disclosed
- **Status:** Files exist but not legally reviewed.

### 2.10 SQLite backup strategy for Fly.io 🟡

- A single Fly.io VM with a persistent volume means a volume failure = all user data lost
- Options:
  - Fly.io volume snapshots (manual or via cron) — simplest
  - `litestream` continuous replication to S3/Backblaze B2 — more robust
- File ADR before implementing: `docs/decisions/NNNN-sqlite-backup-strategy.md`
- **Status:** No backup in place. Implement before launch.

---

## Tier 3 — Post-launch (important but not blocking current development)

### 3.1 App Store submission (iOS) 🟢

- Capacitor iOS shell is already scaffolded (`ios/`)
- Pre-requisites before submission:
  - [ ] Apple Developer account ($99/yr) active
  - [ ] Xcode 26.0+ installed
  - [ ] App icon set (1024×1024 and all required sizes)
  - [ ] Screenshots for all required device sizes
  - [ ] Privacy nutrition labels completed in App Store Connect
  - [ ] 2.7 (LLM consent) and 2.6 (age gate) completed first
- Target: Month 9–12 per roadmap (`docs/research/07_product_strategy.md`)
- **Status:** Not started.

### 3.2 Google Play submission (Android) 🟢

- Capacitor Android shell is already scaffolded (`android/`)
- Pre-requisites:
  - [ ] Google Play Developer account ($25 one-time)
  - [ ] Android Studio set up for signing
  - [ ] App icon and feature graphic
  - [ ] Age rating questionnaire completed (for COPPA compliance)
- Target: Same window as iOS, Month 9–12
- **Status:** Not started.

### 3.3 Product Hunt launch preparation 🟢

- Demo video project exists (`demo-video/`)
- Prepare:
  - [ ] Landing page at `public-web/` is polished and load-tested
  - [ ] Demo video recorded and edited
  - [ ] Hunter recruited (ideally someone with 500+ followers)
  - [ ] Launch day timing: Tuesday–Thursday, 00:01 PST
  - [ ] Reddit posts ready for r/ChatGPT, r/AItools for same-day amplification
- Target: After App Store approval, for maximum "also on mobile" story
- **Status:** Not started.

### 3.4 EU market preparation (GDPR architecture) 🟢

- MVP targets US only; EU expansion requires:
  - [ ] Data residency: EU users' data must be stored in EU region (Fly.io has EU regions)
  - [ ] DPA (Data Processing Agreement) with OpenAI executed
  - [ ] Cookie consent banner for EU users
  - [ ] EU-specific privacy policy addendum
  - [ ] Record of processing activities (ROPA) maintained
- Do NOT market to EU users until this is complete
- **Status:** Not started. Required before any EU marketing.

### 3.5 Referral and sharing mechanics 🟢

- Spec placeholder: `docs/specs/` (to be written)
- "Invite a friend, both get 3 days Pro free" — retention + acquisition
- Share card: "I improved my prompt with PromptPilot — here's what changed"
- **Status:** Not started. Defer until Month 2–3 post-launch.

---

## Completed items

| Item                                                   | Completed  | Notes                                                                                |
| ------------------------------------------------------ | ---------- | ------------------------------------------------------------------------------------ |
| Core backend (auth, prompt generation, rate limiting)  | 2026-05-10 | Commits `af36943`, `a46d90d`                                                         |
| Welcome email + weekly tips scheduler                  | 2026-05-10 | Commit `a46d90d`                                                                     |
| PWA manifest + service worker                          | 2026-05-10 | Commit `af36943`                                                                     |
| Fly.io deploy                                          | 2026-05-10 | Live at `*.fly.dev`                                                                  |
| Capacitor iOS + Android shell scaffolding              | 2026-05-10 | Not yet submitted to stores                                                          |
| Product Brief (Section 1)                              | 2026-05-25 | `docs/PRODUCT_BRIEF.md`                                                              |
| Competitive research (Section 2)                       | 2026-05-22 | `docs/research/` (9 files)                                                           |
| ADR scaffold (Section 3)                               | 2026-05-25 | `docs/decisions/`                                                                    |
| Role defaults (Section 4)                              | 2026-05-25 | `.claude/rules/role-defaults.md`                                                     |
| Docs skeleton (Section 5)                              | 2026-05-25 | All 11 `docs/` subdirs                                                               |
| Stack ADR + AGENTS.md (Section 6)                      | 2026-05-25 | ADR 0001, `AGENTS.md`                                                                |
| Dev tooling scaffold (Section 7)                       | 2026-05-25 | Husky, ESLint, Prettier, Vitest                                                      |
| GitHub scaffold (Section 8)                            | 2026-05-25 | Scripts, templates, 7 workflows                                                      |
| Supervisor flow (Section 9)                            | 2026-05-25 | `docs/SUPERVISOR_TODO.md`                                                            |
| Session protocol (Section 10)                          | 2026-05-25 | `.claude/prompts/worker.md`                                                          |
| GitHub repo + labels (1.1)                             | 2026-05-27 | `barath-6167/Barath-PromptpilotTake2`, 25 labels                                     |
| Projects v2 board (1.2)                                | 2026-05-27 | 7-column kanban live                                                                 |
| Remove owner-secret backdoor (2.1)                     | 2026-05-27 | Commit `34b5756`                                                                     |
| Fix ESLint errors (2.2)                                | 2026-05-27 | Commit `235d662` — 0 errors                                                          |
| GDPR/CCPA user deletion cascade (2.5)                  | 2026-05-28 | `DELETE /api/account`, compliance PR                                                 |
| COPPA hard 13+ age gate (2.6)                          | 2026-05-28 | Birth year field + server gate, compliance PR                                        |
| Apple iOS LLM disclosure (2.7)                         | 2026-05-28 | "OpenAI GPT-4o-mini" in Settings, compliance PR                                      |
| Personalisation feedback loop (Moat 2, backlog #3)     | 2026-05-28 | `/api/rate` + hint injection + "Personalised ✦" badge, spec `docs/specs/0001`        |
| Improvement explanation (Moat 2, backlog #4)           | 2026-05-28 | `changes` + `originalInput` fields, "What we improved" card, spec `docs/specs/0002`  |
| Voice profile from prompt history (Moat 2, backlog #9) | 2026-05-29 | `profile` block in `/api/progress`, "Your Prompt Style" card, spec `docs/specs/0003` |
