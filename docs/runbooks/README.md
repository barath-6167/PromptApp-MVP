# Runbooks

Step-by-step operational procedures for deploying, maintaining, and recovering PromptPilot.
A runbook must be executable by someone unfamiliar with the system in a stressful situation.
Write every step as an imperative command. Never assume the reader knows the context.

## Naming convention

```
NNNN-slug-in-kebab-case.md
```

Examples:

- `0001-deploy-to-fly.md`
- `0002-rollback-fly-release.md`
- `0003-restore-sqlite-backup.md`
- `0004-rotate-jwt-secret.md`
- `0005-rotate-openai-api-key.md`
- `0006-add-new-admin-user.md`

## Required sections

````markdown
# NNNN — [Title]

- **Last verified:** YYYY-MM-DD
- **Estimated time:** [e.g. 10 minutes]
- **Risk level:** Low | Medium | High | Destructive
- **Prerequisites:** [access, tools, env vars needed]

## When to use this runbook

[One sentence: the triggering condition.]

## Steps

1. [Imperative command]
   ```bash
   fly deploy --app promptpilot
   ```
````

2. [Next step]
   …

## Verification

How to confirm the procedure succeeded.

## Rollback

If something goes wrong, how to undo this procedure.

## Notes

Edge cases, warnings, or things that have gone wrong before.

```

## Priority runbooks to write (not yet created)

- [ ] `0001-deploy-to-fly.md` — standard deploy procedure
- [ ] `0002-rollback-fly-release.md` — roll back a bad deploy
- [ ] `0003-rotate-jwt-secret.md` — invalidates all existing sessions
- [ ] `0004-rotate-openai-api-key.md` — zero-downtime key rotation
- [ ] `0005-gdpr-user-deletion.md` — delete all data for a given user_id
```
