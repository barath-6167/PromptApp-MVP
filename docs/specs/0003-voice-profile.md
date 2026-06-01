# Spec 0003 — Voice Profile from Prompt History

**Status:** Implemented 2026-05-29
**Backlog item:** #9 — Voice profile from prompt history
**Moat:** Moat 2 — Adaptive personal improvement loop

---

## Problem

Users generate prompts over time but have no visibility into their own patterns. What topics do
they gravitate toward? What AI tool do they use most? Is their prompt quality improving? Without
a mirror, the personalisation loop feels invisible and the app feels stateless.

---

## Solution

Extend `GET /api/progress` to include a `profile` block derived entirely from the authenticated
user's own `prompt_logs`. Display it in the Progress panel as a "Your Prompt Style" card — a
concise read-only snapshot of the user's prompt DNA.

---

## Data model

No new tables. All data is derived from existing `prompt_logs` columns:

| Profile field    | Source column(s)            | Derivation                                                   |
| ---------------- | --------------------------- | ------------------------------------------------------------ |
| `dominantIntent` | `prompt_logs.intent`        | Most frequent value (GROUP BY, LIMIT 1)                      |
| `topTags`        | `prompt_logs.tags`          | All rows fetched; CSV split + count in JS; top 3             |
| `favoredTool`    | `prompt_logs.tool`          | Most frequent value (GROUP BY, LIMIT 1)                      |
| `avgInputWords`  | `prompt_logs.raw_prompt`    | `AVG(LENGTH(raw_prompt)/5.0)` approximation                  |
| `qualityTrend`   | `prompt_logs.quality_score` | Older half vs newer half avg; +5 = improving, −5 = declining |

`qualityTrend` values: `'improving' | 'consistent' | 'declining' | 'new'` (< 5 prompts).

---

## API contract

`GET /api/progress` response extended:

```json
{
  "streak": 3,
  "weeklyAvg": 74,
  "totalPrompts": 42,
  "bestScore": 96,
  "goodRatings": 8,
  "dailyScores": [...],
  "profile": {
    "dominantIntent": "explain",
    "topTags": ["coding", "writing", "research"],
    "favoredTool": "chatgpt",
    "avgInputWords": 38,
    "qualityTrend": "improving"
  }
}
```

`profile` is `null` when the user has no prompt history.

---

## UI

The "Your Prompt Style" card renders below the chart and good-ratings nudge in the Progress
panel (both PWA `public/` and web `public-web/`). It is hidden when `profile` is null or all
fields are empty.

Fields rendered:

| Label          | Value                                                        |
| -------------- | ------------------------------------------------------------ |
| Intent         | `dominantIntent` (raw string from DB)                        |
| Top topics     | `topTags` as indigo pill badges                              |
| Favourite AI   | `favoredTool` resolved via `aiTools` lookup array            |
| Typical length | `avgInputWords` + " words"                                   |
| Quality trend  | ↗ Improving / → Consistent / ↘ Declining (hidden when 'new') |

CSS classes: `.voice-profile-card`, `.voice-profile-heading`, `.voice-profile-row`,
`.voice-profile-label`, `.voice-profile-value`, `.voice-profile-tags`, `.voice-profile-tag`,
`.voice-profile-trend`, `.voice-profile-trend--{improving|consistent|declining}`.

---

## Security and privacy

- All DB queries filter by `user_id = req.user.id` — no cross-user leakage.
- `raw_prompt` text is never returned to the client; only the word-count average is computed
  server-side and returned as an integer.
- No new tables, no new stored PII.

---

## Acceptance criteria

1. A user with ≥ 1 prompt sees the profile card in Progress.
2. A user with 0 prompts sees no profile card (no empty card rendered).
3. `qualityTrend: 'new'` (< 5 prompts) does not render the trend row.
4. `favoredTool` resolves to the human label via `aiTools`; unknown values fall back to raw string.
5. All queries are parameterised; no SQL string interpolation.
6. `npm test && npm run lint && npm run format:check` all pass.
