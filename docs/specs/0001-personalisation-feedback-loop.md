# Spec 0001 — Personalisation Feedback Loop

**Status:** Implemented  
**Date:** 2026-05-28  
**Moat:** Moat 2 — Adaptive personal improvement loop  
**Branch:** `feat/3-personalisation-feedback-loop`

---

## Problem

The 👍/👎 rating buttons exist in the UI but are client-side only — they never reach the
server, so no learning happens. Every generation starts from scratch regardless of what the
user has found useful before. This is the single biggest gap between PromptPilot and its
positioning as an adaptive personal coach.

## Solution

Close the feedback loop in three steps:

1. **Capture** — `/api/generate` returns the `prompt_log` row ID so the client can reference
   it on rating.
2. **Store** — `/api/rate` accepts a JWT, verifies ownership, and persists the rating against
   the authenticated user's log entry.
3. **Apply** — Before each OpenAI call, query the user's last 20 good-rated logs, derive a
   preference hint (dominant intent + top topic tags), and inject it into the system prompt.

## Behaviour

- **Threshold:** Personalisation hint is injected only when the user has ≥ 3 good-rated
  prompts. Below this threshold, generation is identical to today.
- **Signal used:** `intent` and `tags` columns of `prompt_logs WHERE rating = 'good'`. No
  user prompt text is stored beyond what the existing `prompt_logs` table already holds.
- **Hint format:** A single `━━━ USER PERSONALISATION ━━━` block appended to the OpenAI
  system instructions. Describes dominant intent and top 3 topic tags.
- **Response flag:** When the hint was applied, the API response includes `"personalised": true`
  so the frontend can show a subtle indicator.
- **Anonymous users:** No personalisation — hint is always empty.

## API changes

### `/api/generate` (existing, updated)

- Returns `promptLogId: <integer>` in the JSON response.
- Returns `personalised: true` when a hint was injected.

### `/api/rate` (existing, upgraded)

- Now requires `Authorization: Bearer <jwt>` for authenticated users.
- Verifies `prompt_logs.user_id === jwt.userId` before updating — prevents cross-user rating.
- Accepts `{ id: <promptLogId>, rating: 'good' | 'bad' }`.
- Rate-limited at 30/min per IP.

## Database

No schema changes. `prompt_logs` already has `user_id`, `rating`, `intent`, `tags`.

## Frontend changes

- `rateResult(rating)` now calls `POST /api/rate` (non-blocking, silent on failure) when the
  user is signed in and a `promptLogId` is available.
- Rating message for 'good' updated: "✓ Noted — your next prompt will be better tailored."
- Subtle "Personalised ✦" badge shown beside the result card header when `personalised: true`.

## Privacy

- No new PII collected. The existing `prompt_logs.intent` and `tags` columns contain
  machine-classified labels (e.g. "creative", "business", "technical") — not raw user text.
- User prompt text is not used in the personalisation hint.

## Rollout

Single PR. No feature flag needed — threshold guards against noise from sparse data.
