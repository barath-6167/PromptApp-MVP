# 07 — Product Strategy

> Research date: 2026-05-22.
> Synthesises: ICP, pricing, positioning, moat definition, acquisition strategy.
> All quantitative claims cite source from research files 01–06.

---

## Ideal Customer Profile (ICP)

### Primary ICP — "The Frustrated Everyday AI User"

**Who they are:**

- 18–45 years old; uses AI tools (ChatGPT, Gemini, Midjourney, Claude) regularly — 3–7×/week
- Mobile-dominant: reaches for their phone first, not a laptop
- Not a developer or prompt engineer; has never read a prompt engineering guide
- Spans roles: students, content creators, marketers, professionals, image/video creators
- Pays for at least one AI subscription already (ChatGPT Plus, Gemini Advanced, Midjourney)

**The moment of pain:**
They paste something into ChatGPT, get a mediocre or generic response, and don't know why.
They've tried to "write a better prompt" but don't know what that means concretely. They've
seen "prompt engineering" content on YouTube or Twitter but find it overwhelming and
jargon-heavy. They just want better AI results — instantly, without becoming an expert.

**What they want from a tool:**

1. Paste what they were going to type anyway → get something dramatically better → copy it
2. No setup. No API keys. No learning curve.
3. Works on their phone (this is where they use AI)
4. Affordable (they already pay for AI subscriptions — the bar for another tool is low if it
   demonstrably improves their AI experience)

**What they do NOT want:**

