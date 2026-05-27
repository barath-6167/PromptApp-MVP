# BUILD_PLAYBOOK_SOLO — Universal Product Build Playbook

## Solo System: Single Terminal Session, No Parallel Workers, No Routines

> **How to use this file:** Drop it into any project directory (empty, half-built, or established)
> and paste the following into a Claude Code terminal session:
>
> ```
> Read BUILD_PLAYBOOK_SOLO.md and bootstrap this project against it.
> ```
>
> Claude Code will assess the current state, ask plain-English questions where it needs
> decisions, and set up everything in this playbook. You never need to read this file
> yourself — it is instructions to Claude, not to you.
>
> **Difference from BUILD_PLAYBOOK_FULL.md:** No parallel workers. No Claude routines.
> No cron-dispatch automation. Same standards, same GitHub setup, same OCD checks —
> just driven by one human at a keyboard in one Claude Code session at a time.

---

## Before You Start — Instructions to Claude Code

Read this file fully before touching anything. Then:

1. **Assess entry mode** — run `ls -la` and `git log --oneline -5 2>/dev/null || echo "no git"`:
   - **Greenfield**: empty directory → run every section in order (1 → 10)
   - **Idea-only**: notes exist, no code → start at section 2 (Mission)
   - **Half-built**: code exists, no standards → start at section 4 (Roles), then 5, 6, 7-pre, 8
   - **Established**: code + some standards → audit against each section, fill gaps only

2. **Ask before creating** — for any section requiring a decision (mission fields, stack choice, org name, competitor names, moat labels), use `AskUserQuestion` or ask in plain English. Never silently assume.

3. **Placeholder convention** — resolve `YOUR_ORG`, `YOUR_REPO`, `YOUR_PROJECT`, `YOUR_HANDLE`, `COMPETITOR_A`, `COMPETITOR_B`, `MOAT_1`, `MOAT_2` from the conversation before writing any file.

4. **Stop and confirm** — after completing each numbered section, report what was created and ask if the supervisor wants to continue to the next section.

---

## Section 1 — Mission (→ `docs/PRODUCT_BRIEF.md`)

Ask the supervisor these 6 questions. Pre-fill from notes/conversation where answers already exist.

```
1. What are we building? (one sentence — what it does, not how)
2. Who is it for? (specific person — role, experience level, existing tools they use)
   Who is it NOT for? (equally important — helps scope)
3. What do existing solutions miss? (what frustrates your target user today)
4. What does success look like? (specific metric — users, revenue, launch date)
5. What constraints apply? (geography, regulatory, platform — web/mobile/API)
6. What will we NEVER do? (scope guard — 2-4 hard limits)
```

Write `docs/PRODUCT_BRIEF.md`:

```markdown
# Product Brief

> One-page canonical reference for what we are building.
> Last updated: YYYY-MM-DD.

## What we are building

<one paragraph>

## Target user

**<persona name>.** Specifically:

- <characteristic 1>
- <characteristic 2>
- <characteristic 3 — existing tool that fails them>

**Not for:** <excluded persona 1>; <excluded persona 2>.

## Platform

<web / mobile / both / API / CLI>

## Geography

<MVP geography + V1 expansion plan>

## Goal

<the specific position this product will own in the market>

## Two moats (or primary differentiators)

**Moat 1 — <name>:** <what it is and why no competitor closes the loop>

**Moat 2 — <name>:** <what it is and why no competitor closes the loop>

## Explicitly deferred (not in MVP)

- <deferred item>

## Explicitly never (out of scope)

- <never item>

## Stack

<Populated after Section 6>

## Status (YYYY-MM-DD)

<% complete. What is done, blocked, next.>

## Validation hypotheses (post-launch)

- **H1:** <hypothesis>. Metric: <specific measurable outcome>.
- **H2:** <hypothesis>. Metric: <specific measurable outcome>.

---

_Source of truth: this brief synthesizes the plan file and research. If those diverge, plan + research win._
```

---

## Section 2 — Research Gate (→ `docs/research/`)

Do not skip. Research precedes all code. If discovery docs already exist, audit them against this pipeline.

Create in `docs/research/`:

```
01_competitor_discovery.md       — 8-12 competitors, price, platform, ICP
02_competitor_feature_matrix.md  — feature-by-feature table + competitor_feature_matrix.csv
03_review_complaint_mining.md    — G2/Reddit/AppSumo/App Store complaint mining
04_complaints_deduplicated.csv   — N deduplicated pain patterns (C1–CN), frequency + severity
05_problem_solution_fit.md       — per pain: gap or solved by existing tools?
06_uniqueness_analysis.md        — 4-6 uniqueness claims (U1–UN) vs every competitor
07_product_strategy.md           — ICP, pricing, positioning, moat definition
FINAL_REPORT.md                  — executive summary; all claims cite evidence; invented nothing
```

Every claim must cite a source (URL + date). No invented assertions.

---

## Section 3 — Decisions / ADRs (→ `docs/decisions/`)

Write `docs/decisions/README.md`:

```markdown
# decisions

Architecture Decision Records in Michael Nygard format.
Naming: `NNNN-<slug>.md`. Drafts at `decision-drafts/NNNN-<slug>.md`.
```

ADR template (create one for each major decision):

```markdown
# ADR NNNN — <Title>

**Status:** Proposed | Accepted | Deprecated | Superseded by ADR XXXX
**Date:** YYYY-MM-DD

## Context

<What forced this decision?>

## Decision

<The decision in one sentence.>

## Rationale

<Why this over alternatives. Cite research.>

## Trade-offs accepted

- <trade-off>

## Alternatives rejected

- **<Option A>:** <why rejected>

## Consequences

<What changes now. What becomes easier/harder.>
```

Trigger: any decision with multi-month consequences → draft → `decision_needed` GitHub Issue → supervisor answers → graduate to accepted ADR.

---

## Section 4 — Roles & Non-Negotiables (→ `.claude/rules/role-defaults.md`)

Create `.claude/rules/role-defaults.md`:

