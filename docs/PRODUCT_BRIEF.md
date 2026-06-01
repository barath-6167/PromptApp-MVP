# Product Brief

> One-page canonical reference for what we are building.
> Last updated: 2026-05-20.

---

## What we are building

PromptPilot is a web and mobile app that transforms a user's rough AI prompt into an advanced,
LLM-friendly version that is clear, structured, word-for-word detailed, and optimised to produce
strong results across every major AI tool — ChatGPT, Gemini, Claude, Midjourney, Sora, and
beyond. It fills the gap that every major AI platform ignores: the space between what a user
intends and what they actually type. PromptPilot improves the prompt, not the model, so any user
— regardless of technical background — instantly levels up their AI results without learning
prompt engineering. It is the prompt layer the AI giants built no product around.

---

## Target user

**The Frustrated AI User** — anyone who uses one or more AI tools regularly and is consistently
disappointed by mediocre, generic, or off-target outputs. Specifically:

- Treats AI like a search engine (short, vague inputs) and gets shallow results; does not realise
  the prompt is the problem
- Uses AI across domains: writing and productivity (ChatGPT, Gemini), image generation
  (Midjourney, DALL-E, Stable Diffusion, Flux), video, code, or education
- Ranges from students and non-technical creators to developers and marketing professionals; the
  common thread is the AI-output-quality frustration, not technical level
- Has never learned formal prompt engineering and has no intention of doing so — wants the app to
  handle that automatically

**Not for:** users seeking to use AI to deceive, defraud, impersonate, or manipulate others;
organisations requiring air-gapped or on-premise processing without third-party API calls;
users explicitly seeking a full content-generation or ghostwriting service (we improve prompts,
we do not replace the author).

---

## Platform

Web (PWA, served at `/web`) + mobile (iOS and Android via Capacitor native shell + PWA). A single
Express backend serves both surfaces. No native-only features at MVP; the Capacitor shell makes
the web PWA installable and offline-capable on device.

---

## Geography

**MVP:** United States (English, USD pricing, US App Store / Google Play).

**V1 expansion (within 12 months):** English-speaking markets: UK, Canada, Australia, India.
GDPR-compliant EU architecture must be in place before any EU marketing begins — build the data
minimisation and consent layer at MVP even if EU is not a launch market.

**Constraints at launch (non-negotiable):**

1. Apple iOS Guideline 5.1.2(i) (effective Nov 2025): must name the specific LLM provider
   (e.g., "OpenAI GPT-4o") in onboarding and obtain explicit user consent before transmitting
   prompt text. Generic "we use AI" language will trigger App Store rejection.
2. GDPR extraterritorial reach: prompt text submitted by users is personal data under GDPR.
   Deletion-on-request and data minimisation must be implemented before EU users are reachable.
3. CCPA: California users get opt-out and deletion rights from day one.
4. COPPA (updated June 2025): Hard 13+ age gate. No student-segment marketing until full COPPA
   controls are built. Penalty: up to $51,744 per affected child.
5. EU AI Act "minimal risk" tier: prompt-improvement text tools likely qualify. Maintain
   documentation of which models are used and how outputs are generated.

---

## Goal

Own the position: **"The prompt layer the AI giants left unbuilt."**

Specifically: become the default tool a non-technical user reaches for before they paste a prompt
into any AI tool — the equivalent of a spell-checker, but for AI intent. Success looks like users
forming the habit before they type in ChatGPT rather than after they get a bad answer.

---

## Realistic success milestones

_(Calibrated from AIPRM, a16z 2025 benchmarks, and ChartMogul GRR data. Solo founder, no
venture distribution advantage.)_

| Milestone      | MAU       | Paid subscribers   | MRR         | Key signal                   |
| -------------- | --------- | ------------------ | ----------- | ---------------------------- |
| Month 6        | 5K–15K    | 100–300 @ $7–12/mo | $700–$3,600 | Day-30 retention ≥ 30%       |
| Month 12       | 20K–50K   | 500–1,500          | $4K–$18K    | 6-month paid retention ≥ 50% |
| Year 2         | 100K–250K | —                  | $40K–$85K   | 300% YoY MAU; seed-ready     |
| DAU/MAU target | —         | —                  | —           | ≥ 25% at M6, ≥ 35% at M12    |

**The retention warning (critical):** AI consumer apps priced under $50/month have only 23% Gross
Revenue Retention at industry average (ChartMogul 2025). Retention — through habit-forming
features (prompt history, streaks, daily improvement suggestions) — is more important than
acquisition from month 3 onwards.

---

## Two moats (primary differentiators)

_(Filled from Section 2 research — see `docs/research/06_uniqueness_analysis.md` U1 and U2.)_

