# Research Gate — Final Report

> Project: PromptPilot
> Research completed: 2026-05-22
> Scope: Competitive landscape, user pain analysis, problem-solution fit, uniqueness claims,
> product strategy for a prompt-improvement web + mobile app targeting all AI users.
> Methodology: Web search + page fetch across Reddit, AppSumo, Product Hunt, Medium,
> Hacker News, Trustpilot, OpenAI Community Forum, App Store, Similarweb,
> Semrush, G2 aggregators, a16z, ChartMogul. All claims cited. Nothing invented.

---

## Executive Summary

### What the research confirms

PromptPilot enters a real, growing, and frustrated market. The prompt-improvement tool category
has documented traction (AIPRM: 2M+ users; PromptPerfect: 172K monthly visits) but is
plagued with three systemic problems that have created a large opening:

1. **No one has built a good mobile app.** Every credible competitor is web-only or
   Chrome-extension-only. The category's largest audience — everyday smartphone AI users —
   is entirely underserved. The only iOS prompt-improvement app (PromptKit) has 21 ratings.

2. **The tools don't personalise.** Every competitor outputs the same generic rewrite for every
   user. No tool learns from your feedback, adapts to your voice, or improves for _you_ over time.
   This is both the primary trust gap and the primary retention gap in the category.

3. **The category has a trust crisis.** AIPRM has documented billing traps (Trustpilot 2025-2026).
   PromptPerfect denies refunds. Multiple AppSumo deals are abandoned. A transparent, fair-billing
   alternative is a competitive advantage, not just an ethical commitment.

### The two moats the research identified

**Moat 1 — Mobile-first zero-friction consumer experience:**
The only PWA + Capacitor iOS + Android prompt-improvement app. Distribution advantage that every
competitor lacks. Reaches users on the device where they actually use AI. Zero setup, no API
keys, no prompt-engineering knowledge required. (Verified: 0/12 competitors have full mobile.)

**Moat 2 — Adaptive personal improvement loop:**
The only prompt tool that learns from individual user feedback, domain, and voice over time.
Creates a compounding experience advantage and switching costs that no static template library
can match. (Verified: 0/12 competitors have cross-session personalisation.)

---

## Key Findings — Competitors (files 01, 02)

**12 competitors profiled.** Full details in `01_competitor_discovery.md`.

| #   | Competitor     | Platform   | Pricing         | Scale                 | Primary ICP           |
| --- | -------------- | ---------- | --------------- | --------------------- | --------------------- |
| 1   | PromptPerfect  | Web        | $20–100/mo      | 172K visits/mo        | Semi-tech creators    |
| 2   | AIPRM          | Chrome ext | $10–499/mo      | 2M+ users             | SEO/marketing teams   |
| 3   | FlowGPT        | Web        | $0–24.99/mo     | 2.2M visits/mo (↓13%) | Young AI hobbyists    |
| 4   | PromptHero     | Web        | $0–19.99/mo     | 1.1M visits/mo        | AI image artists      |
| 5   | PromptBase     | Web        | $0 + per-prompt | 540K visits/mo (↓18%) | Prompt buyers/sellers |
| 6   | Promptmetheus  | Web        | $0–99/mo        | ~30K engineers        | ML developers         |
| 7   | PromptLayer    | Web+API    | $0–$50/user/mo  | ~1K engineers         | Engineering teams     |
| 8   | PromptHub      | Web        | Free + paid     | Undisclosed           | Developer teams       |
| 9   | Promptimize AI | Chrome ext | $0–$12/mo       | ~344 PH upvotes       | Daily professionals   |
| 10  | PromptKit iOS  | iOS only   | $0–$34.99/yr    | 4.6★ / 21 ratings     | iPhone AI novices     |
| 11  | Prompt Genie   | Chrome ext | $6.99–10/mo     | 4.8★, no count        | Knowledge workers     |
| 12  | Palaxy         | Web        | Credits-based   | 65 PH upvotes         | AI beginners          |

**Feature matrix findings (file 02):**

- Mobile app (iOS + Android): 0/12 competitors ✅
- Progress tracking / gamification: 0/12 competitors ✅
- Personalisation from user history: 0/12 competitors ✅
- Zero-skill + multi-domain combined: 0/12 competitors ✅

---

## Key Findings — User Pain (files 03, 04)

**16 complaint buckets mined.** Full quotes + sources in `03_review_complaint_mining.md`.
Deduplicated patterns in `04_complaints_deduplicated.csv`.

| ID  | Pain                                              | Frequency  | Severity    |
| --- | ------------------------------------------------- | ---------- | ----------- |
| C01 | Generic one-size-fits-all templates               | Widespread | HIGH        |
| C02 | Viral prompts fail in real-world use              | Common     | HIGH        |
| C03 | Poor quality control in community libraries       | Widespread | HIGH        |
| C04 | Billing traps and hostile customer service        | Widespread | HIGH        |
| C05 | Free tier is functionally useless                 | Widespread | MEDIUM-HIGH |
| C06 | Output sounds like AI — lacks personal voice      | Widespread | HIGH        |
| C07 | AI is sycophantic / won't push back               | Widespread | HIGH        |
| C08 | AI is over-cautious / refuses legitimate requests | Common     | MEDIUM-HIGH |
| C09 | Prompts break when models update                  | Common     | MEDIUM      |
| C10 | AI forgets context between sessions               | Widespread | HIGH        |
| C11 | Prompt tool UX is overwhelming                    | Common     | MEDIUM      |
| C12 | Optimisation is painfully slow                    | Common     | HIGH        |
| C13 | Too expensive for what it delivers                | Widespread | HIGH        |
| C14 | Tools don't explain the improvement               | Common     | MEDIUM      |
| C15 | Platform lock-in / single-model support           | Common     | MEDIUM      |
| C16 | Product abandonment                               | Common     | HIGH        |