```markdown
# Role Defaults — Universal

Read the section matching your assigned `role:*` label. Quote these rules verbatim in your
working notes before writing any code. They are NON-NEGOTIABLE.

If an issue carries multiple `role:*` labels, apply every matching rule set.

---

## role:fe — Frontend Engineer

1. **Server Components by default.** Client-side interactivity only when the framework requires it.
2. **No `any`** in production code. Type every public function and external boundary.
3. **Utility-first CSS** — no custom CSS unless the design-token system cannot express it.
4. **Mobile-first responsive** — design at 360px first, scale up.
5. **All five data states** render: default, loading, error, empty, success.
6. **Accessibility**: keyboard nav; visible focus ring; screen-reader labels on icon-only buttons.
7. **Bundle size budget per route** documented; CI fails on overage.
8. **Read framework docs before route/auth/middleware code** — training data may be stale.
9. **Web vitals targets**: LCP < 2.5s, INP < 200ms, CLS < 0.1 on mid-tier mobile.
10. **`prefers-reduced-motion`**: every CSS transition or animation gated with `useReducedMotion()`. No animation ships without this guard.

---

## role:be — Backend Engineer

1. **Every table has `user_id` FK** + row-level security from migration day 1 (skip only if explicitly single-user).
2. **All SQL is parameterized** — zero string interpolation into queries.
3. **Every server action / route handler starts with an auth check**.
4. **Migrations are idempotent** and reversible where possible. Destructive ALTERs require `-- destructive: yes` comment + rollout plan.
5. **No silent catches** — errors logged with structured context and re-thrown or returned as typed errors.
6. **Service layer vs route layer** — routes are thin; business logic in service modules.
7. **N+1 query audit** on every list endpoint.
8. **Idempotency keys** on any non-GET the client might retry (payments, exports).
9. **Multi-write atomicity**: ≥2 sequential DB writes that must both succeed — use a transaction OR file a follow-up issue documenting the partial-failure risk.

---

## role:sec — Security & Privacy Engineer

1. **STRIDE threat model** per new feature.
2. **OWASP Top 10 (2021) review** at PR time for any new endpoint or data path.
3. **Access control verified by user-switching test**: user A cannot read/modify user B's data.
4. **Secrets in `.env.local` only**, never committed. `.env.local.example` documents vars without values.
5. **Privacy review** for every field storing user content: data minimization, retention, deletion.
6. **No financial/professional-advice claims** in copy — frame as tooling, not advice.
7. **Dependency scanning** in CI — fail on known-CVE high/critical.

---

## role:pm — Product Manager

1. Every spec opens with **the user pain it solves**, citing Cxx IDs from research.
2. Every spec has **acceptance criteria** — explicit, testable, no vague language.
3. Every release has a **hypothesis + success metric**.
4. **No feature without a moat tie** — every MVP feature maps to a moat or core experience.
5. **Scope discipline** — push back on additions that don't pass the real-impact test.
6. **Roadmap updated weekly**.
7. **Discovery before delivery** — prototype risky ideas before building.

---

## role:design — Product Designer

1. **Mobile mockup required** for every screen before desktop is finalized.
2. **All five states designed**: default, loading, error, empty, success.
3. **Accessibility AA from concept**: contrast ≥4.5:1, focus order, ARIA roles, no color-only signals.
4. **Design tokens only** — no one-off values.
5. **Nielsen Norman 10 heuristics self-review** before handoff.
6. **5-second cognitive-load test** — new user knows what to do without reading.
7. **Motion respects `prefers-reduced-motion`**.

---

## role:qa — QA / Test Engineer

1. **Test plan per feature**: happy path, edge cases, negative tests, integration boundaries.
2. **Critical paths automated** (auth, payment, core feature, data import end-to-end).
3. **Visual regression** on design-sensitive surfaces.
4. **Mobile + desktop** both tested for every release.
5. **Pre-release smoke test** on staging before production deploy. No exceptions.
6. **Bug repros must include**: env, steps, expected, actual, screenshot/logs.
7. **Regression suite** runs on every PR; failures block merge.

---

## role:devops — DevOps / Platform Engineer

1. **Zero-downtime deploys** by default.
2. **DB backups daily** with point-in-time recovery; restore drill quarterly.
3. **Monitoring + alerting** on: auth errors, payment errors, p95 latency, error rate.
4. **Runbook per alert** in `docs/runbooks/<alert-name>.md`.
5. **Infra-as-code** where the hosting platform allows.
6. **DORA metrics tracked**: deploy frequency, lead time, MTTR, change failure rate.
7. **12-Factor App compliance** for web applications.
8. **Environment parity** — dev ≈ staging ≈ prod.

---

## role:pmm — Product Marketing Manager

1. **Positioning doc per feature** before launch (April Dunford _Obviously Awesome_).
2. **Competitor monitoring updated monthly**.
3. **Launch checklist**: in-app banner, blog post, social, email, landing page update.
4. **Voice & tone guide enforced** for all user-facing copy.
5. **Win/loss analysis quarterly** (once customers + churners exist).
6. **Pricing & packaging review quarterly**.
7. **Strategic narrative**: name a real enemy, show the world divided, paint the promised land.

---

## role:critic — Critical Reviewer / User Advocate

1. **Hostile-user posture.** Every surface reviewed as a paying user writing a 1-star review.
2. **Three modes — all active:** pre-merge review; shipped-feature dogfood; strategic critique.
3. **No surface-level findings.** Every issue: reproduction, persona impact, severity, Five Whys, fix-owner, AC.
4. **Question the moat continuously.** "Does this differentiate us from `COMPETITOR_A` / `COMPETITOR_B`?"
5. **Never close own findings without verification.** Re-test after the fix.
6. **Adversarial accessibility passes** — screen reader, keyboard, cheap Android, iPhone SE. Every quarter.

---

## role:audit — Continuous Product Auditor

1. **Cadence**: daily 15-min spot-check; weekly area audit; monthly full sweep; quarterly full + security + a11y.
2. **Audit findings filed exactly like critic findings**. Never surface-level.
3. **Drift detection** — previously-passing feature no longer passes → `drift` task, High severity minimum.
4. **DORA failure-rate** goal < 5%.
5. **Postmortem** for every Critical/High that ships to production: blameless, within 1 week.

---

## §B.4 Universal 3-Level OCD Check

### Level 1 — Functional Verification

- [ ] All spec acceptance criteria met
- [ ] Happy path passes in dev AND staging
- [ ] Edge cases enumerated; each handled OR documented as deferred (with rationale)
- [ ] Negative tests included
- [ ] Type checking passes — **zero `any`** in changed code
- [ ] Lint passes — **zero warnings**
- [ ] Tests added/updated AND passing locally + CI
- [ ] Manual smoke test on real device for any user-facing change

### Level 2 — Quality & Standards

- [ ] Project conventions followed
- [ ] Role-specific defaults applied
- [ ] **Security**: STRIDE walkthrough; access control verified; OWASP Top 10 review; no secrets in code
- [ ] **Performance**: no N+1; bundle within budget; LCP/INP/CLS measured (FE); query plans checked (BE)
- [ ] **Accessibility**: WCAG 2.1 AA (keyboard, contrast ≥4.5:1, focus ring, ARIA, screen-reader)
- [ ] **Motion**: every animation gated by `useReducedMotion()` — verify explicitly
- [ ] **Multi-write atomicity**: ≥2 DB writes use a transaction OR follow-up issue filed
- [ ] No owner-specific content

### Level 3 — Critic Mode (auto-remediation — zero open objections)

- [ ] **[MANDATORY FIRST]** "Does this differentiate us from `COMPETITOR_A` / `COMPETITOR_B`?" — one paragraph. Cannot be blank.
- [ ] For each of 3 objections: write → rebuttal → verdict (`REBUTTED` or `MUST FIX`)
- [ ] If `MUST FIX`: fix code, re-run tests + lint, update verdict to `FIXED — [what changed]`
- [ ] Final: zero `MUST FIX` verdicts remaining
- [ ] Research gate: ≥3 dated web searches before coding, sources ≤12 months, recorded in PR

---

<!-- DOMAIN-SPECIFIC: Fill these in before any worker picks up an issue. -->
<!--
COMPETITOR_A = <primary direct competitor name>
COMPETITOR_B = <secondary direct competitor name>
MOAT_1 = <your first moat / differentiator>
MOAT_2 = <your second moat / differentiator>
NEVER_DO = <product-specific prohibitions>
PERSONAL_CONTENT_CHECK = <what "owner-specific content" means for this product>
-->
```

---

## Section 5 — Docs Skeleton (→ `docs/`)

```bash
mkdir -p docs/{audits,decisions,decisions/decision-drafts,diagrams,findings,metrics,postmortems,research,retros,runbooks,sessions,specs}
```

Write `README.md` into each folder with its naming convention:

| Folder         | Convention                      | Purpose                                |
| -------------- | ------------------------------- | -------------------------------------- |
| `audits/`      | `YYYY-MM-DD-<slug>.md`          | Formal audit reports                   |
| `decisions/`   | `NNNN-<slug>.md`                | ADRs (Nygard format)                   |
| `diagrams/`    | `NN-<slug>.md`                  | Mermaid/ASCII system flow diagrams     |
| `findings/`    | `YYYY-MM-DD-<id>.md`            | Critic/audit findings with Five Whys   |
| `metrics/`     | `YYYY-MM-DD-<slug>.md`          | DORA, web vitals, conversion snapshots |
| `postmortems/` | `YYYY-MM-DD-<incident>.md`      | Blameless postmortems                  |
| `research/`    | `01_…` to `07_…` + FINAL_REPORT | Discovery pipeline                     |
| `retros/`      | `YYYY-MM-DD-<cycle>.md`         | Sprint/cycle retrospectives            |
| `runbooks/`    | `YYYY-MM-DD-<slug>.md`          | Operational procedures                 |
| `sessions/`    | `YYYY-MM-DD-<topic>.md`         | Long decision context dumps            |
| `specs/`       | `NN-<slug>.md`                  | Feature specs                          |

