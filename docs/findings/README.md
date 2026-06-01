# Findings

Individual observations from audits, code reviews, incident reviews, or user research.
A finding is a single, actionable, self-contained observation — not a full audit.

## Naming convention

```
YYYY-MM-DD-short-slug.md
```

Examples:

- `2026-05-25-owner-secret-backdoor.md`
- `2026-06-10-missing-rate-limit-on-adapt-endpoint.md`
- `2026-07-01-sqlite-no-index-on-user-id-in-prompts.md`

## Required sections

```markdown
# Finding — [Short title]

- **Date:** YYYY-MM-DD
- **Severity:** Critical | High | Medium | Low | Info
- **Area:** auth | billing | prompt-generation | mobile-pwa | web | infra | email | other
- **Source:** [audit / code review / incident / user report / external scan]
- **Status:** Open | In Progress | Resolved | Accepted Risk | Won't Fix

## Observation

What was found. Be specific — include file path and line number if relevant.

## Impact

What breaks or degrades if this is not addressed?

## Recommendation

What should be done? Include the minimal change, not a full refactor.

## Resolution

[Fill when status changes to Resolved] What was done, PR link, date.
```

## Severity guide

| Severity | Meaning                                                   |
| -------- | --------------------------------------------------------- |
| Critical | Active security risk or data loss; fix before next deploy |
| High     | Significant risk; fix within current sprint               |
| Medium   | Meaningful degradation; schedule within 30 days           |
| Low      | Minor; fix opportunistically                              |
| Info     | Observation only; no immediate action required            |
