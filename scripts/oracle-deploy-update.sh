#!/usr/bin/env bash
# PromptPilot — redeploy latest code to Oracle VM (run from your local machine)
# Usage: bash scripts/oracle-deploy-update.sh ubuntu@<oracle-ip>
set -euo pipefail

GREEN='\033[0;32m'; BLUE='\033[0;34m'; NC='\033[0m'
info()    { echo -e "${BLUE}[INFO]${NC} $*"; }
success() { echo -e "${GREEN}[OK]${NC} $*"; }

TARGET="${1:-}"
[[ -z "$TARGET" ]] && { echo "Usage: $0 ubuntu@<oracle-ip>"; exit 1; }

info "Deploying latest code to $TARGET..."

ssh "$TARGET" bash <<'REMOTE'
set -euo pipefail
export NVM_DIR="$HOME/.nvm"
source "$NVM_DIR/nvm.sh"
cd /app
git pull --ff-only
npm ci --omit=dev --silent
pm2 restart promptpilot
sleep 2
HTTP=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:5173/health || echo 000)
echo "Health check: HTTP $HTTP"
[[ "$HTTP" == "200" ]] && echo "Deploy successful" || echo "WARN: health check returned $HTTP — check: pm2 logs promptpilot"
REMOTE

success "Done — $TARGET is running the latest code"