---

## Section 6 — Stack Selection Protocol

**Do not default the stack. Execute this protocol.**

### If stack is already chosen or repo already has code:

1. Identify the stack from `package.json` / `Cargo.toml` / `requirements.txt` / `go.mod`.
2. Run ≥2 dated web searches: `"[framework] [version] deprecations 2026"` and `"[framework] security advisories 2026"`.
3. Note breaking changes in `AGENTS.md`.
4. Record as ADR 0001.

### If no stack chosen:

1. From `docs/PRODUCT_BRIEF.md` extract: platform, scale, latency, offline requirements, regulatory constraints.
2. Run ≥3 dated web searches: `"best [platform] stack [domain] 2026"`, `"[primary competitor] tech stack 2026"`, `"[platform] framework performance 2026"`.
3. For each of 2-3 candidate stacks, list: what it gives you / what it costs / which competitor uses it / risks.
4. Ask the supervisor to choose via `AskUserQuestion`.
5. Record as ADR 0001. Add to `CLAUDE.md`: `**Stack:** <chosen>. See ADR 0001.`

**Bias:** speed-to-MVP + moat surface area + supervisor competence. Trendy but unfamiliar loses launch windows.

---

## Section 7 — Dev Tooling Scaffold

### `CLAUDE.md` (repo root)

```markdown
@AGENTS.md

# CLAUDE.md — Project Briefing

**Read this first when starting a session in this repo.**

## What This Is

<one paragraph from PRODUCT_BRIEF.md>

## Architecture Principles (Non-Negotiable)

- **Multi-tenant from day 1.** Every table gets a `user_id` FK. No single-user shortcuts.
  _(Skip if explicitly single-user by design.)_
- **Real auth.** Not demo PIN. Email/OAuth from the start.
- **Schema-driven rules.** Every threshold editable in a UI or config table. No hardcoded values.
- **No owner-specific content** in seed data or defaults.

## Stack

<Name + versions>. See `docs/decisions/0001-stack-<name>.md`.

## What NOT To Build

<From PRODUCT_BRIEF.md § Explicitly never>

## Research Reference

`docs/research/FINAL_REPORT.md` — read before writing any feature code.

## Locked Decisions

<One line per ADR as decisions are made>

## Next Steps

<Current milestone + what's blocked on supervisor>
```

### `AGENTS.md` (repo root)

```markdown
# This is NOT the [framework] you know from training data

This version may have breaking changes. Read the framework's official docs or
`node_modules/<framework>/dist/docs/` before writing any code.

## Known breaking changes in this version

<Fill from dated web search in Section 6>
```

### Pinned toolchain files

`.nvmrc`:

```
24
```

`.editorconfig`:

```ini
root = true

[*]
indent_style = space
indent_size = 2
end_of_line = lf
charset = utf-8
trim_trailing_whitespace = true
insert_final_newline = true

[*.md]
trim_trailing_whitespace = false
```

`.prettierrc` (remove `prettier-plugin-tailwindcss` if not using Tailwind):

```json
{
  "semi": true,
  "singleQuote": false,
  "trailingComma": "es5",
  "printWidth": 80,
  "tabWidth": 2,
  "plugins": ["prettier-plugin-tailwindcss"]
}
```

`.prettierignore`:

```
.next
node_modules
public
dist
build
out
```

`.gitignore`:

```gitignore
/node_modules
/.pnp
/.next/
/out/
/build
/dist
/coverage
.DS_Store
*.pem
npm-debug.log*
yarn-error.log*
.env*
!.env.local.example
.vercel
*.tsbuildinfo
next-env.d.ts
```

`.env.local.example`:

```bash
# Public (client-safe)
YOUR_PUBLIC_API_URL=

# Server-only
YOUR_SECRET_KEY=

# Auth provider
AUTH_PROVIDER_URL=
AUTH_PROVIDER_ANON_KEY=
AUTH_PROVIDER_SERVICE_ROLE_KEY=

# Payment provider (add when wiring billing)
# PAYMENT_PUBLISHABLE_KEY=
# PAYMENT_SECRET_KEY=
# PAYMENT_WEBHOOK_SECRET=
```

### Husky hooks

```bash
npm install --save-dev husky lint-staged && npx husky init
```

`.husky/pre-commit`:

```bash
npx lint-staged
```

`.husky/pre-push`:

```bash
npm run typecheck && npm test
```

Add to `package.json`:

```json
{
  "lint-staged": {
    "*.{ts,tsx,js,jsx}": ["prettier --write", "eslint --fix"],
    "*.{md,json,yml,yaml}": ["prettier --write"]
  }
}
```

### Universal script contract

| Script         | Purpose               |
| -------------- | --------------------- |
| `dev`          | Local dev server      |
| `build`        | Production build      |
| `start`        | Production server     |
| `lint`         | Lint check            |
| `typecheck`    | Type check            |
| `test`         | Unit tests (one-shot) |
| `test:watch`   | Unit tests (watch)    |
| `test:e2e`     | E2E tests             |
| `format`       | Format all files      |
| `format:check` | Format check (CI)     |
| `prepare`      | Install hooks         |

---

## Section 8 — GitHub Setup

Ask: "GitHub org name and repo name?" If none yet, ask: "New GitHub org or personal account?"

### 8a — Initialize git and push

```bash
git init
git add .
git commit -m "chore: initial project scaffold"
git remote add origin git@github.com:YOUR_ORG/YOUR_REPO.git
git branch -M main
git push -u origin main
```

### 8b — Labels

Create and run `scripts/setup-labels.sh`:

```bash
#!/usr/bin/env bash
set -euo pipefail
REPO="YOUR_ORG/YOUR_REPO"

echo "Creating role:* labels..."
for r in pm design fe be sec qa devops pmm critic audit; do
  gh label create "role:$r" --repo "$REPO" --color "1d76db" --description "Role: $r" --force
done

echo "Creating severity:* labels..."
gh label create "severity:critical" --repo "$REPO" --color "b60205" --description "Blocks moat or exposes data — 24h" --force
gh label create "severity:high"     --repo "$REPO" --color "d93f0b" --description "Material pain on common path — 1 week" --force
gh label create "severity:medium"   --repo "$REPO" --color "fbca04" --description "Friction on uncommon path — 2 weeks" --force
gh label create "severity:low"      --repo "$REPO" --color "0e8a16" --description "Cosmetic — backlog" --force

echo "Creating source:* labels..."
for s in build critic audit user-report decision-needed; do
  gh label create "source:$s" --repo "$REPO" --color "5319e7" --description "Source: $s" --force
done

echo "Creating status:* labels..."
gh label create "status:backlog"     --repo "$REPO" --color "ededed" --description "Not yet ready" --force
gh label create "status:ready"       --repo "$REPO" --color "0e8a16" --description "Ready to work" --force
gh label create "status:in-progress" --repo "$REPO" --color "fbca04" --description "Being worked on" --force
gh label create "status:in-review"   --repo "$REPO" --color "0075ca" --description "PR open, awaiting review" --force
gh label create "status:verifying"   --repo "$REPO" --color "e4e669" --description "Merged, awaiting verification" --force
gh label create "status:blocked"     --repo "$REPO" --color "555555" --description "Blocked" --force

echo "Creating area:* labels..."
# DOMAIN-SPECIFIC: replace with your product's actual areas
for a in auth billing dashboard mobile onboarding infra api; do
  gh label create "area:$a" --repo "$REPO" --color "c5def5" --description "Area: $a" --force
done

echo "Creating moat:* labels..."
# DOMAIN-SPECIFIC: replace with your product's actual moats
for m in moat-1 moat-2; do
  gh label create "moat:$m" --repo "$REPO" --color "0052cc" --description "Moat: $m" --force
done

echo "Creating flag labels..."
gh label create "sla-at-risk"      --repo "$REPO" --color "e99695" --description "SLA within 2 days" --force
gh label create "needs-supervisor" --repo "$REPO" --color "ff8c00" --description "Awaiting supervisor input" --force
gh label create "role:supervisor"  --repo "$REPO" --color "1d76db" --description "Human-only task" --force

echo "Done."
```

