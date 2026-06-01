# Runbook 0004 — Sentry → GitHub Error Monitoring Pipeline

**Purpose:** Every runtime error in production automatically creates a GitHub issue that an agent picks up and fixes — without the CEO needing to check Sentry manually.

---

## How it works

```
Runtime error in production
        │
        ▼
Sentry captures error (free tier: 5,000 errors/month)
        │
        ▼
Alert rule triggers: "new issue, level ≥ error"
        │
        ▼
Sentry creates GitHub issue in barath-6167/Barath-PromptpilotTake2
  labels: type:bug, priority:critical
        │
        ▼
GitHub Projects auto-add workflow places issue in Inbox column
        │
        ▼
Agent picks up issue (highest priority unblocked item)
        │
        ▼
Agent fixes → PR → CI passes → merge → Railway redeploys
        │
        ▼
Sentry issue auto-resolves on next clean deploy
```

---

## Part 1 — Connect Sentry to GitHub (one-time setup)

1. Open [sentry.io](https://sentry.io) → your PromptPilot project
2. **Settings → Integrations → GitHub**
3. Click **Install** → authorize the `barath-6167` GitHub account
4. Select repository: `barath-6167/Barath-PromptpilotTake2`
5. Click **Save**

---

## Part 2 — Create the alert rule

1. In Sentry → **Alerts → Create Alert Rule**
2. Select project: `promptpilot`
3. **Alert type:** Issue Alert
4. **Name:** `Error → GitHub Issue`
5. **Conditions:**
   - `A new issue is created`
6. **Filters:**
   - `The issue's level is equal to error`
   - (Optional) Add OR: `The issue's level is equal to fatal`
7. **Actions:**
   - `Create a GitHub issue in barath-6167/Barath-PromptpilotTake2`
   - Labels to add: `type:bug`, `priority:critical`
8. **Action interval:** `5 minutes` (prevents flooding on error storms)
9. Click **Save Rule**

---

## Part 3 — Enable board auto-add (one-time GitHub setup)

1. Open the PromptPilot GitHub Projects board
2. Click **⚙ Settings** (top-right)
3. Under **Workflows** → find **"Item added to repository"**
4. Toggle it **On**
5. Filter: Issues from `barath-6167/Barath-PromptpilotTake2`
6. Set destination column: **Inbox**

From this point on, every new GitHub issue (whether from Sentry or manually filed) auto-appears in the Inbox column.

---

## Part 4 — Agent SLA for Sentry-created issues

All Sentry-created issues carry `priority:critical`. Agents must:

1. Pick up the issue within the current sprint (max 1 week)
2. Reproduce the error locally using the Sentry stack trace
3. Fix → branch → PR → link `Closes #<issue>`
4. After merge, verify the error stops appearing in Sentry

**Triage checklist for Sentry issues:**

- [ ] Check if the error is a one-off (mis-typed URL, etc.) or recurring — close as `wontfix` if one-off
- [ ] Add the `area:*` label that matches the error location
- [ ] If the error is in an OpenAI call, check Sentry for the request context (never log user prompt text — see CLAUDE.md)
- [ ] If the error rate is > 10/hour, mark `priority:critical` and treat as an incident

---

## Part 5 — Test the pipeline end-to-end

To verify the full chain is working:

1. In `server.js`, temporarily add to the `/health` route:
   ```js
   if (process.env.SENTRY_TEST === '1') throw new Error('sentry-pipeline-test');
   ```
2. Deploy with `SENTRY_TEST=1` set in Railway env (temporarily)
3. Hit `curl https://your-app.up.railway.app/health`
4. Check Sentry → new issue should appear within 30 seconds
5. Check GitHub Issues → new issue should appear within 2 minutes
6. Check Projects board → issue should appear in Inbox column
7. **Remove** `SENTRY_TEST=1` from Railway env and redeploy

---

## Sentry DSN location

The `SENTRY_DSN` is set in Railway/Oracle env vars. It is also in `.env` locally for development.
Format: `https://<key>@o<org>.ingest.sentry.io/<project>`

If error monitoring stops working, check:

1. `SENTRY_DSN` env var is set in production
2. Sentry project is not over the 5,000 error/month free tier limit
3. The GitHub integration is still connected (Sentry → Settings → Integrations)
