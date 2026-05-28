# PromptPilot — Build Progress

## Legend

- Done
- In Progress
- To Do

---

## Phase 1 — Core MVP (Beta Ready)

| Feature                              | Status | Notes                                                       |
| ------------------------------------ | ------ | ----------------------------------------------------------- |
| User registration (email + password) | Done   | bcrypt hashing, terms acceptance                            |
| User login + JWT session             | Done   | 30-day token, secure                                        |
| Password reset via email             | Done   | Time-limited token, Gmail SMTP                              |
| OpenAI prompt generation             | Done   | gpt-4.1-mini, quality scoring                               |
| Multi-AI tool support                | Done   | ChatGPT, Claude, Gemini, Grok, Copilot, Perplexity, Meta AI |
| Prompt quality meter                 | Done   | Checklist scoring with visual meter                         |
| Skill level toggle (Normal/Expert)   | Done   | Adjusts prompt complexity                                   |
| Search mode (Normal/Precision/Deep)  | Done   | Controls generation depth                                   |
| Diagnose endpoint                    | Done   | Analyzes weak prompts                                       |
| Prompt rating (thumbs up/down)       | Done   | Stored in prompt_logs                                       |
| Feedback collection                  | Done   | JSONL file + SQLite                                         |
| Rate limiting (in-memory)            | Done   | Per IP, no external dep                                     |
| Security headers                     | Done   | CSP, HSTS, X-Frame, nosniff                                 |
| PWA manifest + service worker        | Done   | Installable on iOS/Android home screen                      |
| SQLite database                      | Done   | users + prompt_logs + feedback tables                       |
| Capacitor mobile shell               | Done   | iOS + Android project scaffolded                            |
| Owner auto-login                     | Done   | Secret URL key for dev testing                              |
| Welcome email on signup              | Done   | Sent on register, non-blocking                              |
| Feedback stored in SQLite            | Done   | Dual-write: JSONL + DB                                      |
| Weekly tips email scheduler          | Done   | Fires Mondays, rotates 4 tips                               |

---

## Phase 2 — Beta Growth

| Feature                                   | Status | Priority | Notes                                  |
| ----------------------------------------- | ------ | -------- | -------------------------------------- |
| Deploy to Railway or Render               | To Do  | HIGH     | Free tier, auto-deploy from GitHub     |
| Admin dashboard (users + feedback viewer) | To Do  | HIGH     | Simple password-protected /admin route |
| Email onboarding sequence (Day 1/3/7)     | To Do  | HIGH     | Drip campaign for activation           |
| Unsubscribe endpoint                      | To Do  | HIGH     | Legal requirement for email marketing  |
| User profile page                         | To Do  | MEDIUM   | Edit name, change password             |
| Prompt history (last 10 per user)         | To Do  | MEDIUM   | Store per user_id in prompt_logs       |
| Share prompt button                       | To Do  | MEDIUM   | Copy link or share to socials          |
| Export prompts (CSV)                      | To Do  | LOW      | Download prompt history                |

---

## Phase 3 — Mobile & Distribution

| Feature                       | Status | Priority | Notes                               |
| ----------------------------- | ------ | -------- | ----------------------------------- |
| Push notifications (mobile)   | To Do  | MEDIUM   | Capacitor push plugin               |
| iOS App Store submission      | To Do  | LOW      | Requires Apple Developer ($99/yr)   |
| Android Play Store submission | To Do  | LOW      | Requires Google Play ($25 one-time) |
| Chrome Extension              | To Do  | LOW      | Prompt optimizer in-browser         |

---

## Phase 4 — Monetization

| Feature                                     | Status | Priority | Notes                            |
| ------------------------------------------- | ------ | -------- | -------------------------------- |
| Usage limits (free tier cap)                | To Do  | MEDIUM   | e.g. 10 prompts/day free         |
| Stripe payment integration                  | To Do  | MEDIUM   | Pro plan billing                 |
| Pro features (unlimited + history + export) | To Do  | MEDIUM   | Gated behind subscription        |
| Referral system                             | To Do  | LOW      | Invite friends for extra credits |

---

## Known Issues / Tech Debt

| Issue                                                                  | Priority |
| ---------------------------------------------------------------------- | -------- |
| SQLite not safe for multi-instance deploy — use Turso/libSQL for scale | MEDIUM   |
| Rate limiter is in-memory — resets on server restart                   | LOW      |
| No refresh token — users must re-login after 30 days                   | LOW      |
| Tips email only fires on Mondays — not configurable                    | LOW      |
| No unsubscribe link in emails yet                                      | HIGH     |

---

## Beta Testing Checklist

- [ ] Deploy to Railway (add Volume at /app/data for SQLite persistence)
- [ ] Set all environment variables: OPENAI_API_KEY, JWT_SECRET, EMAIL_FROM, EMAIL_PASSWORD, APP_URL
- [ ] Test signup → check welcome email arrives
- [ ] Test password reset flow end-to-end
- [ ] Share URL with 5-10 beta testers
- [ ] Monitor /health endpoint weekly
- [ ] Review feedback: `SELECT * FROM feedback ORDER BY created_at DESC`
- [ ] Review prompt usage: `SELECT tool, AVG(quality_score), COUNT(*) FROM prompt_logs GROUP BY tool`

---

## How to Query Data Locally

```bash
node -e "
  const db = require('better-sqlite3')('./data/users.db');
  // Users
  console.table(db.prepare('SELECT id, email, name, created_at, marketing_opt_in FROM users').all());
  // Feedback
  console.table(db.prepare('SELECT * FROM feedback ORDER BY created_at DESC LIMIT 20').all());
  // Prompt quality by tool
  console.table(db.prepare('SELECT tool, ROUND(AVG(quality_score),1) avg_score, COUNT(*) uses FROM prompt_logs GROUP BY tool').all());
"
```