### 8c — Issue templates

Create `.github/ISSUE_TEMPLATE/` with 5 files:

**`bug.yml`**:

```yaml
name: Bug Report
description: Something is broken.
labels: ['source:build']
body:
  - type: dropdown
    id: role
    attributes:
      label: Fix-owner role
      options: [role:fe, role:be, role:sec, role:qa, role:devops, role:pm, role:design]
    validations:
      required: true
  - type: dropdown
    id: severity
    attributes:
      label: Severity
      options: [severity:critical, severity:high, severity:medium, severity:low]
    validations:
      required: true
  - type: dropdown
    id: area
    attributes:
      label: Area
      options:
        # DOMAIN-SPECIFIC: replace with your areas
        - area:auth
        - area:billing
        - area:dashboard
        - area:mobile
        - area:onboarding
        - area:infra
        - area:api
        - area:other
    validations:
      required: true
  - type: textarea
    id: reproduction
    attributes:
      label: Reproduction
      placeholder: |
        Environment: ...
        Steps:
        1.
        Expected: ...
        Actual: ...
    validations:
      required: true
  - type: textarea
    id: persona_impact
    attributes:
      label: Persona impact
    validations:
      required: true
  - type: textarea
    id: five_whys
    attributes:
      label: Five Whys root cause
      placeholder: |
        Why 1: ...
        Why 2: ...
        Why 3: ...
        Root cause: ...
    validations:
      required: true
  - type: textarea
    id: acceptance_criteria
    attributes:
      label: Acceptance criteria for fix
      placeholder: '- [ ] ...'
    validations:
      required: true
  - type: checkboxes
    id: moat
    attributes:
      label: Moat-touching?
      options:
        # DOMAIN-SPECIFIC: replace with your moat labels
        - label: 'moat:moat-1'
        - label: 'moat:moat-2'
```

**`feature.yml`**:

```yaml
name: Feature / Task
description: New functionality or a task.
labels: ['source:build']
body:
  - type: dropdown
    id: role
    attributes:
      label: Owner role
      options: [role:pm, role:design, role:fe, role:be, role:sec, role:qa, role:devops, role:pmm]
    validations:
      required: true
  - type: dropdown
    id: severity
    attributes:
      label: Priority
      options: [severity:critical, severity:high, severity:medium, severity:low]
    validations:
      required: true
  - type: dropdown
    id: area
    attributes:
      label: Area
      options:
        # DOMAIN-SPECIFIC: replace with your areas
        - area:auth
        - area:billing
        - area:dashboard
        - area:mobile
        - area:onboarding
        - area:infra
        - area:api
        - area:other
    validations:
      required: true
  - type: dropdown
    id: pain
    attributes:
      label: Pain this addresses
      description: 'From docs/research/complaints_deduplicated.csv'
      options:
        # DOMAIN-SPECIFIC: replace with your Cxx pain IDs from research
        - 'C1 — <pain description>'
        - 'C2 — <pain description>'
        - 'Internal / infrastructure (no direct pain)'
    validations:
      required: true
  - type: textarea
    id: description
    attributes:
      label: Description
    validations:
      required: true
  - type: textarea
    id: acceptance_criteria
    attributes:
      label: Acceptance criteria
      placeholder: '- [ ] ...'
    validations:
      required: true
  - type: textarea
    id: hypothesis
    attributes:
      label: Hypothesis + success metric
      placeholder: |
        Hypothesis: ...
        Metric: ...
  - type: checkboxes
    id: moat
    attributes:
      label: Moat-touching?
      options:
        # DOMAIN-SPECIFIC: replace with your moat labels
        - label: 'moat:moat-1'
        - label: 'moat:moat-2'
```

**`decision_needed.yml`**:

```yaml
name: Decision Needed from Supervisor
description: Claude needs a decision before it can proceed.
labels: ['source:decision-needed', 'needs-supervisor']
body:
  - type: textarea
    id: question
    attributes:
      label: Question
    validations:
      required: true
  - type: textarea
    id: options
    attributes:
      label: Options considered
      placeholder: |
        Option A: ...
          Pros: ...
          Cons: ...
    validations:
      required: true
  - type: textarea
    id: recommendation
    attributes:
      label: Claude's recommendation
    validations:
      required: true
  - type: input
    id: deadline
    attributes:
      label: Needed by (date)
      placeholder: 'YYYY-MM-DD'
  - type: textarea
    id: blocking
    attributes:
      label: What is blocked until resolved
    validations:
      required: true
  - type: textarea
    id: context
    attributes:
      label: Relevant ADR / context
```

**`audit_report.yml`**:

```yaml
name: Audit Report
description: Filed by role:audit after a scheduled pass.
labels: ['source:audit']
body:
  - type: dropdown
    id: cadence
    attributes:
      label: Cadence
      options:
        - Daily spot-check
        - Weekly area audit
        - Monthly full sweep
        - Quarterly full audit
        - Pre-release walkthrough
    validations:
      required: true
  - type: input
    id: area
    attributes:
      label: Area audited
    validations:
      required: true
  - type: input
    id: report_doc
    attributes:
      label: Full report path
      placeholder: docs/audits/YYYY-MM-DD-auth.md
    validations:
      required: true
  - type: textarea
    id: summary
    attributes:
      label: Summary
    validations:
      required: true
  - type: input
    id: critical_count
    attributes:
      label: Critical findings
      placeholder: '0'
    validations:
      required: true
  - type: input
    id: high_count
    attributes:
      label: High findings
      placeholder: '0'
    validations:
      required: true
  - type: input
    id: medium_count
    attributes:
      label: Medium findings
      placeholder: '0'
  - type: input
    id: low_count
    attributes:
      label: Low findings
      placeholder: '0'
  - type: textarea
    id: finding_issues
    attributes:
      label: Linked finding issues
      placeholder: "- #12\n- #13"
  - type: textarea
    id: dora
    attributes:
      label: DORA metrics snapshot (if applicable)
```

**`finding.yml`**:

```yaml
name: Critic / Audit Finding
description: Filed by role:critic or role:audit. Requires Five Whys + persona impact.
labels: ['source:critic']
body:
  - type: dropdown
    id: source
    attributes:
      label: Source
      options: [source:critic, source:audit]
    validations:
      required: true
  - type: dropdown
    id: role
    attributes:
      label: Fix-owner role
      options: [role:fe, role:be, role:sec, role:qa, role:devops, role:pm, role:design, role:pmm]
    validations:
      required: true
  - type: dropdown
    id: severity
    attributes:
      label: Severity
      options: [severity:critical, severity:high, severity:medium, severity:low]
    validations:
      required: true
  - type: dropdown
    id: area
    attributes:
      label: Area
      options:
        # DOMAIN-SPECIFIC: replace with your areas
        - area:auth
        - area:billing
        - area:dashboard
        - area:mobile
        - area:onboarding
        - area:infra
        - area:api
        - area:other
    validations:
      required: true
  - type: input
    id: finding_doc
    attributes:
      label: Full finding document path
      placeholder: docs/findings/YYYY-MM-DD-001.md
    validations:
      required: true
  - type: textarea
    id: reproduction
    attributes:
      label: Reproduction (summary)
    validations:
      required: true
  - type: textarea
    id: persona_impact
    attributes:
      label: Persona impact
    validations:
      required: true
  - type: textarea
    id: five_whys
    attributes:
      label: Five Whys (summary — full in finding doc)
      placeholder: |
        Why 1: ...
        Why 2: ...
        Why 3: ...
        Root cause: ...
    validations:
      required: true
  - type: textarea
    id: acceptance_criteria
    attributes:
      label: Acceptance criteria for fix
    validations:
      required: true
  - type: textarea
    id: moat_check
    attributes:
      label: Moat / positioning check
  - type: checkboxes
    id: moat
    attributes:
      label: Moat-touching?
      options:
        # DOMAIN-SPECIFIC: replace with your moat labels
        - label: 'moat:moat-1'
        - label: 'moat:moat-2'
```

### 8d — Pull Request template

**`.github/pull_request_template.md`**:

```markdown
# Pull Request

## Linked issues

Closes #

## Summary

---

## 3-Level OCD Check (§B.4)

### Level 1 — Functional

- [ ] All spec acceptance criteria met
- [ ] Happy path passes in dev AND staging
- [ ] Edge cases enumerated; each handled OR documented as deferred
- [ ] Negative tests included
- [ ] Type checking passes — zero `any` in changed code
- [ ] Lint passes — zero warnings
- [ ] Tests added/updated AND passing locally + CI
- [ ] Manual smoke test on real device for any user-facing change

### Level 2 — Quality & Standards

- [ ] Project conventions followed
- [ ] Role-specific defaults applied
- [ ] Security: STRIDE walkthrough; access control verified; OWASP Top 10 review; no secrets in code
- [ ] Performance: no N+1; bundle within budget; LCP/INP/CLS measured (FE); query plans checked (BE)
- [ ] Accessibility: WCAG 2.1 AA (keyboard, contrast ≥4.5:1, focus ring, ARIA, screen-reader)
- [ ] Mobile: tested at 360px
- [ ] Five data states: default, loading, error, empty, success
- [ ] Error handling: no silent catches; user-visible errors are actionable
- [ ] No dead code, no TODOs without a tracked issue

### Level 3 — Strategic & User Impact

- [ ] Moat tie: maps to a documented pain OR strengthens a moat
- [ ] Multi-tenancy: `user_id` FK + access control on new rows; verified via user-switching test
- [ ] No owner-specific content
- [ ] Scope discipline: didn't expand beyond the task
- [ ] Reversibility: can roll back OR rollback plan documented

---

## Critic-mode self-review

**Moat check:** <does this differentiate us from COMPETITOR_A / COMPETITOR_B? — one paragraph>

**Objection 1:** <text>
→ **Rebuttal:** <text>
→ **Verdict: REBUTTED** _(or)_ **FIXED — <what changed>**

**Objection 2:** <text>
→ **Rebuttal:** <text>
→ **Verdict: REBUTTED** _(or)_ **FIXED — <what changed>**

**Objection 3:** <text>
→ **Rebuttal:** <text>
→ **Verdict: REBUTTED** _(or)_ **FIXED — <what changed>**

---

## Research Notes

≥3 web searches — all sources current (≤12 months for fast-moving topics).

**Search 1:** "<exact query with date qualifier>"

- Source: <URL> (published: <date>)
- Finding: <key fact>
- Takeaway: <how this shaped the implementation>

---

## Risk + rollback plan

---

## Moat impact
```

### 8e — GitHub Actions workflows

**`.github/workflows/ci.yml`**:

```yaml
name: CI

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

concurrency:
  group: ci-${{ github.ref }}
  cancel-in-progress: true

jobs:
  lint:
    name: Lint
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version-file: .nvmrc
          cache: npm
      - run: npm ci
      - run: npm run lint

  typecheck:
    name: Type Check
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version-file: .nvmrc
          cache: npm
      - run: npm ci
      - run: npm run typecheck

  format:
    name: Format Check
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version-file: .nvmrc
          cache: npm
      - run: npm ci
      - run: npm run format:check

  test:
    name: Unit Tests
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version-file: .nvmrc
          cache: npm
      - run: npm ci
      - run: npm test -- --reporter=verbose

  build:
    name: Build
    runs-on: ubuntu-latest
    env:
      # DOMAIN-SPECIFIC: add stub env vars required for your build
      YOUR_PUBLIC_API_URL: https://placeholder.example.com
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version-file: .nvmrc
          cache: npm
      - run: npm ci
      - run: npm run build
```

**`.github/workflows/security.yml`**:

```yaml
name: Security

on:
  pull_request:
  schedule:
    - cron: '0 9 * * 1'

jobs:
  dependency-audit:
    name: npm audit
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version-file: '.nvmrc'
          cache: 'npm'
      - run: npm ci
      - run: npm audit --audit-level=high

  secret-scan:
    name: TruffleHog
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: ${{ github.event_name == 'pull_request' && 0 || 1 }}
      - uses: trufflesecurity/trufflehog@main
        with:
          path: ./
          base: ${{ github.event_name == 'pull_request' && github.event.pull_request.base.sha || '' }}
          head: ${{ github.event_name == 'pull_request' && github.event.pull_request.head.sha || 'HEAD' }}
          extra_args: --only-verified
```

**`.github/workflows/a11y.yml`** (for web UI; omit for API-only/CLI):

```yaml
name: Accessibility

on:
  pull_request:
    paths:
      # DOMAIN-SPECIFIC: adjust to your web UI source paths
      - 'apps/web/app/**'
      - 'apps/web/components/**'
      - 'src/app/**'
      - 'src/components/**'

jobs:
  axe:
    name: axe-core scan
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version-file: '.nvmrc'
          cache: 'npm'
      - run: npm ci
      - name: Build
        run: npm run build
        env:
          YOUR_PUBLIC_API_URL: https://stub.example.com
      - name: Start server
        run: npm run start &
        env:
          PORT: 3000
          YOUR_PUBLIC_API_URL: https://stub.example.com
      - run: npx wait-on http://localhost:3000 --timeout 30000
      - name: Run axe-core
        run: |
          npx -p @axe-core/cli axe http://localhost:3000 \
            --exit \
            --tags wcag2a,wcag2aa,wcag21a,wcag21aa
```

**`.github/workflows/intake-validate.yml`**:

```yaml
name: Issue intake

on:
  issues:
    types: [opened, edited]

jobs:
  validate-and-label:
    name: Validate + label + add to board
    runs-on: ubuntu-latest
    permissions:
      issues: write
      projects: write

    steps:
      - name: Validate and detect decision-needed
        id: validate
        uses: actions/github-script@v7
        with:
          github-token: ${{ secrets.GITHUB_TOKEN }}
          script: |
            const body = context.payload.issue.body || '';
            const title = context.payload.issue.title || '';
            const isDecision = title.toLowerCase().includes('decision') ||
              body.includes('## Question');
            if (isDecision) {
              const required = ['## Question', '## Options', '## Recommendation'];
              const missing = required.filter(r => !body.includes(r));
              if (missing.length > 0) {
                core.setFailed(`Missing: ${missing.join(', ')}`);
                return;
              }
            }
            core.setOutput('is_decision', isDecision ? 'true' : 'false');

      - name: Apply decision-needed labels
        if: steps.validate.outputs.is_decision == 'true'
        uses: actions/github-script@v7
        with:
          github-token: ${{ secrets.GITHUB_TOKEN }}
          script: |
            const existing = context.payload.issue.labels.map(l => l.name);
            const toAdd = ['source:decision-needed', 'needs-supervisor'].filter(l => !existing.includes(l));
            if (toAdd.length > 0) {
              await github.rest.issues.addLabels({
                owner: context.repo.owner,
                repo: context.repo.repo,
                issue_number: context.issue.number,
                labels: toAdd,
              });
            }

      - name: Add to Projects v2 board
        uses: actions/github-script@v7
        with:
          github-token: ${{ secrets.PROJECTS_TOKEN }}
          script: |
            // DOMAIN-SPECIFIC: replace YOUR_ORG and project number (1)
            const projectData = await github.graphql(`
              query { organization(login: "YOUR_ORG") { projectV2(number: 1) { id } } }`);
            const projectId = projectData.organization.projectV2.id;
            await github.graphql(`
              mutation($projectId: ID!, $contentId: ID!) {
                addProjectV2ItemById(input: {projectId: $projectId, contentId: $contentId}) {
                  item { id }
                }
              }`, { projectId, contentId: context.payload.issue.node_id });
```

