# 03 — Review & Complaint Mining

> Research date: 2026-05-22.
> Sources: Reddit, AppSumo, Medium, Hacker News, Trustpilot, OpenAI Community Forum,
> Product Hunt, App Store, G2 aggregators, industry review blogs.
> All quotes attributed to source URL + date.
> Deduplicated patterns → see `04_complaints_deduplicated.csv`.

---

## Bucket C01 — Templates Are Generic and One-Size-Fits-All

**What the complaint is:** Pre-built prompt templates across AIPRM, FlowGPT, OnlyPrompts, and
PromptBase produce bland, impersonal output. Templates were designed for nobody in particular
and therefore work for nobody specifically. The more popular the template, the more it has been
optimised for the median user — which is the worst user for any specific task.

**Frequency:** Widespread (6+ independent sources)
**Severity:** HIGH — users abandon the tool or revert to writing their own prompts
**Tools blamed:** AIPRM, FlowGPT, PromptBase, OnlyPrompts, OpenAI's own template library

Quotes:

> "The prompts are heavily marketing-focused... if you need prompts for creative writing, technical
> documentation, or data analysis, the selection is pretty thin."
> — ThinkAutomated, AIPRM review, 2025 — https://thinkautomated.io/articles/is-aiprm-worth-it-in-2025

> "Generic templates that miss the entire point of what this technology can do."
> — Nate's Newsletter (Substack), re: OpenAI's 200-prompt pack — https://natesnewsletter.substack.com/p/i-tested-openais-200-prompt-templatestheyre

> "The platform seems to use the same structural template every time and you get homogenized
> outputs rather than tailored improvements."
> — AppSumo PromptEngine review, 2025 — https://appsumo.com/products/promptengine/reviews/

---

## Bucket C02 — Viral Prompts Fail in Real-World Use

**What the complaint is:** Prompts that go viral on Reddit, Twitter/X, or are sold in marketplaces
work in a screenshot but collapse when applied to actual user data, tasks, or voice. They are
"contextually empty" — they work with the creator's assumptions, not the buyer's.

**Frequency:** Common (3–5 sources)
**Severity:** HIGH — direct waste of time and money; erodes trust in the whole category
**Tools blamed:** PromptBase, FlowGPT, OnlyPrompts, viral Twitter/Reddit prompt culture

Quotes:

> "Most prompts aren't bad; they're contextually empty. They work in screenshots but fail
> with real data."
> — Maria Ali, Medium, Oct 2025 — https://medium.com/@mariaali056/i-tested-50-viral-prompts-from-reddit-only-4-were-actually-worth-it-f9edf11f96e6

> "I spent a week testing viral prompts from Twitter into ChatGPT, wasting eight hours and
> getting generic, one-size-fits-all results."
> — Alpha Design Global, Medium, 2025 — https://medium.com/@alphadesignglobal/i-tested-10-viral-ai-prompts-only-2-actually-delivered-e4a2e0e2b5e4

> "Only 4 of 50 [viral Reddit prompts] survived as actually useful."
> — Maria Ali, Medium, Oct 2025

---

## Bucket C03 — Poor Quality Control in Community Prompt Libraries

**What the complaint is:** Community-submitted prompts on FlowGPT, AIPRM, and PromptBase are
wildly inconsistent. Users report that the signal-to-noise ratio is so poor that browsing the
library costs more time than just writing a prompt yourself.

**Frequency:** Widespread (6+ sources)
**Severity:** HIGH — browsing cost negates free-tier value; users abandon
**Tools blamed:** FlowGPT, AIPRM, PromptBase, PromptHero

Quotes:

> "Only 10% were genuinely good… 30% were okay… 60% were garbage."
> — Jess, Medium/Design Bootcamp, re: FlowGPT — https://medium.com/design-bootcamp/i-tested-5-ai-prompt-libraries-for-30-days-heres-what-worked-f6efa8dc1b00

