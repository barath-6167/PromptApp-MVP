## What does this PR do?

<!-- One sentence. Focus on the WHY, not the what. -->

## Type of change

- [ ] Bug fix
- [ ] Feature / enhancement
- [ ] Chore / maintenance
- [ ] Security fix
- [ ] Compliance (GDPR / CCPA / COPPA / App Store)
- [ ] ADR / documentation only

## Moat check

- [ ] **Moat 1 (mobile-first):** This change works correctly at 360 px and does not require desktop-only dependencies.
- [ ] **Moat 2 (personalisation):** This change does not compromise the personalisation loop or make the product more stateless.
- [ ] N/A — this change does not affect either moat.

## Competitor check

- Does this change make us more like **PromptPerfect** (stateless, no free tier, $20+/mo, no mobile)? `Yes / No`
- Does this change make us more like **AIPRM** (desktop Chrome extension, power-user-only, complex UX)? `Yes / No`

If Yes to either — explain why it's still the right call:

## Security / privacy checklist

- [ ] No secrets or API keys in code or comments
- [ ] New endpoints require JWT auth (`authenticateToken` middleware)
- [ ] New endpoints are rate-limited
- [ ] All SQL uses prepared statements — no string interpolation
- [ ] User prompt text is not logged, stored, or passed outside the configured OpenAI call
- [ ] All queries that touch user data filter by `user_id`
- [ ] No cross-user data leak possible

## Compliance checklist (check all that apply)

- [ ] GDPR: any new user data stored has a deletion path
- [ ] CCPA: California users can still opt out and delete
- [ ] COPPA: no feature targets under-13 users without full COPPA controls
- [ ] iOS 5.1.2(i): onboarding still names the specific LLM provider

## Test coverage

- [ ] `npm test` passes locally
- [ ] `npm run lint` passes locally (or existing errors documented below)
- [ ] UI change tested at 360 px width

## Linked issues

Closes #

## Notes for reviewer

<!-- Anything non-obvious about the implementation, trade-offs made, or what to look at first. -->