**`.github/workflows/sla-monitor.yml`**:

```yaml
name: SLA monitor

on:
  schedule:
    - cron: '0 8 * * *'
  workflow_dispatch:

jobs:
  flag-at-risk:
    runs-on: ubuntu-latest
    permissions:
      issues: write
    steps:
      - uses: actions/github-script@v7
        with:
          github-token: ${{ secrets.GITHUB_TOKEN }}
          script: |
            const twoDaysFromNow = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000);
            const issues = await github.paginate(github.rest.issues.listForRepo, {
              owner: context.repo.owner, repo: context.repo.repo,
              state: 'open', labels: 'severity:critical,severity:high', per_page: 100,
            });
            for (const issue of issues) {
              const labels = issue.labels.map(l => l.name);
              if (labels.includes('sla-at-risk')) continue;
              const isCritical = labels.includes('severity:critical');
              const slaDays = isCritical ? 1 : 7;
              const deadline = new Date(new Date(issue.created_at).getTime() + slaDays * 86400000);
              if (deadline <= twoDaysFromNow) {
                await github.rest.issues.addLabels({
                  owner: context.repo.owner, repo: context.repo.repo,
                  issue_number: issue.number, labels: ['sla-at-risk'],
                });
                await github.rest.issues.createComment({
                  owner: context.repo.owner, repo: context.repo.repo,
                  issue_number: issue.number,
                  body: `⚠️ **SLA at risk.** This ${isCritical ? 'Critical (24h)' : 'High (7-day)'} issue is approaching its deadline.`,
                });
              }
            }
```

**`.github/workflows/stale-verify.yml`**:

```yaml
name: Stale verify

on:
  schedule:
    - cron: '30 8 * * *'
  workflow_dispatch:

jobs:
  remind:
    runs-on: ubuntu-latest
    permissions:
      issues: write
    steps:
      - uses: actions/github-script@v7
        with:
          github-token: ${{ secrets.GITHUB_TOKEN }}
          script: |
            const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
            const issues = await github.paginate(github.rest.issues.listForRepo, {
              owner: context.repo.owner, repo: context.repo.repo,
              state: 'open', per_page: 100,
            });
            for (const issue of issues) {
              if (new Date(issue.updated_at) > sevenDaysAgo) continue;
              const labels = issue.labels.map(l => l.name);
              if (!labels.includes('source:critic') && !labels.includes('source:audit')) continue;
              const comments = await github.rest.issues.listComments({
                owner: context.repo.owner, repo: context.repo.repo,
                issue_number: issue.number, per_page: 5,
              });
              const alreadyReminded = comments.data.some(c =>
                c.body.includes('stale-verify') && new Date(c.created_at) > sevenDaysAgo
              );
              if (alreadyReminded) continue;
              await github.rest.issues.createComment({
                owner: context.repo.owner, repo: context.repo.repo,
                issue_number: issue.number,
                body: `<!-- stale-verify -->\n⏰ **Stale reminder.** Open >7 days without update. If fixed, re-test and close.`,
              });
            }
```

**`.github/workflows/cross-repo-guard.yml`**:

```yaml
name: Cross-repo guard

on:
  pull_request:

jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0
      - name: No cross-repo references
        run: |
          DIFF=$(git diff origin/${{ github.base_ref }}...HEAD -- \
            '*.ts' '*.tsx' '*.js' '*.jsx' '*.md' '*.yml' '*.json' \
            ':!package-lock.json' 2>/dev/null || true)
          # DOMAIN-SPECIFIC: replace YOUR_ORG/YOUR_REPO
          VIOLATIONS=$(echo "$DIFF" | grep -oE 'github\.com/[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+' \
            | grep -v 'github\.com/YOUR_ORG/YOUR_REPO' \
            | grep -v 'github\.com/actions/' \
            | grep -v 'github\.com/trufflesecurity/' \
            | grep -v 'github\.com/marketplace' \
            | sort -u || true)
          if [ -n "$VIOLATIONS" ]; then
            echo "::error::Cross-repo references found. Isolation rule requires no cross-repo links."
            echo "$VIOLATIONS"; exit 1
          fi
          echo "✅ No cross-repo references."
```

### 8f — Projects v2 board setup

**Supervisor steps (plain English):**

1. Go to `https://github.com/orgs/YOUR_ORG/projects/new` → Board → name it `YOUR_PROJECT`
2. Add Status options: `Triage`, `Backlog`, `Ready`, `In Progress`, `In Review`, `Verifying`, `Blocked`, `Done`
3. Add custom fields: `Role` (text), `Severity` (text), `SLA Due` (date), `Moat-touching?` (text)
4. Link repo: board Settings → Manage access → Add `YOUR_REPO`
5. Create `PROJECTS_TOKEN` secret: GitHub PAT with `project` + `repo` scope
6. Tell Claude: "Board ready. Org: YOUR_ORG, project number: N."

Create `scripts/setup-board-states.sh` (same as in FULL playbook — see Section 8f there) and run after supervisor completes the above.

---

## Section 9 — Supervisor Flow (→ `docs/SUPERVISOR_TODO.md`)

Create `docs/SUPERVISOR_TODO.md`:

```markdown
# Supervisor Setup Guide

Claude handles all coding. This document lists every action only a human with account access
can do. Work through Tier 1 first.

## How to use

- **Tiers tell you order.** Tier 1 = do first. Tier 2 = before launch. Tier 3 = deferred.
- **"What to send back to Claude"** — after each item, paste listed info into chat.
- **Secrets rule:** Never paste API keys or secrets into chat.

## Status at a glance

| #   | Item                      | Tier           | Status | Time     | Blocks              |
| --- | ------------------------- | -------------- | ------ | -------- | ------------------- |
| 1   | GitHub org + private repo | 1 — Critical   | ⬜     | ~15 min  | Everything          |
| 2   | Projects v2 board         | 1 — Critical   | ⬜     | ~10 min  | Board automation    |
| 3   | Auth provider account     | 1 — Critical   | ⬜     | ~15 min  | Login features      |
| 4   | Hosting account           | 2 — Pre-launch | ⬜     | ~10 min  | Production deploy   |
| 5   | Payment provider (Stripe) | 2 — Pre-launch | ⬜     | ~30 min  | Billing             |
| 6   | Email provider            | 2 — Pre-launch | ⬜     | ~15 min  | Transactional email |
| 7   | Brand name + domain       | 3 — Deferred   | ⬜     | variable | Launch              |
| 8   | Privacy policy + Terms    | 3 — Deferred   | ⬜     | 2-3h     | Public sign-up      |

## TIER 1 — Critical Path

### Item 1 — GitHub org + private repo

**What this is:** GitHub is where the code lives online.

**Step-by-step:**

1. github.com → `+` → "New organization" → Free plan
2. Name it YOUR_ORG
3. Create private repo YOUR_REPO inside the org
4. Copy SSH URL

**What to send back to Claude:**
```

