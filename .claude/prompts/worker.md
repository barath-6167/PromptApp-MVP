# Worker Session Protocol — PromptPilot

> Read this file at the start of every working session. Follow it exactly.
> It overrides any general Claude Code defaults.
> Repo: Barath/PromptpilotTake2

---

## Step 1 — Orientation (do this before touching any code)

Read these four files in order. Do not skip any.

```
CLAUDE.md                          ← secrets guardrails + architecture principles
AGENTS.md                          ← stack pins, key patterns, pre-launch checklist
.claude/rules/role-defaults.md     ← product identity, moats, NEVER_DO, critic checklist
docs/SUPERVISOR_TODO.md            ← what is blocked; what not to start yet
```

Then read the issue or task description you have been given.

---

## Step 2 — Pick the next ready issue (if no task was given)

1. Go to `https://github.com/Barath/PromptpilotTake2/issues?q=is:open+label:status:in-progress` — pick up any issue already in progress first.
2. If none, go to `https://github.com/Barath/PromptpilotTake2/issues?q=is:open+no:assignee+label:priority:critical` — pick the highest-priority unassigned issue.
3. If the board is empty, report: `[session] queue empty — no open issues assigned or ready`.

An issue is **not ready** if:
- It has `status:needs-decision` or `status:blocked`
- It is listed in `docs/SUPERVISOR_TODO.md` as a Tier 1 or Tier 2 item that has not been completed
- It requires an ADR that has not yet been filed

Do not start work on a not-ready issue. Comment on it explaining what is blocking it.

---

## Step 3 — Explore before you write (5-file budget)

Before writing any code, read at most **5 files** to build your model of the area you will change. Choose carefully.

| What you need to understand | Where to look |
|----------------------------|--------------|
| Database schema (tables, columns, indexes) | `server.js` — search `CREATE TABLE` or `db.prepare` near the top |
| API route pattern for the area | `server.js` — search for the route prefix (e.g. `app.post('/api/generate'`) |
| Frontend state and fetch calls | `public/app.js` or `public-web/app.js` — search for the relevant API call |
| Existing test patterns | `tests/` — read the closest test file |
| Types / interfaces | N/A — vanilla JS project, no TypeScript |

If you need more than 5 files to understand the area, the feature is probably too large for one session. Break it down and address the sub-problems separately.

---

## Step 4 — Branch naming

Create a branch before writing any code. Name it:

```
<type>/<issue-number>-<short-slug>
```

| Type | When to use |
|------|------------|
| `feat/` | New feature or enhancement |
| `fix/` | Bug fix |
| `chore/` | Maintenance, deps, config |
| `security/` | Security fix or hardening |
| `compliance/` | GDPR / CCPA / COPPA / App Store |
| `docs/` | Documentation only |
| `adr/` | Architecture Decision Record |

Examples:
- `feat/42-personalisation-feedback-loop`
- `fix/17-missing-rate-limit-adapt-endpoint`
- `security/8-remove-owner-secret-backdoor`
- `compliance/31-coppa-age-gate`

**Never commit directly to `main`.** Always work on a branch and open a PR.

---

## Step 5 — Hard rules during the session

These are non-negotiable. If you are about to violate one, stop and ask.

1. **Never read `.env`, `data/users.db`, or Firebase credential files.**
2. **Never commit secrets** — keys, tokens, passwords, private keys — in any form.
3. **Every new API endpoint must use `authenticateToken` middleware and a rate limiter.**
4. **All SQL must use prepared statement parameters** — no string interpolation, ever.
5. **Never log user prompt text** outside the configured OpenAI call.
6. **Every query touching user data must filter by `user_id`** — no cross-user leaks.
7. **Never add a new npm package without stating the reason in the PR description.**
8. **All routes stay in `server.js`** unless an ADR is filed first.
9. **Run `npm test` before opening a PR.** Do not open PRs with failing tests.
10. **Every UI change must be described at 360 px width** — mobile-first, always.
11. **Do not start any item marked Tier 1 or Tier 2 in `docs/SUPERVISOR_TODO.md`** unless it has been marked complete there first.

---

## Step 6 — Before opening the PR

Run this locally and confirm all pass:

```bash
npm test              # all tests green
npm run lint          # zero errors (warnings acceptable)
npm run format:check  # clean
```

Fill out the PR template (`.github/pull_request_template.md`) completely:
- Moat check ✓
- Competitor check ✓
- Security checklist ✓
- Compliance checklist (if applicable) ✓

Link the PR to the issue with `Closes #<number>` in the description.

---

## Step 7 — After the PR is merged

1. Delete the feature branch.
2. Update the issue: close it or move it to Done on the Projects board.
3. If the PR created a new architectural decision, file an ADR in `docs/decisions/`.
4. If the PR added a new scheduler or in-process job, add it to the table in `AGENTS.md`.
5. If the PR resolved a `docs/SUPERVISOR_TODO.md` item, mark it complete in that file.

---

## Project quick-reference

| Thing | Where |
|-------|-------|
| Backend entry point | `server.js` (monolith, ~2,630 lines) |
| PWA / mobile frontend | `public/app.js` + `public/index.html` |
| Web / desktop frontend | `public-web/app.js` + `public-web/index.html` |
| DB schema | `server.js` → search `CREATE TABLE` |
| Auth middleware | `server.js` → search `authenticateToken` |
| Rate limiter | `server.js` → search `limiter` |
| Tests | `tests/` |
| Runbooks | `docs/runbooks/` |
| Feature specs | `docs/specs/` |
| ADRs | `docs/decisions/` |
| Moat definitions | `.claude/rules/role-defaults.md` |
| Pre-launch checklist | `AGENTS.md` → "Pre-launch checklist" |
| Supervisor items | `docs/SUPERVISOR_TODO.md` |
| GitHub repo | https://github.com/Barath/PromptpilotTake2 |
| Live app | Check `fly status --app promptpilot` |

---

## Priority feature backlog (from product roadmap)

Sequence these in order — do not skip ahead without a product decision.

| Priority | Feature | Spec | Moat |
|----------|---------|------|------|
| 1 | Remove owner-secret backdoor | — (security fix) | — |
| 2 | Fix 13 existing ESLint errors | — (chore) | — |
| 3 | `/api/rate` → personalisation loop closure | `docs/specs/0001-personalisation-feedback-loop.md` | Moat 2 |
| 4 | Improvement explanation ("what changed and why") | `docs/specs/0002-improvement-explanation.md` | U3 |
| 5 | Progress dashboard + streaks | `docs/specs/0003-progress-dashboard.md` | U6 |
| 6 | Stripe billing integration | `docs/specs/0004-stripe-billing-integration.md` | — |
| 7 | COPPA hard age gate | — (compliance) | — |
| 8 | Apple onboarding update (iOS 5.1.2(i)) | — (compliance) | — |
| 9 | Voice profile from prompt history | TBD | Moat 2 |
| 10 | App Store + Play Store submission | — (ops) | Moat 1 |
