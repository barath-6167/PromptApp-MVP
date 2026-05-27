# Architecture Decision Records

We use the **Nygard format** (Michael Nygard, "Documenting Architecture Decisions", 2011).
Each ADR is a short, numbered Markdown file that captures one architectural decision:
its context, the options considered, the choice made, and the consequences.

ADRs are **append-only and immutable once accepted.** If a decision is reversed, write a new
ADR that supersedes the old one and link them both ways. Never delete or edit an accepted ADR.

---

## File naming

```
docs/decisions/NNNN-slug-in-kebab-case.md
```

- `NNNN` — zero-padded four-digit sequence number, starting at `0001`.
- `0000-template.md` — the blank template; never counted in the sequence.
- Draft ADRs live in `docs/decisions/decision-drafts/` until they reach **Accepted** or
  **Rejected** status, then move to `docs/decisions/`.

---

## Status values

| Status                 | Meaning                                    |
| ---------------------- | ------------------------------------------ |
| **Draft**              | Proposed; under discussion                 |
| **Accepted**           | Adopted; the system reflects this decision |
| **Rejected**           | Considered and declined                    |
| **Deprecated**         | No longer relevant; system has moved on    |
| **Superseded by NNNN** | Replaced by a later ADR                    |

---

## Index

| ADR                                                | Title                                               | Status   | Date       |
| -------------------------------------------------- | --------------------------------------------------- | -------- | ---------- |
| [0001](0001-stack-express-sqlite-vanilla-react.md) | Stack: Express + SQLite + Vanilla React + Capacitor | Accepted | 2026-05-25 |
