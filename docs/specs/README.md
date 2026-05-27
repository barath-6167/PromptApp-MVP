# Specs

Feature specifications — the "what and why" before implementation begins.
A spec is written before coding starts and reviewed before the PR is opened.

## Naming convention

```
NNNN-slug-in-kebab-case.md
```

`NNNN` is a zero-padded sequence number. Specs are not date-stamped (use git log for history).

Examples:

- `0001-personalisation-feedback-loop.md`
- `0002-improvement-explanation-feature.md`
- `0003-progress-dashboard.md`
- `0004-stripe-billing-integration.md`

## Required sections

```markdown
# Spec NNNN — [Feature name]

- **Status:** Draft | Ready for Review | Approved | Implemented | Superseded
- **Author:** [name / role]
- **Date:** YYYY-MM-DD
- **Moat relevance:** Moat 1 (mobile-first) | Moat 2 (personalisation) | Neither
- **ICP relevance:** Primary (frustrated everyday AI user) | Secondary (power user) | Both

## Problem

What user pain does this solve? Reference complaint IDs (C01–C16) from research if applicable.

## Proposed solution

What will be built? Keep this at the "what", not the "how".

## User stories

- As a [user type], I want to [action] so that [outcome].

## Acceptance criteria

- [ ] Criterion 1 (testable, specific)
- [ ] Criterion 2

## Out of scope

What this spec explicitly does NOT cover.

## API changes

List any new or modified endpoints:

- `POST /api/new-endpoint` — description

## Data changes

List any new tables, columns, or indexes required.

## Security / compliance checklist

- [ ] Input validated and sanitised
- [ ] Endpoint requires JWT auth
- [ ] Rate limited
- [ ] No cross-user data leak
- [ ] GDPR deletion path updated if new user data is stored
- [ ] Prompt text not logged outside the LLM call

## Open questions

- …
```

## Priority specs to write (from product roadmap)

| Priority | Feature                                          | Moat           |
| -------- | ------------------------------------------------ | -------------- |
| High     | `/api/rate` → personalisation loop closure       | Moat 2         |
| High     | Improvement explanation ("what changed and why") | U3             |
| High     | Progress dashboard + streaks                     | U6             |
| Medium   | Voice profile from prompt history                | Moat 2         |
| Medium   | Stripe billing integration                       | Infrastructure |
| Low      | Referral / share mechanic                        | Acquisition    |
