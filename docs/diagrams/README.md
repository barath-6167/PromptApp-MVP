# Diagrams

Architecture, flow, and sequence diagrams for PromptPilot.

## Naming convention

```
NNNN-slug-in-kebab-case.md   (or .png / .svg for raster/vector exports)
```

`NNNN` is a zero-padded sequence number. Diagrams are not date-stamped (use git log for history).

Examples:

- `0001-system-architecture.md`
- `0002-auth-flow.md`
- `0003-prompt-generation-sequence.md`
- `0004-capacitor-pwa-bridge.md`

## Format

Prefer **Mermaid** code blocks inside `.md` files — they render in GitHub and most editors
without tooling.

````markdown
```mermaid
sequenceDiagram
  participant User
  participant PWA
  ...
```
````

For diagrams that cannot be expressed in Mermaid (e.g. hand-drawn architecture sketches),
commit a `.png` or `.svg` with the same name prefix and a companion `.md` describing it.

## Required header for each diagram file

```markdown
# NNNN — [Title]

- **Last updated:** YYYY-MM-DD
- **Scope:** [What system or flow this covers]
- **Status:** Current | Stale | Superseded by NNNN
```