**Moat 1 — Mobile-first zero-friction consumer experience:** PromptPilot is the only
prompt-improvement app with a full PWA + Capacitor iOS + Android presence — reaching users on
the device where they actually use AI (phone), with zero setup, no API keys, and no
prompt-engineering knowledge required. Every credible competitor is web-only or
Chrome-extension-only. The only iOS app with enhancement features (PromptKit) has 21 ratings
and no Android equivalent. App Store + Play Store distribution creates an organic discovery
channel no web-only competitor can access. (Verified absent: 0/12 competitors have full mobile.
Source: `docs/research/02_competitor_feature_matrix.md`, 2026-05-22.)

**Moat 2 — Adaptive personal improvement loop:** PromptPilot is the only prompt tool that
learns from a specific user's feedback, domain preferences, and prompt history to produce
progressively more personalised improvements — creating a compounding experience advantage and
switching costs that no static template library can match. Every competitor is stateless: they
rewrite every prompt the same way for every user. As PromptPilot's feedback data accumulates,
the tool becomes demonstrably better for each individual user — a moat that deepens with use.
(Verified absent: 0/12 competitors have cross-session personalisation. Source:
`docs/research/06_uniqueness_analysis.md` U2, 2026-05-22.)

---

## Explicitly deferred (not in MVP)

- Prompt versioning / history comparison UI (beyond raw history list)
- Team / collaborative workspaces
- API access for developers
- Custom fine-tuning or model selection by the user
- Built-in image/video generation (we improve the prompt; we do not run the generation)
- Stripe billing / subscription management (infrastructure exists via `nodemailer`; payment
  integration is a Tier 2 pre-launch item per `SUPERVISOR_TODO.md`)
- Enterprise single-tenant or on-premise deployment
- Languages other than English

---

## Explicitly never (out of scope)

1. **Never train on user prompts or outputs.** Inputs belong to users and will never be used to
   improve models — ours or any LLM subprocessor's — without explicit, informed, opt-in consent.
   (Precedent: Notion AI, Jasper, Copy.ai enforce this contractually.)
2. **Never claim ownership of user input or output.** Everything the user writes into PromptPilot
   and everything PromptPilot generates is the user's intellectual property.
3. **Never show one user's prompts or data to any other user.** No cross-user data mixing, ever.
4. **Never sell, rent, or monetise user data.** Revenue is subscriptions only. No ad model, no
   data broker relationships, no analytics resale — now or in any future version.
5. **Never become a full content generator.** PromptPilot improves prompts; it does not write
   essays, generate finished marketing copy, or produce completed work. We assist direction, not
   authorship.
6. **Never use prompt behaviour to profile, target, or manipulate users.** User prompts reveal
   private intent. That signal will never feed advertising, external recommendations, or
   behavioural targeting.
7. **Never facilitate deception, fraud, impersonation, or manipulation.** Prompts designed to
   generate fake reviews, phishing content, impersonation, or scams will be actively blocked.
8. **Never knowingly serve users under 13 without verified parental consent** (2025 COPPA final
   rule, effective June 23 2025 — penalty up to $51,744 per affected child).
9. **Never maintain a permanent production owner-secret backdoor.** The current `/?k=<OWNER_SECRET>`
   bypass is an MVP convenience — it must be removed before any public launch or external user
   can reach the production endpoint. (Tracked as a pre-launch security item.)

---

## Stack

_(Populated after Section 6 — ADR 0001)_

---

## Status (2026-05-20)

~35% complete. Core backend is built and deployed on Fly.io (Express + SQLite, JWT + Firebase
social auth, OpenAI prompt generation, weekly tips scheduler, in-app feedback). Two frontends
exist (PWA mobile + web). Capacitor iOS/Android shells scaffolded. Governance/process scaffold
(playbook sections 1–10) in progress — this is the current work. Not yet launched publicly.

**Done:** auth, prompt generation (`/api/generate`, `/api/diagnose`, `/api/adapt`,
`/api/translate`), rate limiting, security headers, welcome email, feedback capture, weekly
tips scheduler, PWA manifest + service worker, Fly.io deploy, Capacitor setup.

**Blocked on supervisor:** GitHub new repo (Section 8), Projects v2 board (Section 9).

**Next:** Section 2 (competitive research), Section 3 (ADRs), Section 4 (roles), then dev
tooling (husky, eslint, prettier, vitest).

---

## Validation hypotheses (post-launch)

- **H1:** Users who run PromptPilot on a vague prompt and then paste the improved version into
  ChatGPT report a better result within the same session ≥70% of the time.
  Metric: in-app rating of "improved prompt" vs "original prompt" result (the `/api/rate`
  endpoint already exists for this).

- **H2:** Users who improve 3+ prompts in the first 7 days have a 30-day retention rate ≥ 2×
  that of single-session users.
  Metric: cohort analysis of Day-30 return rate segmented by Day-7 prompt count.

---

_Source of truth: this brief synthesises the plan file and research. If those diverge,
plan + research win. Research gate citations are in `docs/research/FINAL_REPORT.md`
(populated after Section 2)._
