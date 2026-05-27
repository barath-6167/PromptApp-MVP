#!/usr/bin/env bash
# Configures the GitHub Projects v2 board columns for Barath/PromptpilotTake2.
# Run after the Projects v2 board is created by the supervisor.
# See docs/SUPERVISOR_TODO.md → Tier 1 → Projects v2 board.
#
# Usage:
#   PROJECT_NUMBER=<number> bash scripts/setup-board-states.sh
#
# The project number appears in the board URL:
#   https://github.com/orgs/Barath/projects/<number>

set -euo pipefail

REPO="Barath/PromptpilotTake2"
PROJECT_NUMBER="${PROJECT_NUMBER:?Set PROJECT_NUMBER env var to the Projects v2 board number}"

echo "→ Board setup for project #$PROJECT_NUMBER in $REPO"
echo "   (GitHub Projects v2 column management is not yet fully supported by gh CLI)"
echo "   Manually create these columns in the board UI:"
echo ""
echo "   1. Inbox         — new issues land here via intake-validate.yml"
echo "   2. Backlog        — triaged; not yet scheduled"
echo "   3. This Sprint    — committed for current week"
echo "   4. In Progress    — assigned and actively being worked"
echo "   5. In Review      — PR open"
echo "   6. Done           — merged or closed in this sprint"
echo "   7. Blocked        — needs external input or decision"
echo ""
echo "   Once created, update .github/workflows/intake-validate.yml"
echo "   with the correct PROJECT_NUMBER ($PROJECT_NUMBER)."
