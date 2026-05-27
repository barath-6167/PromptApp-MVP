#!/usr/bin/env bash
# Creates all GitHub labels for Barath/PromptpilotTake2.
# Run once after creating the repo:
#   bash scripts/setup-labels.sh
# Requires: gh CLI authenticated (gh auth login)

set -euo pipefail

REPO="Barath/PromptpilotTake2"

create_label() {
  local name="$1" color="$2" description="$3"
  gh label create "$name" \
    --color "$color" \
    --description "$description" \
    --repo "$REPO" \
    --force   # updates if already exists
}

echo "→ Area labels"
create_label "area:auth"              "5319E7" "Authentication, JWT, Firebase, session handling"
create_label "area:billing"           "E4E669" "Stripe, subscriptions, free/pro tier logic"
create_label "area:prompt-generation" "0075CA" "OpenAI calls, /api/generate, /api/diagnose, /api/adapt, /api/translate"
create_label "area:mobile-pwa"        "0E8A16" "Capacitor shell, PWA manifest, service worker, public/"
create_label "area:web"               "006B75" "Desktop frontend, public-web/"
create_label "area:infra"             "E99695" "Fly.io, SQLite, server config, CI/CD"
create_label "area:email"             "F9D0C4" "nodemailer, welcome emails, weekly tips, reset password"
create_label "area:other"             "EDEDED" "Everything not covered by the above areas"

echo "→ Moat labels"
create_label "moat:mobile-first"    "00CC44" "Protects or advances Moat 1: mobile-first zero-friction experience"
create_label "moat:personalisation" "0088FF" "Protects or advances Moat 2: adaptive personal improvement loop"

echo "→ Priority labels"
create_label "priority:critical" "B60205" "Fix before next deploy"
create_label "priority:high"     "D93F0B" "Fix within current sprint"
create_label "priority:medium"   "FBCA04" "Fix within 30 days"
create_label "priority:low"      "C5DEF5" "Fix opportunistically"

echo "→ Type labels"
create_label "type:bug"        "D73A4A" "Something is broken"
create_label "type:feature"    "A2EEEF" "New feature or enhancement"
create_label "type:chore"      "EEEEEE" "Maintenance, deps, config — no user-facing change"
create_label "type:security"   "EE0701" "Security fix or hardening"
create_label "type:compliance" "BFD4F2" "GDPR, CCPA, COPPA, App Store guideline work"
create_label "type:docs"       "0075CA" "Documentation only"
create_label "type:adr"        "5319E7" "Architecture Decision Record"

echo "→ Status labels"
create_label "status:needs-decision" "FBCA04" "Blocked — needs an architectural or product decision"
create_label "status:blocked"        "E4E669" "Blocked by an external dependency"
create_label "status:in-review"      "0075CA" "PR open, awaiting review"
create_label "status:stale"          "EDEDED" "No activity in 14+ days"

echo "✓ All labels created for $REPO"