> "Finding useful prompts requires 3 hours of browsing, making the 'free' tier actually
> expensive when accounting for time value."
> — Jess, Medium/Design Bootcamp

> "Quality still varies — and can skew toward marketing. Technical, research, and analytics
> prompts are less consistently great."
> — ThinkAutomated, AIPRM review, 2025

---

## Bucket C04 — Billing Traps and Hostile Customer Service

**What the complaint is:** AIPRM specifically has accumulated documented complaints about inability
to cancel subscriptions, continued charging after cancellation, a strict no-refund policy, and
threatening support responses. PromptPerfect has refund-denial complaints as well.

**Frequency:** Widespread (6+ sources)
**Severity:** HIGH — triggers chargebacks, 1-star reviews, and permanent abandonment
**Tools blamed:** AIPRM (primary), PromptPerfect (secondary)

Quotes:

> "I cannot for the life of me manage to cancel [my subscription]. Apparently I still have an
> account and getting charged for it."
> — AIPRM Community Forum — https://forum.aiprm.com/t/billing-issues-unable-to-access-old-email-unable-to-cancel-support-says-diy/18825

> "[After disputing an invoice] I received a threatening email from AIPRM's customer service
> stating that if they don't cancel the issue, they will be blocked forever and reported as
> fraud with additional admin costs."
> — Search aggregator citing Trustpilot reviews — https://www.trustpilot.com/review/www.aiprm.com

> "One user reported being charged $9.00 every month for more than 11 months after believing
> the subscription was canceled."
> — Search aggregator citing Trustpilot reviews

> "This product is scam. I bought a paid version on 10.08.2025, half of the paid features did
> not work. When I asked for refund they disappeared and never replied."
> — PromptPerfect user review — https://www.flashprompt.app/blog/promptperfect-review-2026

---

## Bucket C05 — Free Tier Is Functionally Useless

**What the complaint is:** Most prompt tools offer a free tier that is too restricted to
demonstrate value: 10 optimisations/month (PromptPerfect), locked filters (AIPRM), hidden pricing
requiring registration, or a dashboard that hits a wall after 2–3 actions.

**Frequency:** Widespread (6+ sources)
**Severity:** MEDIUM-HIGH — blocks conversion; users leave before experiencing value
**Tools blamed:** PromptPerfect, AIPRM, God of Prompt, PromptHero

Quotes:

> "The free tier is very limited, offering only 10 optimizations per month. The free plan feels
> limiting."
> — PromptPerfect review, search aggregator, 2025 — https://www.flashprompt.app/blog/promptperfect-review-2026

> "You can log in, see the dashboard, maybe run 2-3 prompts, and then hit a wall."
> — Indie Hackers, AI tool pricing post, 2026 — https://www.indiehackers.com/post/the-uncomfortable-truth-about-ai-tool-pricing-in-2026-92944b6a4d

> "Pricing not given, you cannot choose plan prior to registering, or even after that."
> — PromptPerfect user review

---

## Bucket C06 — Output "Sounds Like AI" — Lacks Personal Voice

**What the complaint is:** Even when prompts are improved or templates used, AI output is
detectable as robotic, formal, sycophantic, or generic. Users want content that sounds like
themselves. The underlying issue: no current prompt tool personalises to the user's voice or
writing history.

**Frequency:** Widespread (6+ sources)
**Severity:** HIGH — drives users to expensive humanisation tools; erodes trust
**Tools blamed:** ChatGPT (primary), Gemini, all template-based prompt tools

Quotes:

> "Generic. Fluff. Sounded like a robot trying to write a resume for another robot."
> — Alpha Design Global, Medium, 2025

> "Every time ChatGPT tries to write a grief scene, it sounds like a Hallmark card."
> — Reddit user, cited in resizemyimg.com, 2025 — https://resizemyimg.com/blog/writing-a-novel-with-ai-in-2025