- A library of templates to browse (they don't know which one to pick)
- A developer IDE (overwhelming)
- A Chrome extension that only works on desktop
- To be asked for an API key
- To pay $20+/month before they've experienced value

### Secondary ICP — "The Multi-Platform AI Power User"

- Developer, designer, or marketer who uses 3+ AI tools regularly
- Writes prompts for Midjourney images, Claude documents, and ChatGPT code in the same day
- Pain: maintaining separate mental models for each platform's prompt conventions
- Value: one tool that understands all platforms and unifies the improvement workflow

---

## Positioning Statement

**For** everyday people who use AI tools and get mediocre results,
**PromptPilot** is the prompt improvement layer that the AI giants left unbuilt.
**Unlike** AIPRM (desktop Chrome extension for marketers), PromptPerfect ($20+/mo, no free tier,
10-20s latency), and FlowGPT (entertainment-skewed community library),
**PromptPilot** works on your phone, requires zero prompt-engineering knowledge, gets smarter
about _your_ voice and style over time, and explains every improvement in plain English.

---

## Two Moats

### Moat 1 — Mobile-First Zero-Friction Consumer Experience

**What it is:** PromptPilot is the only prompt-improvement app with a full PWA + Capacitor
iOS + Android presence — reaching users on the device where they actually use AI (phone), with
zero setup, no API keys, no prompt-engineering knowledge required.

**Why no competitor closes the loop:** Every credible competitor is web-only (PromptPerfect,
PromptBase) or Chrome-extension-only (AIPRM, Promptimize, Prompt Genie). The only iOS app
with enhancement features (PromptKit) has 21 ratings and no Android equivalent. Building a
good mobile product requires different design priorities (360px-first, tap-friendly, offline
capable), a separate distribution investment (App Store/Play Store), and Capacitor/native
expertise — a combination no existing competitor has invested in.

**Network effect:** App Store + Google Play distribution creates organic discovery that web-only
tools cannot access. Once PromptPilot is the highest-rated prompt tool in the App Store
category, that position is difficult and slow for competitors to dislodge.

Source verification: see `02_competitor_feature_matrix.md` — 0/12 competitors have full mobile.

### Moat 2 — Adaptive Personal Improvement Loop

**What it is:** PromptPilot is the only prompt tool that learns from a specific user's feedback,
domain preferences, and prompt history to produce progressively more personalised improvements —
creating a compounding experience advantage that gets stronger with use.

**Why no competitor closes the loop:** Template libraries (AIPRM, FlowGPT) are inherently
impersonal — designed for the median user. Optimizer tools (PromptPerfect, Promptimize) are
stateless — each session rewrites independently with no memory. Developer tools (PromptLayer,
Promptmetheus) have structured evaluation but for production apps, not individual voice
learning. No competitor has invested in closing the rate→personalise feedback loop for a
consumer audience.

**Switching cost:** As a user's prompt history and feedback accumulates in PromptPilot, the tool
becomes demonstrably better at producing prompts that work _for them specifically_. This creates
a switching cost that a stateless competitor cannot match — leaving PromptPilot requires
starting over from scratch.

Source verification: see `06_uniqueness_analysis.md` U2 — verified absent across all 12.

---

## Pricing Strategy

### Recommended Structure

**Free tier (permanent — not a trial):**

- 10 prompt improvements/day (resets daily — feels generous vs PromptPerfect's 10/month)
- Full multi-domain access (text, image, video, code prompts)
- Prompt history (last 30 days)
- Mobile + web
- No credit card required

**Rationale:** The free tier is the primary acquisition channel. PromptPerfect's failure to
offer a meaningful free tier ($20/mo immediately) is cited as a key conversion blocker.
AIPRM's free tier is limited to 2 private prompts. A daily-reset model (not monthly) makes
the free experience feel generous while still converting heavy users.

**Pro — $9/month (annual: $79/year ≈ $6.58/mo):**

- Unlimited daily improvements
- Full personalisation profile (voice learning from feedback history)
- Improvement explanations ("what changed and why")
- Extended prompt history (unlimited)
- Priority speed (faster model)
- Progress dashboard and streaks

**Rationale:**

- Sits between Promptimize AI ($12/mo) and PromptKit iOS ($5.99/mo)
- Annual option at $79 matches the PromptKit annual price and undercuts PromptPerfect ($240/yr)
  significantly — "5x cheaper than PromptPerfect, actually on your phone" is a clear pitch
- Personalisation and explanations are Pro-only to drive upgrade; free tier builds trust first

**No premium/enterprise tier at MVP.** Revisit at 1,000+ paid subscribers.

### Comparable pricing benchmarks (from research):

- PromptPerfect: $20/mo Standard, $100/mo Premium — Source: Jina AI blog (Mar 2024)
- AIPRM: $10–33/mo — Source: aiprm.com/pricing (2025)
- Promptimize AI: $12/mo Pro — Source: saasworthy.com (Sep 2025)
- PromptKit iOS: $5.99/mo or $34.99/yr — Source: App Store (2025)
- Prompt Genie: ~$6.99–10/mo — Source: Peter Claridge review (2026)

---

## Acquisition Strategy

### Channel 1 — App Store / Google Play (primary long-term)

Search queries: "AI prompt helper," "ChatGPT prompt tool," "Midjourney prompt generator"

- Requires Capacitor native shell (already built)
- ASO (App Store Optimisation): keyword-rich description, screenshot-first demo UX
- No competing prompt-improvement apps in top App Store results = low CAC initially
- PromptKit's 4.6★ with 21 ratings = the bar to clear is low

### Channel 2 — Product Hunt launch

- PromptPilot as a mobile-first prompt tool is a natural Product Hunt story
- Target: Top Product of the Day (reference: Promptimize hit #2 with 344 upvotes, Feb 2025)
- Prepare: demo video (Remotion project already in repo), landing page at public-web/, launch
  post highlighting mobile + personalisation as the unique angle

### Channel 3 — Reddit organic (r/ChatGPT, r/midjourney, r/StableDiffusion, r/AItools)

- Share honest "I was frustrated with X, here is what I built" story post
- Answer complaint threads in C01/C06/C10 buckets with PromptPilot as a legitimate solution
- Subreddits with documented AI-frustration activity: r/ChatGPT (4.5M members), r/midjourney
  (1.2M members), r/AItools (growing rapidly)

### Channel 4 — YouTube search intent

- "How to write better ChatGPT prompts" — 8.5M views on top result (2024)
- "Midjourney prompt guide" — millions of views, high search intent
- Short-form companion content or sponsorship of educational AI channels

### Channel 5 — Referral / word of mouth

- "Invite a friend, both get 3 days Pro free"
- Built-in share: "I improved my prompt with PromptPilot — here's what changed" shareable card

---

## Moat-Reinforcing Roadmap (Sequencing)

| Phase      | Feature                                                 | Moat it reinforces    |
| ---------- | ------------------------------------------------------- | --------------------- |
| MVP (now)  | PWA + Capacitor iOS/Android, basic improvement          | Moat 1                |
| Month 2–3  | `/api/rate` feedback → personalisation loop             | Moat 2                |
| Month 3–4  | Improvement explanation ("what changed")                | U3 — retention        |
| Month 4–6  | Progress dashboard + streaks                            | U6 — daily habit      |
| Month 6–9  | Voice profile (domain/tone learned from history)        | Moat 2 — compounding  |
| Month 9–12 | App Store + Play Store launch (Capacitor already built) | Moat 1 — distribution |

---

## Success Metrics (Moat-Aligned)

| Metric                 | Target                    | Source                                                    |
| ---------------------- | ------------------------- | --------------------------------------------------------- |
| Day-30 retention       | ≥ 30%                     | Industry threshold for "working" consumer app (a16z 2025) |
| DAU/MAU ratio          | ≥ 25% at M6, ≥ 35% at M12 | ChatGPT = 36%, Gemini = 21% (a16z 2025)                   |
| Free → Pro conversion  | ≥ 3% of MAU               | Consumer AI SaaS median (a16z 2025)                       |
| 6-month paid retention | ≥ 50%                     | ChatGPT Plus = 71%, Claude Pro = 62% (Arcade.dev 2025)    |
| App Store rating       | ≥ 4.5★                    | PromptKit 4.6★ = the bar to clear                         |
| Month-6 MAU            | 5,000–15,000              | Calibrated from AIPRM precedent, solo founder adjustment  |