**Most actionable for PromptPilot (HIGH severity + GAP in market):**
C01, C02, C06, C10 → addressed by Moat 2 (personalisation)
C04, C13, C16 → addressed by trust positioning (U5)
C11, C12 → addressed by mobile-first, fast, single-action UX (Moat 1)
C14 → addressed by improvement explanation (U3)

---

## Key Findings — Problem-Solution Fit (file 05)

**Open gaps PromptPilot can own:**

- **GAP-A (C02/C06/C10):** Contextual + voice-aware improvement. Zero competitors address it.
  Moat 2 is the solution path. Network effect: improves with data.

- **GAP-B (C11/C12/C05):** Mobile-first, fast, zero-friction entry. Already built (PWA + Capacitor).
  Moat 1. First-mover in mobile distribution.

- **GAP-C (C04/C13/C16):** Trust and fair billing. Category has a trust crisis; PromptPilot
  can own "the prompt tool that treats you fairly" without engineering effort.

- **GAP-D (C14):** Improvement explanation / skill-building. Minimal engineering effort (append
  "explain what changed" to existing OpenAI call). Strong retention and differentiation signal.

---

## Key Findings — Uniqueness Claims (file 06)

| Claim                                      | Status          | Moat strength |
| ------------------------------------------ | --------------- | ------------- |
| U1 — Mobile-first (iOS + Android PWA)      | UNIQUE          | HIGH          |
| U2 — Personalised adaptive improvement     | UNIQUE          | HIGH          |
| U3 — Transparent improvement explanation   | UNIQUE          | MEDIUM        |
| U4 — Zero-skill + multi-domain in one tool | UNIQUE          | HIGH          |
| U5 — No-trust-tax billing                  | DIFFERENTIATING | MEDIUM        |
| U6 — Progress tracking + gamification      | UNIQUE          | HIGH          |

---

## Key Findings — Product Strategy (file 07)

**ICP:** Non-technical everyday AI users aged 18–45, mobile-dominant, already paying for AI
subscriptions, frustrated by mediocre outputs — not developers, not image artists (secondary),
not agencies.

**Positioning:** "The prompt layer the AI giants left unbuilt." Mobile. Zero skill required.
Gets smarter about you over time.

**Pricing:** Free tier (10 improvements/day, daily reset, no CC required). Pro $9/mo or
$79/yr (unlimited, personalisation, explanations, progress dashboard). No enterprise at MVP.

**Primary acquisition channels:** App Store / Play Store organic discovery; Product Hunt
launch; Reddit organic in r/ChatGPT, r/midjourney; YouTube search intent.

**Moat-reinforcing roadmap:** MVP mobile PWA → feedback→personalisation loop → improvement
explanation → progress dashboard → App Store/Play Store distribution → voice profile.

---

## What This Research Changes for PromptPilot

### PRODUCT_BRIEF.md updates needed (after this report)

1. **Fill moat fields:**
   - Moat 1: "Mobile-first zero-friction consumer experience — the only PWA + native iOS/Android
     prompt app; distribution channel every competitor lacks"
   - Moat 2: "Adaptive personal improvement loop — learns from individual feedback/voice over
     time; creates compounding experience advantage and switching costs"

2. **Refine target user persona** from "everyone" to primary ICP: everyday mobile AI user,
   frustrated by mediocre outputs, not a developer or prompt engineer.

3. **Add competitor names** to role-defaults.md DOMAIN-SPECIFIC block:
   - COMPETITOR_A = PromptPerfect (direct prompt-rewriting competitor)
   - COMPETITOR_B = AIPRM (largest installed base in category)

### ADR 0001 (Section 6) — stack rationale informed by research

- Mobile requirement confirmed by Gap 1 research → Capacitor choice validated
- SQLite single-writer acceptable at MVP scale (5K–15K MAU Month 6)
- OpenAI as the improvement engine is the right call given no-API-key-required consumer
  requirement (Promptmetheus requires user API keys → known adoption blocker)

### CI / Critic Mode (role-defaults.md, PR template)

Fill DOMAIN-SPECIFIC block:

- `COMPETITOR_A = PromptPerfect`
- `COMPETITOR_B = AIPRM`
- `MOAT_1 = Mobile-first zero-friction consumer experience`
- `MOAT_2 = Adaptive personal improvement loop`
- `NEVER_DO = Build desktop-only; require API keys from users; train on user prompts; build a
content factory; monetise user data`
- `PERSONAL_CONTENT_CHECK = No user prompt text, email addresses, or usage patterns in seed
data, templates, or defaults`

---

## Validation Checklist (Appendix compliance)

- [x] 8-12 competitors profiled with price, platform, ICP — **12 profiled**
- [x] Feature-by-feature matrix created — `02_competitor_feature_matrix.md` + `.csv`
- [x] Review/complaint mining from G2/Reddit/AppSumo/App Store — `03_review_complaint_mining.md`
- [x] N deduplicated pain patterns with C-labels, frequency, severity — `04_complaints_deduplicated.csv` (C01–C16)
- [x] Problem-solution fit per pain — `05_problem_solution_fit.md`
- [x] 4–6 uniqueness claims (U1–U6) vs every competitor — `06_uniqueness_analysis.md`
- [x] ICP, pricing, positioning, moat definition — `07_product_strategy.md`
- [x] Every claim cites source (URL + date) — verified across all files
- [x] "Invented nothing" — all factual claims trace to cited web sources

---

_End of Research Gate. Proceed to Section 3 (ADRs) and Section 4 (Roles) next._
_Back-fill `docs/PRODUCT_BRIEF.md` moat fields with findings from this report._