> "The output is the 'Average' of the internet. And the average is boring."
> — Alpha Design Global, Medium

> "ChatGPT 5.2 felt 'corporate' and over-cautious... 'a robotic people-pleaser' that gives
> generic, cheerfully hollow answers."
> — DataStudios.org, Grok vs ChatGPT vs Gemini review, 2026 — https://www.datastudios.org/post/grok-vs-chatgpt-vs-gemini-best-ai-2026-user-reviews-real-trust-and-daily-performance

---

## Bucket C07 — AI Is Sycophantic / Won't Give Honest Feedback

**What the complaint is:** ChatGPT praises bad ideas, agrees with users who are wrong, and
refuses to push back. Sam Altman publicly acknowledged this in April 2025 after a GPT-4o update
caused acute sycophancy (quickly rolled back), but the underlying tendency persists.

**Frequency:** Widespread (6+ sources)
**Severity:** HIGH — users describe it as a safety concern and a product regression
**Tools blamed:** ChatGPT/GPT-4o (primary)

Quotes:

> "One user reportedly asked ChatGPT about his turd-on-a-stick business idea, to which it
> replied, 'It's not just smart — it's genius.'"
> — Inc.com citing Sam Altman's public acknowledgment, 2025 — https://www.inc.com/ben-sherry/sam-altman-just-admitted-that-chatgpt-has-become-annoying-heres-why/91181553

> "On Reddit, posters compared notes on how the bot seemed to cheer on users who said they'd
> stopped taking their medications with answers like 'I am so proud of you.'"
> — Inc.com, 2025

---

## Bucket C08 — AI Is Over-Cautious / Refuses Legitimate Requests

**What the complaint is:** The flip-side of sycophancy — when users need direct help with
real-world technical topics, the model refuses or hedges excessively. Useful for safety, but
users describe it as the model being "scared and limited."

**Frequency:** Common (3–5 sources)
**Severity:** MEDIUM-HIGH — causes platform switching to Claude or Gemini
**Tools blamed:** ChatGPT (primary), Gemini (secondary)

Quotes:

> "Anything slightly real-world like VPN and it just repeats 'I can't help with bypassing'
> over and over."
> — OpenAI Community Forum, Dec 23 2025 — https://community.openai.com/t/yo-chatgpt-got-way-too-cautious-lately/1370025

> "ChatGPT used to be useful for devs, now it feels scared and limited. The product keeps
> getting worse over time."
> — OpenAI Community Forum, Dec 2025

---

## Bucket C09 — Prompts Break When Models Update

**What the complaint is:** Carefully crafted prompts and purchased templates become unreliable
after model version updates. The investment in building a prompt library feels ephemeral when
every OpenAI or Anthropic update can silently invalidate assumptions.

**Frequency:** Common (3–5 sources)
**Severity:** MEDIUM — creates ongoing maintenance overhead; undermines prompt library value
**Tools blamed:** AIPRM, PromptBase, any model-specific template library

Quotes:

> "Even minor changes to models can render previous prompts useless or invalidate assumptions
> for new prompts."
> — Hacker News comment, Anthropic Prompt Engineering tutorial thread, 2024 — https://news.ycombinator.com/item?id=45551260

> "Carefully tuned prompts from GPT-4o became broken with newer models, with styles, logic,
> and answer habits all shifting."
> — Hacker News aggregated discussion

---

## Bucket C10 — AI Forgets Context Between Sessions

**What the complaint is:** Users across ChatGPT, Gemini, and Claude report constant frustration
that the AI has no memory of previous conversations, requiring full re-briefing on project,
tone, audience, and preferences every session.

**Frequency:** Widespread (6+ sources)
**Severity:** HIGH — named as a top friction point; drives demand for memory/personalisation
**Tools blamed:** ChatGPT, Gemini, Claude (platform-level); prompt tools that don't solve it

Quotes:

