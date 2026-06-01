# 02 — Competitor Feature Matrix

> Research date: 2026-05-22. Based on competitor profiles in `01_competitor_discovery.md`.
> See also `02_competitor_feature_matrix.csv` for spreadsheet-friendly version.
> Key: ✅ Full ⚠️ Partial/weak ❌ Absent

---

## Feature Matrix

| Feature                                        | PP  | AIPRM | FG  | PH  | PB  | Pmet | PL  | PHb | Pimz |  PKit  | PGenie | Palaxy | **PromptPilot** |
| ---------------------------------------------- | :-: | :---: | :-: | :-: | :-: | :--: | :-: | :-: | :--: | :----: | :----: | :----: | :-------------: |
| **Prompt improvement / rewriting**             | ✅  |  ⚠️   | ❌  | ❌  | ❌  |  ✅  | ⚠️  | ❌  |  ✅  |   ✅   |   ✅   |   ✅   |       ✅        |
| **Multi-LLM target support**                   | ✅  |  ⚠️   | ✅  | ⚠️  | ✅  |  ✅  | ✅  | ✅  |  ✅  |   ✅   |   ⚠️   |   ✅   |       ✅        |
| **Multi-domain (text + image + video + code)** | ⚠️  |  ⚠️   | ⚠️  | ⚠️  | ✅  |  ✅  | ❌  | ❌  |  ❌  |   ⚠️   |   ❌   |   ⚠️   |       ✅        |
| **Mobile app (iOS/Android native or PWA)**     | ❌  |  ❌   | ❌  | ❌  | ❌  |  ❌  | ❌  | ❌  |  ❌  | ⚠️ iOS |   ❌   |   ❌   |       ✅        |
| **Prompt history / version tracking**          | ❌  |  ⚠️   | ❌  | ❌  | ❌  |  ✅  | ✅  | ✅  |  ⚠️  |   ⚠️   |   ⚠️   |   ❌   |       ✅        |
| **One-click copy to clipboard**                | ✅  |  ✅   | ✅  | ✅  | ✅  |  ❌  | ❌  | ✅  |  ✅  |   ✅   |   ✅   |   ✅   |       ✅        |
| **No prompt-engineering knowledge required**   | ⚠️  |  ❌   | ❌  | ❌  | ❌  |  ❌  | ❌  | ❌  |  ✅  |   ✅   |   ⚠️   |   ✅   |       ✅        |
| **No setup / no user API keys required**       | ✅  |  ✅   | ✅  | ✅  | ✅  |  ❌  | ❌  | ✅  |  ✅  |   ✅   |   ✅   |   ✅   |       ✅        |
| **Meaningful free tier**                       | ❌  |  ⚠️   | ✅  | ✅  | ✅  |  ✅  | ✅  | ✅  |  ⚠️  |   ✅   |   ❌   |   ✅   |       ✅        |
| **Prompt templates library**                   | ❌  |  ✅   | ✅  | ✅  | ✅  |  ❌  | ❌  | ✅  |  ✅  |   ✅   |   ✅   |   ❌   |       ✅        |
| **In-app rating / feedback loop**              | ❌  |  ✅   | ✅  | ✅  | ✅  |  ✅  | ✅  | ❌  |  ❌  |   ❌   |   ✅   |   ❌   |       ✅        |
| **Progress tracking / gamification**           | ❌  |  ❌   | ⚠️  | ❌  | ❌  |  ❌  | ❌  | ❌  |  ❌  |   ❌   |   ❌   |   ❌   |       ✅        |
| **Personalisation (learns from user history)** | ❌  |  ❌   | ⚠️  | ❌  | ❌  |  ❌  | ❌  | ❌  |  ⚠️  |   ❌   |   ⚠️   |   ❌   |       ✅        |
| **Built-in AI model (no user API key)**        | ✅  |  ✅   | ✅  | ✅  | ✅  |  ❌  | ❌  | ✅  |  ✅  |   ✅   |   ✅   |   ✅   |       ✅        |
| **Works offline / PWA installable**            | ❌  |  ❌   | ❌  | ❌  | ❌  |  ❌  | ❌  | ❌  |  ❌  |   ⚠️   |   ❌   |   ❌   |       ✅        |

**Column key:**
PP = PromptPerfect, AIPRM = AIPRM, FG = FlowGPT, PH = PromptHero, PB = PromptBase,
Pmet = Promptmetheus, PL = PromptLayer, PHb = PromptHub, Pimz = Promptimize AI,
PKit = PromptKit iOS, PGenie = Prompt Genie, Palaxy = Palaxy

---

## Whitespace Analysis — Gaps Universal Across All 12 Competitors

### Gap 1 — Mobile-first prompt improvement (HIGH impact)

No well-adopted iOS + Android prompt-improvement app exists at any meaningful scale. PromptKit
has iOS with 21 ratings. Every other credible competitor is web-only or Chrome-extension-only.
A PWA + Capacitor native shell is a completely unoccupied position.
**PromptPilot advantage:** Already built. PWA + Capacitor iOS + Android.

### Gap 2 — Progress tracking and gamification (HIGH impact)

Zero competitors track a user's prompt-quality improvement journey, show skill growth over time,
or use retention mechanics like streaks. FlowGPT has a community leaderboard for prompt
popularity — not personal skill. This is PromptPilot's clearest open whitespace.
**PromptPilot advantage:** Progress tracker already exists in server.js (`/api/rate` endpoint).

### Gap 3 — Adaptive personalisation from usage history (HIGH impact)

No competitor adapts its rewriting suggestions based on a specific user's domain, feedback
history, or past prompt patterns. FlowGPT has session-level AI memory (paid). Promptimize
has custom variables. But compounding improvement over time — the tool gets better for _you_
specifically — is completely absent.
**PromptPilot advantage:** Addressable with `user_id`-scoped feedback data already captured.

### Gap 4 — Truly zero-skill consumer entry point (HIGH impact)

Promptmetheus, PromptLayer, PromptHub assume the user understands prompt engineering.
PromptPerfect/Promptimize improve prompts but still require users to know they need improvement.
A tool framed as "just paste what you were going to type, get something dramatically better,
understand why" — for a non-technical everyday user — has no well-resourced owner.
**PromptPilot advantage:** No API keys, no setup, mobile-first, designed for non-technical use.

### Gap 5 — Feedback-loop-driven improvement at the consumer level (MEDIUM-HIGH impact)

Developer tools (PromptLayer, Promptmetheus) have structured evaluation frameworks for engineers.
No consumer-facing tool has a lightweight post-output rating loop that feeds back into making
the next improvement better for that specific user.
**PromptPilot advantage:** `/api/rate` already built; needs to close the feedback-to-personalisation loop.
