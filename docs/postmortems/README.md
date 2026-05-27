# Postmortems

Blameless retrospectives on incidents, outages, and significant failures.
The goal is to understand what happened and prevent recurrence — not to assign blame.

## Naming convention

```
YYYY-MM-DD-short-slug.md
```

Examples:

- `2026-06-15-openai-timeout-cascade.md`
- `2026-07-03-sqlite-lock-on-fly-restart.md`

## Required sections

```markdown
# Postmortem — [Short title]

- **Date of incident:** YYYY-MM-DD HH:MM UTC
- **Date of postmortem:** YYYY-MM-DD
- **Severity:** SEV-1 (full outage) | SEV-2 (partial) | SEV-3 (degraded) | SEV-4 (minor)
- **Duration:** [e.g. 47 minutes]
- **Impact:** [Who / what was affected]
- **Author:** [name / role]

## Timeline

| Time (UTC) | Event              |
| ---------- | ------------------ |
| HH:MM      | Incident began     |
| HH:MM      | Detected / alerted |
| HH:MM      | Mitigated          |
| HH:MM      | Resolved           |

## Root cause

One clear sentence. Then the chain of contributing factors.

## What went well

- …

## What went wrong

- …

## Action items

| Action | Owner | Due date   | Status |
| ------ | ----- | ---------- | ------ |
| …      | …     | YYYY-MM-DD | Open   |

## Lessons learned

What should every engineer on this project know after reading this?
```

## Severity guide

| Level | Definition                                                              |
| ----- | ----------------------------------------------------------------------- |
| SEV-1 | All users unable to use the core feature (prompt improvement)           |
| SEV-2 | Significant portion of users affected or core feature severely degraded |
| SEV-3 | Non-critical feature broken; core flow still works                      |
| SEV-4 | Minor degradation; no user-visible impact or impact is cosmetic         |
