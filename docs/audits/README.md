# Audits

Point-in-time reviews of a specific area of the codebase, infrastructure, or process.
Different from a finding (which is a single observation) — an audit is a structured sweep.

## Naming convention

```
YYYY-MM-DD-area-topic.md
```

Examples:

- `2026-05-25-security-headers.md`
- `2026-06-01-api-rate-limits.md`
- `2026-07-15-gdpr-deletion-paths.md`

## Required sections

Every audit file must contain:

1. **Date** — when the audit was conducted
2. **Scope** — what was reviewed (files, endpoints, flows)
3. **Method** — how it was reviewed (manual, automated tool, code read)
4. **Findings** — numbered list; each finding links to or becomes a `docs/findings/` entry
5. **Verdict** — PASS / PASS WITH NOTES / FAIL
6. **Next review date** — suggested cadence for this area

## Cadence

| Area                                | Suggested cadence                  |
| ----------------------------------- | ---------------------------------- |
| Security headers + OWASP            | Quarterly                          |
| GDPR / CCPA deletion paths          | Before any new market launch       |
| Rate limiting coverage              | When new endpoints are added       |
| Dependency vulnerabilities          | Monthly (or via `npm audit` in CI) |
| App Store compliance (iOS 5.1.2(i)) | Before each App Store submission   |
