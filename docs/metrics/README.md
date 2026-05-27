# Metrics

Tracked success metrics, dashboards, and monthly snapshots for PromptPilot.

## Naming convention

```
YYYY-MM-snapshot.md          (monthly metric snapshots)
NNNN-metric-definition.md    (definitions of tracked metrics)
```

Examples:

- `2026-06-snapshot.md`
- `0001-dau-mau-ratio.md`
- `0002-free-to-pro-conversion.md`

## Key metrics to track (from product strategy)

| Metric                           | Target                              | Source                                        |
| -------------------------------- | ----------------------------------- | --------------------------------------------- |
| Day-30 retention                 | ≥ 30%                               | a16z 2025 consumer AI threshold               |
| DAU/MAU ratio                    | ≥ 25% at Month 6, ≥ 35% at Month 12 | a16z 2025                                     |
| Free → Pro conversion            | ≥ 3% of MAU                         | Consumer AI SaaS median                       |
| 6-month paid retention           | ≥ 50%                               | ChatGPT Plus = 71%, Claude Pro = 62% baseline |
| App Store rating                 | ≥ 4.5★                              | PromptKit 4.6★ is the bar to beat             |
| Month-6 MAU                      | 5,000–15,000                        | Calibrated from AIPRM precedent               |
| Prompt improvements / user / day | ≥ 2 (habit signal)                  | Internal target                               |

## Monthly snapshot format

```markdown
# Metrics Snapshot — YYYY-MM

- **Date recorded:** YYYY-MM-DD
- **Recorded by:** [name / role]

| Metric                | Target | Actual | Trend | Notes |
| --------------------- | ------ | ------ | ----- | ----- |
| DAU/MAU               | ≥ 25%  |        |       |       |
| Day-30 retention      | ≥ 30%  |        |       |       |
| Free → Pro conversion | ≥ 3%   |        |       |       |
| 6-mo paid retention   | ≥ 50%  |        |       |       |
| MRR                   |        |        |       |       |
| App Store rating      | ≥ 4.5★ |        |       |       |

## Commentary

[What drove changes this month. What to watch next month.]
```