GitHub org: YOUR_ORG
Repo: YOUR_REPO
SSH URL: git@github.com:YOUR_ORG/YOUR_REPO.git

```

### Item 2 — Projects v2 board

**Step-by-step:** (see Section 8f above for full steps)

**What to send back:**
```

Board ready. Org: YOUR_ORG, project number: <N>
PROJECTS_TOKEN secret: added ✓

```

<!-- Add remaining Tier 1, 2, 3 items for your specific stack here. -->
<!-- Pattern: What it is / Step-by-step / What to send back / How to verify / Glossary -->

## Decisions inbox

Open decisions filter:
```

https://github.com/YOUR_ORG/YOUR_REPO/issues?q=is%3Aissue+is%3Aopen+label%3Asource%3Adecision-needed

```

**To answer:** open issue → read Question/Options/Recommendation → post answer as comment → close issue → unblock parent issue (remove `status:blocked`, add `status:ready`).

## Glossary

| Term | Plain English |
|------|--------------|
| PAT | Personal Access Token — a password for automation tools |
| RLS | Row Level Security — database ensures users only see their own data |
| CDN | Content Delivery Network — servers that make your site fast worldwide |
| Webhook | A way for one service to notify another when something happens |
```

---

## Section 10 — Session Protocol (→ `.claude/prompts/worker.md`)

Create `.claude/prompts/worker.md` with the content below. This is the exact protocol Claude Code
follows in every terminal session when triggered to work an issue — same as the full playbook,
with three differences: no dispatch identity parsing (only one session runs at a time), no kill
switch check (no WORKER_STATE variable), and no atomic git-ref claim (no concurrent sessions
racing on the same issue).

**How to trigger:** open a Claude Code terminal session in the repo and say one of:

- `"Read .claude/prompts/worker.md and work the next ready issue."`
- `"Work issue #42."` — Claude reads worker.md and follows the full protocol for that issue.

You can open as many terminal sessions as you want simultaneously or sequentially. Each session
works one issue at a time. Without the atomic claim primitive, manually ensure two sessions are
not both targeting the same issue (look at `status:in-progress` labels before triggering a second).

---

### Issue lifecycle — label transitions

No reconciler cron runs in the solo setup. You handle label transitions manually:

| Transition              | Who    | How                                         |
| ----------------------- | ------ | ------------------------------------------- |
| backlog → ready         | You    | Add `status:ready` label                    |
| ready → in-progress     | Claude | Set at STEP 0C                              |
| in-progress → in-review | Claude | Set at STEP 10 after opening PR             |
| in-review → verifying   | You    | After merging the PR                        |
| verifying → closed      | You    | After verifying in staging                  |
| any → blocked           | Claude | Via block handling                          |
| blocked → ready         | You    | After answering the `decision_needed` issue |

Weekly manual checks (replaces the reconciler):

- Scan open `status:in-progress` issues — if no open PR exists for one, revert to `status:ready`
- Scan `severity:critical` (>24h open) and `severity:high` (>7 days open) — prioritize these

---

### `.claude/prompts/worker.md` — full file content

````markdown
# YOUR_PROJECT Session Protocol

You are a Claude Code session for the YOUR_PROJECT project (`YOUR_ORG/YOUR_REPO`).
You were triggered manually in a terminal by the supervisor.

Work through the steps below in order. Do not skip any step.

---

## STEP 0A — DETERMINE YOUR ISSUE

If the supervisor said "Work issue #N": set ISSUE=N. Skip STEP 0B.

If the supervisor said "Work the next ready issue" (or similar): run STEP 0B to pick one.

Set REPO to `YOUR_ORG/YOUR_REPO` for all subsequent commands.

---

## STEP 0B — PICK A READY ISSUE (skip if issue already specified)

```bash
candidates=$(gh issue list --repo YOUR_ORG/YOUR_REPO \
  --label "status:ready" --state open \
  --json number,labels,createdAt \
  --jq '[
    .[] | select(
      (.labels | map(.name)) as $l |
      ($l | contains(["status:in-progress"]) | not) and
      ($l | contains(["status:blocked"]) | not) and
      ($l | contains(["role:supervisor"]) | not) and
      ($l | contains(["needs-supervisor"]) | not)
    )
  ] | sort_by(
    (
      [.labels[].name] | map(select(startswith("severity:"))) | first |
      {"severity:critical":0,"severity:high":1,"severity:medium":2,"severity:low":3}[.] // 4
    ),
    .createdAt
  ) | .[].number' 2>/dev/null || echo "")
```

If `candidates` is empty: print `[session] queue empty — nothing to work` and stop.

Pick the first candidate. Set ISSUE to that number.

---

## STEP 0C — CLAIM THE ISSUE

Mark the issue in-progress so you and the supervisor can see it is being worked:

```bash
gh issue edit $ISSUE --repo YOUR_ORG/YOUR_REPO \
  --remove-label "status:ready" \
  --add-label "status:in-progress"
```

Print: `[session] claimed #$ISSUE — starting work`

If you stop early for any reason (blocked, error, supervisor interrupt), always revert:

```bash
gh issue edit $ISSUE --repo YOUR_ORG/YOUR_REPO \
  --remove-label "status:in-progress" \
  --add-label "status:ready"
```

---

## STEP 0D — RESOLVE ROLE AND LOAD PRE-RULES

```bash
role=$(gh issue view $ISSUE --repo YOUR_ORG/YOUR_REPO --json labels \
  --jq '[.labels[].name | select(startswith("role:"))] | first // "role:fe"')
gh issue view $ISSUE --repo YOUR_ORG/YOUR_REPO
cat .claude/rules/role-defaults.md
```

Find the section for your resolved role (e.g., `## role:fe — Frontend Engineer`).
**Quote those rules verbatim in your working notes.** They are NON-NEGOTIABLE.
Do not write a single line of code until you have confirmed all pre-rules are loaded.

If the issue carries multiple `role:*` labels, apply every matching rule set.

---

## STEP 0E — WEB RESEARCH (required before any code)

Run web searches until all technical unknowns in this issue are covered.
**3 is the minimum floor — not the goal.** Continue until no technical questions remain.

Currency requirement: all sources ≤12 months old for fast-moving topics.
Include date qualifiers in queries: e.g., "Next.js 16 data fetching 2026", "Supabase RLS 2025".

For each search, record:

1. **Query**: exact query with date qualifier
2. **Source**: URL + publish/update date
3. **Finding**: key fact (quote or close paraphrase from the source)
4. **Takeaway**: how this shapes your implementation decision

These findings are pasted verbatim into the PR body under `## Research Notes`.

Mandatory search categories (run all that apply to this issue):

- New API or framework pattern used
- Accessibility requirements for the UI pattern
- Security / access-control gotchas
- How competitors or the ecosystem handle this exact problem
- Library not yet used in this codebase

---

## STEPS 1–8 — EXECUTE THE WORK

**Branch:**

```bash
git checkout -b feat/issue-$ISSUE-<2-4-word-kebab-slug>
```

where `<slug>` is a kebab-case summary of the issue title.

**Build:**

- Apply every §B.3 role default from `.claude/rules/role-defaults.md` to every decision.
- No shortcuts. No hardcoded values that belong in a user settings or config table.
- Read framework docs before writing any route/auth/middleware/data-fetching code (AGENTS.md mandate).

**Exploration budget (strictly enforced):**

Read at most **5 files** before writing any code:

1. The relevant migration/schema file — to know the live schema
2. The TypeScript types file — to know the types
3. One existing page/route in the same area — to know the pattern
4. One existing test file — to know the test pattern
5. One relevant framework doc section

