# 05 — Problem–Solution Fit

> Research date: 2026-05-22.
> For each pain pattern (C01–C16), assesses: is this gap addressed by existing tools,
> or is it open whitespace that PromptPilot can own?
> Rating: GAP (no tool solves it), PARTIAL (weak/incomplete solution exists), SOLVED (well-covered)

---

## Summary Table

| Pain ID | Pain Name                           | Best Existing Solution                           | Gap Rating               | PromptPilot Opportunity                                                                                          |
| ------- | ----------------------------------- | ------------------------------------------------ | ------------------------ | ---------------------------------------------------------------------------------------------------------------- |
| C01     | Generic templates                   | AIPRM (5,400 templates, limited personalisation) | PARTIAL                  | Dynamically generated improvements vs static templates                                                           |
| C02     | Viral prompts fail in reality       | None — this is a category-level trust problem    | GAP                      | Contextual improvement tuned to user's actual task/voice                                                         |
| C03     | Poor library quality control        | PromptLayer/Promptmetheus (dev-only eval)        | GAP (consumer)           | AI-generated improvement with no human-quality variance                                                          |
| C04     | Billing traps                       | N/A — this is a trust/ethics gap                 | GAP                      | Transparent subscription; no-friction cancellation; money-back guarantee                                         |
| C05     | Free tier functionally useless      | FlowGPT/PromptHub (broad free tier)              | PARTIAL                  | Meaningful free tier with real improvements (not 10/month)                                                       |
| C06     | Output sounds like AI               | None — personalisation is absent everywhere      | GAP                      | User-voice-aware improvement that adapts over sessions                                                           |
| C07     | AI sycophancy                       | Grok (honest mode); Claude                       | PARTIAL (platform level) | Honest prompt diagnosis: "your prompt will produce a yes-man answer"                                             |
| C08     | AI over-caution                     | None consistently — platform-level issue         | GAP (prompt layer)       | Framing prompts to get direct, specific answers not hedged responses                                             |
| C09     | Prompts break after model updates   | None — acknowledged as unsolved                  | GAP                      | Model-agnostic structural improvement (task + context + constraint framing) that is less model-version-sensitive |
| C10     | AI forgets context between sessions | ChatGPT memory (limited); Perplexity memory      | PARTIAL                  | Session-persistent user context embedded in improved prompts automatically                                       |
| C11     | UX overwhelming                     | Promptimize AI (inline, simple)                  | PARTIAL                  | Single-action UX: paste → improve → copy                                                                         |
| C12     | Optimization latency                | Promptimize AI (inline, faster)                  | PARTIAL                  | Sub-3-second improvement target; async with streaming response                                                   |
| C13     | Too expensive                       | FlowGPT free tier; PromptHub free tier           | PARTIAL                  | Affordable pricing ($7–12/mo) with meaningful free tier                                                          |
| C14     | Tools don't explain improvement     | None — all black-box                             | GAP                      | Improvement explanation: show what changed and why                                                               |
| C15     | Platform lock-in                    | PromptBase (multi-model prompts)                 | PARTIAL                  | LLM-agnostic improvements that work across ChatGPT/Gemini/Claude/Midjourney                                      |
| C16     | Product abandonment                 | N/A — trust gap                                  | GAP                      | Solo-funded; commitment to no AppSumo lifetime deals; clear status page                                          |

---

## High-Priority Open Gaps (PromptPilot's Most Defensible Territory)

### GAP-A — Contextual + Voice-Aware Improvement (C02, C06, C10)

**Problem:** No tool personalises prompt improvement to a specific user's voice, domain, or
project context. Every tool rewrites prompts the same way for every user. Users who want AI to
"sound like me" have no solution in the prompt-improvement category.

**Why competitors haven't solved it:**

- Template libraries (AIPRM, FlowGPT) are inherently impersonal — designed for the median user
- Optimizer tools (PromptPerfect, Promptimize) are stateless — they have no memory of your style
- Developer tools (PromptLayer, Promptmetheus) focus on production apps, not individual voice

**PromptPilot solution path:**

