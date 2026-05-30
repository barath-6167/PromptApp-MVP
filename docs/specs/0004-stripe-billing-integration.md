# Spec 0004 — Stripe Billing Integration

**Status:** Draft  
**Date:** 2026-05-29  
**GitHub issue:** #11  
**Blocked on:** Supervisor must create Stripe account and provide `STRIPE_SECRET_KEY` + `STRIPE_WEBHOOK_SECRET`

---

## Goal

Monetise PromptPilot by introducing a Free/Pro billing split via Stripe Checkout and Customer Portal. Free users get a taste; Pro users unlock the full Moat 2 personalisation experience and unlimited usage. No lifetime deals, no paywalled cancellation flows — clean Stripe-managed subscriptions.

---

## Pricing tiers

| Feature                                       | Free            | Pro ($9/mo or $79/yr) |
| --------------------------------------------- | --------------- | --------------------- |
| Prompts per day                               | 10              | Unlimited             |
| Personalisation feedback loop (`/api/rate`)   | No              | Yes                   |
| Improvement explanations ("What we improved") | No              | Yes                   |
| Prompt history + progress dashboard           | No              | Yes                   |
| Voice profile                                 | No              | Yes                   |
| Welcome email                                 | Yes             | Yes                   |
| Guest mode                                    | Yes (3 prompts) | —                     |

---

## New API endpoints

All new billing endpoints follow the standard route pattern from `AGENTS.md`: `authenticateToken` + rate limiter + input validation.

### `POST /api/billing/create-checkout`

Creates a Stripe Checkout session for the selected plan. Requires authenticated user.

**Request body:**

```json
{ "priceId": "price_monthly" }
```

`priceId` must be one of `"price_monthly"` or `"price_annual"` — mapped to env vars server-side. Never accept raw Stripe price IDs from the client.

**Response:**

```json
{ "url": "https://checkout.stripe.com/pay/cs_live_..." }
```

**Server logic:**

1. Look up or create `stripe_customer_id` for `req.user.id`
2. Call `stripe.checkout.sessions.create({ customer, line_items, mode: 'subscription', success_url, cancel_url })`
3. Return `{ url: session.url }`

---

### `POST /api/billing/webhook`

Receives Stripe webhook events. **Not authenticated** — Stripe signs the request instead.

**Stripe signature verification (required — never skip):**

```js
const sig = req.headers['stripe-signature'];
const event = stripe.webhooks.constructEvent(req.rawBody, sig, process.env.STRIPE_WEBHOOK_SECRET);
```

This requires `express.raw({ type: 'application/json' })` on this route only (not `express.json()`).

**Events handled:**

| Event                           | Action                                                                             |
| ------------------------------- | ---------------------------------------------------------------------------------- |
| `checkout.session.completed`    | Set `plan = 'pro'` for the user; store `stripe_customer_id`                        |
| `customer.subscription.updated` | Update `plan` based on `status` ('active' → 'pro', 'past_due'/'canceled' → 'free') |
| `customer.subscription.deleted` | Set `plan = 'free'`                                                                |

**Idempotency:** Use a `stripe_event_id` column on a `billing_events` table to deduplicate replayed webhooks.

**Response:** Always return `200 { received: true }` — Stripe retries on non-2xx.

---

### `POST /api/billing/portal`

Creates a Stripe Customer Portal session so the user can manage/cancel their subscription.

**Response:**

```json
{ "url": "https://billing.stripe.com/session/..." }
```

**Server logic:**

```js
const session = await stripe.billingPortal.sessions.create({
  customer: user.stripe_customer_id,
  return_url: process.env.APP_URL,
});
res.json({ url: session.url });
```

---

## Database changes

Additive only — no DROP, no RENAME:

```sql
ALTER TABLE users ADD COLUMN IF NOT EXISTS stripe_customer_id TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS plan TEXT DEFAULT 'free';
```

Add a new table for webhook idempotency:

```sql
CREATE TABLE IF NOT EXISTS billing_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  stripe_event_id TEXT UNIQUE NOT NULL,
  processed_at INTEGER NOT NULL DEFAULT (strftime('%s','now'))
);
```

---

## Pro gate (server-side enforcement)

Check `plan` on the user record before allowing Pro-only features. Never trust the client.

```js
// Helper — add near authenticateToken in server.js
function requirePro(req, res, next) {
  const user = db.prepare('SELECT plan FROM users WHERE id = ?').get(req.user.id);
  if (!user || user.plan !== 'pro') {
    return res.status(403).json({ error: 'Pro plan required', upgrade: true });
  }
  next();
}
```

**Endpoints that gain `requirePro` middleware:**

| Endpoint             | Gate                                    |
| -------------------- | --------------------------------------- |
| `POST /api/rate`     | Pro only                                |
| `GET /api/progress`  | Pro only                                |
| `POST /api/generate` | Free: check daily count ≤ 10; Pro: skip |

Daily prompt count check (free users only):

```js
const today = new Date().toISOString().slice(0, 10);
const count = db
  .prepare(
    "SELECT COUNT(*) as n FROM prompt_logs WHERE user_id = ? AND date(created_at,'unixepoch') = ?"
  )
  .get(req.user.id, today);
if (count.n >= 10) return res.status(429).json({ error: 'Daily limit reached', upgrade: true });
```

---

## New environment variables

Add to `.env.example` and Railway/Oracle env:

```
STRIPE_SECRET_KEY=sk_live_...
STRIPE_WEBHOOK_SECRET=whsec_...
STRIPE_PRICE_ID_MONTHLY=price_...
STRIPE_PRICE_ID_ANNUAL=price_...
```

---

## Frontend changes

Both `public/app.js` (PWA) and `public-web/app.js` (web) need:

1. **Paywall card** — rendered when a free user hits a Pro endpoint and receives `{ upgrade: true }` in the error response. Shows plan comparison and "Upgrade to Pro" CTA button.
2. **Upgrade button** — calls `POST /api/billing/create-checkout`, then redirects to `response.url`
3. **Manage subscription** link in Settings → Account — calls `POST /api/billing/portal`, redirects to `response.url`
4. **Plan badge** — show "Pro" badge next to user name in profile menu when `session.plan === 'pro'`

---

## New npm package required

```
npm install stripe
```

Reason: official Stripe Node.js SDK — the only safe way to verify webhook signatures and interact with the Stripe API. No alternative without it.

---

## Testing

1. Use Stripe test mode keys (`sk_test_...`) during development
2. Use Stripe CLI to forward webhooks locally:
   ```bash
   stripe listen --forward-to localhost:5173/api/billing/webhook
   ```
3. Test scenarios:
   - Complete checkout → plan becomes 'pro'
   - Cancel subscription → plan reverts to 'free'
   - Customer Portal → can update payment method
   - Free user hits daily limit → receives `{ upgrade: true }`
   - Pro user has no daily limit
4. Idempotency: replay a webhook event twice → second one is silently ignored (deduplicated by `stripe_event_id`)

---

## Risks

| Risk                                  | Mitigation                                                             |
| ------------------------------------- | ---------------------------------------------------------------------- |
| Webhook replay / double-charge        | `billing_events` table deduplication                                   |
| Subscription update race condition    | DB write inside webhook handler is synchronous (better-sqlite3) — safe |
| Stripe key leaked in logs             | Never log `req.body` on webhook route; never log `process.env`         |
| User bypasses Pro gate by forging JWT | `plan` is read from DB on every Pro request, not from JWT payload      |