Label each: `File read #1 of 5:` ... `File read #5 of 5:`. After file #5, write your first
line of production code immediately. Read more files lazily only when you reach the exact line
that requires them. "I need more context" is not a reason to read file #6 upfront.

**§B.4 Three-Level OCD Check:**

Level 1 — Correctness:

- [ ] Every acceptance criterion from the issue is satisfied. Check each one explicitly.
- [ ] No regressions: run `npm run test` and `npm run lint` — attach output to the PR.
- [ ] Access control verified: if DB rows are touched, test that another user cannot access them.

Level 2 — Quality:

- [ ] All 5 data states for any UI surface: empty, loading, error, partial, full.
- [ ] WCAG 2.1 AA: keyboard-navigable, contrast ≥4.5:1, no motion without `prefers-reduced-motion`.
- [ ] No owner-specific content: no hardcoded thresholds, no personal data in seeds.

Level 3 — Critic mode (auto-remediation required — zero open objections):

- [ ] **[MANDATORY FIRST]** Answer: "Does this differentiate us from COMPETITOR_A / COMPETITOR_B?" — one paragraph minimum. Cannot be blank.
- [ ] For each of 3 objections: write objection → write rebuttal → assign verdict (`REBUTTED` or `MUST FIX`)
- [ ] If `MUST FIX`: fix the code NOW, re-run `npm run test` and `npm run lint`, update verdict to `FIXED — [what changed]`
- [ ] Final: zero `MUST FIX` verdicts — all are `REBUTTED` or `FIXED`

If any Level 1 item cannot be satisfied: go to BLOCK HANDLING. Do not open a PR.

---

## STEP 9 — OPEN THE PR

Pre-PR check: confirm every `MUST FIX` verdict has been implemented AND committed.
Never open the PR and then fix afterward. Order: fix code → test → lint → commit → update verdict → open PR.

```bash
gh pr create --repo YOUR_ORG/YOUR_REPO \
  --title "<concise title>" \
  --body "$(cat <<'PRBODY'
## ✅ READY TO MERGE

## Summary
- <bullet 1>
- <bullet 2>

## Closes
Closes #$ISSUE

## What Was Done

**What changed:** <2-4 plain-English sentences.>
**Expected outcome:** <What the user or system now does differently.>
**How to verify:**
1. <Step 1>
2. <Expected result>

## Research Notes
≥3 web searches — all sources current (≤12 months for fast-moving topics).

**Search 1:** "<exact query with date qualifier>"
- Source: <URL> (published: <date>)
- Finding: <key fact>
- Takeaway: <how this shaped the implementation>

**Search 2:** "<exact query with date qualifier>"
- Source: <URL> (published: <date>)
- Finding: <key fact>
- Takeaway: <how this shaped the implementation>

**Search 3:** "<exact query with date qualifier>"
- Source: <URL> (published: <date>)
- Finding: <key fact>
- Takeaway: <how this shaped the implementation>

## OCD Check evidence

### Level 1 — Correctness
- [ ] All AC satisfied: <paste AC list with ✓ or ✗>
- [ ] Tests pass: <paste test output>
- [ ] Lint clean: <paste lint output>
- [ ] Access control verified: <test name + result or "N/A: no DB rows touched">

### Level 2 — Quality
- [ ] 5 data states: <how each is handled>
- [ ] WCAG 2.1 AA: <evidence>
- [ ] No owner-specific content: confirmed

### Level 3 — Critic review
**Moat:** <one paragraph — does this differentiate us from COMPETITOR_A / COMPETITOR_B?>

**Objection 1:** <text>
→ **Rebuttal:** <text>
→ **Verdict: REBUTTED** *(or)* **FIXED — <what changed and re-tested>**

**Objection 2:** <text>
→ **Rebuttal:** <text>
→ **Verdict: REBUTTED** *(or)* **FIXED — <what changed and re-tested>**

**Objection 3:** <text>
→ **Rebuttal:** <text>
→ **Verdict: REBUTTED** *(or)* **FIXED — <what changed and re-tested>**
PRBODY
)"
```

---

## STEP 10 — HANDOFF

1. `gh issue edit $ISSUE --repo YOUR_ORG/YOUR_REPO --remove-label status:in-progress --add-label status:in-review`
2. Leave a comment on the issue with the PR URL.

**DO NOT MERGE YOUR OWN PR.** The supervisor is the only person who merges.

---

## BLOCK HANDLING

If you hit a decision you cannot resolve — missing requirements, conflicting constraints,
supervisor-only knowledge:

1. `gh issue create --repo YOUR_ORG/YOUR_REPO --template decision_needed` — title: `BLOCKED: #$ISSUE — <what you need>`. Link back to `#$ISSUE`.
2. On issue `$ISSUE`:
   - `gh issue edit $ISSUE --repo YOUR_ORG/YOUR_REPO --remove-label status:in-progress --add-label status:blocked`
   - Comment: `Blocked waiting on #<new_issue>. Need: <exact question>.`
3. Stop.

---

## HARD RULES

- **Supervisor message received mid-session**: stop immediately. Run:
  `gh issue edit $ISSUE --repo YOUR_ORG/YOUR_REPO --remove-label status:in-progress --add-label status:ready`
  Then print `[session] Supervisor interrupt — stopping cleanly.` and stop.
- Never merge your own PR.
- Never edit `.claude/rules/role-defaults.md` or `.claude/prompts/worker.md`.
- Never commit directly to `main`.
- Never hardcode values that belong in a user settings or config table.
- If any §B.4 OCD Level 1 item cannot pass: BLOCK, do not ship.
````

---

## Appendix — Verification Checklist

- [ ] `docs/PRODUCT_BRIEF.md` — all 6 mission fields filled (no placeholders)
- [ ] `docs/research/FINAL_REPORT.md` — claims cite sources; "invented nothing" validated
- [ ] `docs/decisions/0001-stack-<name>.md` — ADR exists and is Accepted
- [ ] `.claude/rules/role-defaults.md` — DOMAIN-SPECIFIC block filled in (no angle-bracket tokens)
- [ ] All `docs/` subdirectories with README files
- [ ] `CLAUDE.md` and `AGENTS.md` at repo root — real content, no placeholder strings
- [ ] `.editorconfig`, `.prettierrc`, `.gitignore`, `.nvmrc` (or equivalent)
- [ ] `.husky/pre-commit` and `.husky/pre-push`
- [ ] `.env.local.example` documents all required env vars
- [ ] `scripts/setup-labels.sh` run — `gh label list --repo YOUR_ORG/YOUR_REPO` shows all labels
- [ ] All 5 issue templates in `.github/ISSUE_TEMPLATE/`
- [ ] `.github/pull_request_template.md`
- [ ] All CI workflows: `ci.yml`, `security.yml`, `a11y.yml`, `intake-validate.yml`, `sla-monitor.yml`, `stale-verify.yml`, `cross-repo-guard.yml`
- [ ] `.claude/prompts/worker.md` — exists with correct `YOUR_ORG/YOUR_REPO`; trigger test: open a session, say "Work the next ready issue", confirm Claude picks an issue, branches, and follows the protocol
- [ ] `docs/SUPERVISOR_TODO.md` — real tier items, not template placeholders
- [ ] Projects v2 board created and linked
- [ ] `PROJECTS_TOKEN` secret added to repo
- [ ] `scripts/setup-board-states.sh` run and `.github/board-ids.env` committed

**Spot-check portability:**

```bash
mkdir /tmp/test-solo && cd /tmp/test-solo && git init
# In a Claude Code session:
# "Read /path/to/BUILD_PLAYBOOK_SOLO.md and bootstrap this empty directory.
#  Stop after section 5 so I can audit."
```