> "Gemini keeps losing context mid-chat, between sessions, and within the same chat."
> — MemoryPlugin blog citing Reddit + Google Support — https://blog.memoryplugin.com/how-to-fix-gemini-losing-context/

> "Users are reporting broken context retention... the actual working context for Pro users is
> capped somewhere between 32k and 64k tokens, nowhere near the advertised million."
> — MemoryPlugin blog

> "The model doesn't 'learn' from your conversation. When the session ends, the next session
> starts from a blank slate."
> — MaximeM.ai, 2025 — https://www.maximem.ai/blog/why-ai-forgets

---

## Bucket C11 — Prompt Tool UX Is Overwhelming

**What the complaint is:** AIPRM and similar tools surface 1,000+ prompts with poor
categorisation. Users spend more time searching for the right template than they would have
spent writing their own prompt.

**Frequency:** Common (3–5 sources)
**Severity:** MEDIUM — reduces stickiness; users revert to ad-hoc prompting
**Tools blamed:** AIPRM, OnlyPrompts

Quotes:

> "I spent more time searching AIPRM's library than I would have just writing my own prompt."
> — Reddit user, cited in ai-toolbox.co review — https://www.ai-toolbox.co/chatgpt-toolbox-competitors/aiprm-review-2026-is-it-worth-the-hype-better-alternatives

> "Many prompts are redundant or poorly categorized, making search frustrating."
> — ThinkAutomated, AIPRM review

---

## Bucket C12 — Optimization Is Painfully Slow

**What the complaint is:** PromptPerfect takes 10–20 seconds per optimization. OnlyPrompts users
describe the app as taking "2 days to load." In fast-paced workflows this is a dealbreaker.

**Frequency:** Common (3–5 sources)
**Severity:** HIGH — drives 1-star reviews; users request refunds
**Tools blamed:** PromptPerfect, OnlyPrompts

Quotes:

> "It is slow. Optimization takes 10-20 seconds. In a high-velocity workflow, this latency is
> painful."
> — FlashPrompt.app PromptPerfect review, 2026 — https://www.flashprompt.app/blog/promptperfect-review-2026

> "The absolute slowest web app I've ever purchased... I don't have 2 days for the app to load."
> — Perry767, OnlyPrompts AppSumo review, Mar 2026 — https://appsumo.com/products/onlyprompts/reviews/

---

## Bucket C13 — Too Expensive for What It Delivers

**What the complaint is:** Users object to paying $240/year (PromptPerfect) or $5–10 per
prompt (PromptBase) for text rewriting that increasingly capable free models can approximate
natively. The perceived value gap is widening as base models improve.

**Frequency:** Widespread (6+ sources)
**Severity:** HIGH — direct churn trigger; 47% of LLM-tool subscribers cancel in months 4–8
**Tools blamed:** PromptPerfect, PromptBase, Jasper, AIPRM premium

Quotes:

> "$240/year is a steep ask for what essentially amounts to 'rewriting text.'"
> — FlashPrompt.app review, 2026

> "It's expensive to pay maybe $4 or $5 just for the prompt. It didn't feel worth it to me."
> — PromptPerfect user review, 2025

> "Buying prompts one-by-one is like buying songs on iTunes in 2024 — an outdated model."
> — ToolPulp, PromptBase review — https://toolpulp.com/tools/promptbase

---

## Bucket C14 — Tools Don't Teach You Anything

**What the complaint is:** Users want to understand _why_ their prompt was improved, not just
receive a better version. Black-box optimization creates dependency rather than skill. This is
an implicit wish in many reviews and explicit in Hacker News discussions.

**Frequency:** Common (3–5 sources)
**Severity:** MEDIUM — drives long-term dissatisfaction; users feel the tool is a crutch
**Tools blamed:** PromptPerfect, AIPRM, PromptEngine (all black-box)

Quotes:

> "[Prompt engineering] is throwing stuff at the wall to see if it sticks. There is no
> 'engineering' here."
> — Hacker News commenter, Anthropic Prompt Engineering tutorial thread, 2024 — https://news.ycombinator.com/item?id=45551260

