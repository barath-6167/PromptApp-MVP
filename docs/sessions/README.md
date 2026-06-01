# Sessions

Records of significant Claude Code working sessions — what was attempted, decided, and left
open. Use these to rebuild context quickly at the start of a new session.

Sessions are distinct from git history (which records what changed) — they record _why_ and
_what was considered but not done_.

## Naming convention

```
YYYY-MM-DD-topic-slug.md
```

Examples:

- `2026-05-25-playbook-bootstrap-sections-1-2.md`
- `2026-06-01-personalisation-loop-design.md`
- `2026-06-15-stripe-billing-spike.md`

## Required sections

```markdown
# Session — [Topic]

- **Date:** YYYY-MM-DD
- **Duration:** [approximate]
- **Goal:** [One sentence: what were we trying to accomplish?]
- **Outcome:** COMPLETE | PARTIAL | BLOCKED | ABANDONED

## What was done

- …

## Decisions made (not yet filed as ADRs)

- …

## What was explicitly NOT done (and why)

- …

## Open questions / blockers

- …

## Next session starting point

[One paragraph: what to read and where to pick up.]
```

## When to write a session record

Write a session record when:

- A session results in a non-trivial architectural decision
- Work is interrupted mid-task and will continue in a new session
- Multiple approaches were considered and one was rejected
- A blocker was identified that needs supervisor resolution

Do NOT write a session record for routine bug fixes or small feature additions — git history
and PR descriptions are sufficient.