- Capture user domain, tone preference, and project context at onboarding
- Feed this context into the improvement prompt alongside the user's raw input
- Use `/api/rate` feedback over time to refine what "good" means for this user specifically
- Medium-term: build a lightweight user-voice profile from their prompt history

**Moat potential:** HIGH — network effects from user data; compounding advantage over time

---

### GAP-B — Mobile-First Zero-Friction Entry (C11, C12, C05)

**Problem:** Every credible competitor is web-only or Chrome-extension-only. The only iOS app
(PromptKit) has 21 ratings. There is no well-resourced, well-designed mobile prompt-improvement
app on iOS + Android that works without setup or API keys.

**Why competitors haven't solved it:**

- Browser extensions are the path of least resistance for desktop-first teams
- Native app development requires Capacitor/React Native expertise most web-tool teams lack
- The consumer mobile segment is not the ICP of any developer-focused competitor
- PromptPerfect/AIPRM are focused on the power-user/agency segment, not mobile consumers

**PromptPilot solution path:**

- Already built: PWA + Capacitor iOS + Android
- PWA installable on Android and iOS home screen without App Store required (day-one reach)
- Native Capacitor shell enables App Store and Google Play distribution
- Design priority: single-screen, single-action UX at 360px first

**Moat potential:** HIGH — first-mover advantage in mobile; distribution channel competitors lack

---

### GAP-C — Trust, Transparency, and Fair Billing (C04, C13, C16)

**Problem:** The prompt-tool category has a significant trust problem. AIPRM has documented
billing-trap complaints. PromptEngine and PromptBox are abandoned AppSumo deals. PromptPerfect
denies refunds. The category is disproportionately associated with hostile monetisation. A
credible alternative that competes on trust is differentiating.

**Why competitors haven't solved it:**

- Category leaders (AIPRM) grew fast via aggressive growth tactics; reputation is baked in
- AppSumo lifecycle tools have misaligned incentives (lifetime deal → abandon)
- There is no "trust leader" in the prompt-tool consumer category

**PromptPilot solution path:**

- No lifetime deals. No AppSumo.
- Clear, accessible cancellation (one click, immediate, no gotchas)
- Money-back guarantee for the first billing period
- Public status page
- "What we will NEVER do" section in PRODUCT_BRIEF.md already drafted

**Moat potential:** MEDIUM — trust is eroded slowly but built fast when the category norm is low

---

### GAP-D — Improvement Explanation / Skill-Building (C14)

**Problem:** All current prompt-improvement tools are black boxes. Users receive a better prompt
but learn nothing about why it is better. This creates dependency rather than skill, which is
a long-term churn driver once users feel they are not growing.

**Why competitors haven't solved it:**

- Explanation adds latency and complexity to the UX
- Most tools are focused on throughput, not education
- Developer tools (Promptmetheus) do have structured guidance but are inaccessible to consumers

**PromptPilot solution path:**

- Display a 2–3 sentence plain-English "What changed and why" alongside the improved prompt
- This uses the same LLM call (append explanation request to improvement prompt) at minimal extra cost
- Optional — collapsible — so power users can skip it, new users benefit

**Moat potential:** MEDIUM — differentiating but copyable; combined with personalisation
creates a stronger moat

---

## Pains That Are Partially or Fully Solved (Lower Priority)

- **C01 (Generic templates):** AIPRM's library solves the blank-page problem for SEO/marketing.
  PromptPilot's angle is dynamic improvement vs static templates — a different product model.

- **C07/C08 (Sycophancy/over-caution):** Platform-level OpenAI/Anthropic issue; a prompt
  optimizer can partially address this by framing prompts more directly ("give a harsh critique
  of X, do not soften your feedback") — but PromptPilot cannot fully solve it since it does not
  control the underlying model.

- **C09 (Prompts break after updates):** PromptPilot's structural approach (task + context +
  constraint framing rather than magic-phrase injection) is less model-version-sensitive. But
  this is a secondary benefit, not a primary pitch.

- **C15 (Platform lock-in):** PromptPilot already supports multi-domain improvement
  (`/api/generate`, `/api/adapt`, `/api/translate`) and targets all major AI tools.