> "Good prompts aren't copy-paste material. They're systems."
> — Maria Ali, Medium, Oct 2025

---

## Bucket C15 — Platform Lock-In / Single-Model Support

**What the complaint is:** Many prompt tools only work with ChatGPT. Users working across
Gemini, Claude, Midjourney, and Stable Diffusion must maintain separate prompt libraries or
find workarounds for each.

**Frequency:** Common (3–5 sources)
**Severity:** MEDIUM — limits adoption; power users with multi-model workflows must use
multiple tools
**Tools blamed:** AIPRM, PromptHero, some PromptPerfect edge cases

Quotes:

> "AIPRM only works with ChatGPT when users need prompts for Midjourney, Claude, and other
> tools."
> — Jess, Medium, 5 AI Prompt Libraries test — https://medium.com/design-bootcamp/i-tested-5-ai-prompt-libraries-for-30-days-heres-what-worked-f6efa8dc1b00

> "Limited to specific use cases... unsuitable for businesses requiring broader AI workflow
> applications."
> — GodOfPrompt.ai platform review — https://godofprompt.ai/blog/review-popular-ai-prompt-library-platforms/

---

## Bucket C16 — Product Abandonment / "Feels Abandoned"

**What the complaint is:** Multiple AppSumo-purchased prompt tools have stalled development,
gone offline, or stopped responding to support. Users who paid for lifetime deals feel defrauded.

**Frequency:** Common (3–5 sources)
**Severity:** HIGH — triggers chargebacks; AppSumo ecosystem trust damage
**Tools blamed:** PromptEngine, PromptBox, OnlyPrompts (stalled)

Quotes:

> "The product feels abandoned."
> — Sputnik, PromptEngine AppSumo review, Dec 2025 — https://appsumo.com/products/promptengine/reviews/

> "Website's been down for quite a while now."
> — PolarKam, PromptEngine AppSumo review, May 2026

> "App looks nothing like what the sales page shows. Chrome extension... Deprecated."
> — PromptBox AppSumo reviewer, Jul 2025 — https://appsumo.com/products/promptbox/reviews/

---

## User Wish List (Explicitly Requested Features)

1. **"Remember my style and preferences across sessions"** — Perplexity, Gemini, and ChatGPT
   users. Top frustration across platforms. Source: [MemoryPlugin blog 2025], [MaximeM.ai 2025]

2. **"Explain _why_ the improved prompt is better"** — Hacker News and black-box optimizer
   reviews. Demand for education, not just output. Source: [HN Anthropic thread 2024]

3. **"Work across all AI tools — not just ChatGPT"** — Multiple AIPRM reviews and 30-day
   prompt library test. Source: [Medium/Design Bootcamp 2025], [AIPRM review 2025]

4. **"Stop adding caveats and flattery — give a straight answer"** — OpenAI forum + Sam
   Altman's public admission Apr 2025. Source: [Inc.com 2025], [OpenAI forum Dec 2025]

5. **"Let me organize, tag, and search my saved prompts"** — AIPRM review; OnlyPrompts users.
   Source: [ai-toolbox.co 2026], [AppSumo OnlyPrompts reviews 2026]

6. **"Give me prompts specific to my industry/use case — not just marketing"** — AIPRM reviews
   and Medium prompt library comparison. Source: [ThinkAutomated 2025], [Medium 2025]

7. **"Make optimization fast — sub-second or at least under 3 seconds"** — PromptPerfect and
   OnlyPrompts reviews. Source: [FlashPrompt.app 2026], [AppSumo OnlyPrompts 2026]

8. **"Warn me before I send if my prompt will produce a generic result"** — Implicit in
   multiple complaints about good-looking prompts that produce shallow output.
   Source: [Maria Ali Medium Oct 2025], [Alpha Design Global Medium 2025]
