#!/usr/bin/env bash
# PromptPilot — Oracle Cloud Always Free VM setup
# Run this once on a fresh Ubuntu 22.04 Arm A1 instance:
#   bash <(curl -fsSL https://raw.githubusercontent.com/barath-6167/Barath-PromptpilotTake2/main/scripts/oracle-setup.sh)
# Or after cloning:
#   bash scripts/oracle-setup.sh
set -euo pipefail

RED='\033[0;31m'; GREEN='\033[0;32m'; YELLOW='\033[1;33m'; BLUE='\033[0;34m'; NC='\033[0m'
info()    { echo -e "${BLUE}[INFO]${NC} $*"; }
success() { echo -e "${GREEN}[OK]${NC} $*"; }
warn()    { echo -e "${YELLOW}[WARN]${NC} $*"; }
die()     { echo -e "${RED}[FAIL]${NC} $*"; exit 1; }

echo ""
echo "=================================================="
echo "  PromptPilot — Oracle VM Setup"
echo "=================================================="
echo ""

# ── 0. Pre-flight ──────────────────────────────────────────────────────
[[ "$(uname -m)" == "aarch64" ]] || warn "Expected Arm64 (aarch64). Continuing anyway."
[[ "$EUID" -ne 0 ]] || die "Do not run as root. Run as the 'ubuntu' user."
ping -c1 google.com &>/dev/null || die "No internet connection."

# ── 1. System packages ─────────────────────────────────────────────────
info "Installing system packages..."
sudo apt-get update -qq
sudo apt-get install -y -qq \
  git curl wget unzip sqlite3 \
  debian-keyring debian-archive-keyring apt-transport-https \
  ufw fail2ban

# ── 2. Node 22 via nvm ─────────────────────────────────────────────────
info "Installing nvm + Node 22..."
if [ ! -d "$HOME/.nvm" ]; then
  curl -fsSL https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.7/install.sh | bash
fi
export NVM_DIR="$HOME/.nvm"
# shellcheck disable=SC1091
source "$NVM_DIR/nvm.sh"
nvm install 22
nvm use 22
nvm alias default 22
NODE_VER=$(node --version)
success "Node $NODE_VER installed"

# ── 3. pm2 ─────────────────────────────────────────────────────────────
info "Installing pm2..."
npm install -g pm2 --silent
success "pm2 $(pm2 --version) installed"

# ── 4. Caddy ───────────────────────────────────────────────────────────
info "Installing Caddy..."
if ! command -v caddy &>/dev/null; then
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' \
    | sudo gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' \
    | sudo tee /etc/apt/sources.list.d/caddy-stable.list > /dev/null
  sudo apt-get update -qq
  sudo apt-get install -y -qq caddy
fi
success "Caddy $(caddy version) installed"

# ── 5. App directory ───────────────────────────────────────────────────
APP_DIR="/app"
info "Cloning repo into $APP_DIR..."
if [ -d "$APP_DIR/.git" ]; then
  info "Repo already present — pulling latest..."
  git -C "$APP_DIR" pull --ff-only
else
  sudo git clone https://github.com/barath-6167/Barath-PromptpilotTake2.git "$APP_DIR"
  sudo chown -R ubuntu:ubuntu "$APP_DIR"
fi
cd "$APP_DIR"
success "Repo ready at $APP_DIR"

# ── 6. Dependencies ────────────────────────────────────────────────────
info "Installing npm dependencies (production only)..."
npm ci --omit=dev --silent
success "Dependencies installed"

# ── 7. Data directory ──────────────────────────────────────────────────
info "Setting up /data directory..."
sudo mkdir -p /data
sudo chown ubuntu:ubuntu /data
success "/data ready (SQLite will live here)"

# ── 8. .env setup ──────────────────────────────────────────────────────
echo ""
echo "=================================================="
echo "  STEP 8 — Fill in your environment variables"
echo "=================================================="
if [ ! -f "$APP_DIR/.env" ]; then
  cp "$APP_DIR/.env.example" "$APP_DIR/.env"
  warn ".env created from template. You MUST fill it in now."
else
  warn ".env already exists — review it to make sure values are correct."
fi

echo ""
echo "Opening .env in nano. Fill in ALL values, then press Ctrl+X → Y → Enter to save."
echo ""
echo "Key values to set:"
echo "  PORT=5173"
echo "  NODE_ENV=production"
echo "  DATA_DIR=/data"
echo "  APP_URL=https://YOUR_DOMAIN_HERE  (update after DNS)"
echo "  JWT_SECRET=<32+ char random string>"
echo "  OPENAI_API_KEY=<your key from Railway Variables>"
echo "  FIREBASE_* — copy from Railway Variables"
echo "  EMAIL_FROM + EMAIL_PASSWORD"
echo ""
read -rp "Press Enter to open .env now..." _
nano "$APP_DIR/.env"

# Validate minimum required vars
source "$APP_DIR/.env"
[[ -z "${JWT_SECRET:-}" ]]       && die "JWT_SECRET is empty in .env"
[[ -z "${OPENAI_API_KEY:-}" ]]   && die "OPENAI_API_KEY is empty in .env"
[[ "${#JWT_SECRET}" -lt 32 ]]    && die "JWT_SECRET must be at least 32 characters"
success ".env validated"

# ── 9. pm2 process ─────────────────────────────────────────────────────
info "Starting app with pm2..."
pm2 delete promptpilot 2>/dev/null || true
pm2 start "$APP_DIR/server.js" \
  --name promptpilot \
  --log /var/log/promptpilot.log \
  --time \
  --restart-delay=3000 \
  --max-restarts=10
pm2 save

# pm2 startup (auto-start on reboot)
info "Configuring pm2 startup..."
PM2_STARTUP=$(pm2 startup | grep "sudo env" || true)
if [ -n "$PM2_STARTUP" ]; then
  eval "$PM2_STARTUP"
  pm2 save
fi
success "pm2 process running"

# ── 10. Health check ───────────────────────────────────────────────────
info "Waiting for app to be ready..."
sleep 3
HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" "http://localhost:5173/health" || echo "000")
if [[ "$HTTP_CODE" == "200" ]]; then
  success "Health check passed — app is responding on port 5173"
else
  warn "Health check returned HTTP $HTTP_CODE — check logs: pm2 logs promptpilot"
fi

# ── 11. Caddy (HTTPS reverse proxy) ────────────────────────────────────
echo ""
echo "=================================================="
echo "  STEP 11 — HTTPS domain setup"
echo "=================================================="
echo ""
echo "Enter your domain (e.g. promptpilot.app)."
echo "Leave blank to skip — you can re-run this section later."
read -rp "Domain: " DOMAIN

if [ -n "$DOMAIN" ]; then
  sudo tee /etc/caddy/Caddyfile > /dev/null <<EOF
${DOMAIN}, www.${DOMAIN} {
    reverse_proxy localhost:5173
    encode gzip
    header {
        Strict-Transport-Security "max-age=31536000; includeSubDomains"
        X-Content-Type-Options nosniff
        X-Frame-Options DENY
        Referrer-Policy strict-origin-when-cross-origin
    }
}
EOF
  sudo systemctl reload caddy
  sudo systemctl enable caddy
  success "Caddy configured for $DOMAIN — SSL certificate will be issued on first request"
  info "Make sure your domain's A record points to this server's public IP before testing HTTPS"
else
  warn "Skipped domain setup. Run: sudo nano /etc/caddy/Caddyfile when ready."
fi

# ── 12. Firewall ───────────────────────────────────────────────────────
info "Configuring UFW firewall..."
sudo ufw --force reset > /dev/null
sudo ufw default deny incoming > /dev/null
sudo ufw default allow outgoing > /dev/null
sudo ufw allow 22/tcp   comment 'SSH'    > /dev/null
sudo ufw allow 80/tcp   comment 'HTTP'   > /dev/null
sudo ufw allow 443/tcp  comment 'HTTPS'  > /dev/null
# Oracle also needs iptables rules (UFW alone isn't enough on Oracle VMs)
# Must insert at position 5 — before Oracle's default REJECT rule at position 5
sudo iptables -I INPUT 5 -p tcp --dport 80  -j ACCEPT
sudo iptables -I INPUT 5 -p tcp --dport 443 -j ACCEPT
# Persist iptables
sudo apt-get install -y -qq iptables-persistent
sudo netfilter-persistent save
sudo ufw --force enable > /dev/null
success "Firewall configured (22, 80, 443 open)"

# ── 13. fail2ban (SSH brute-force protection) ──────────────────────────
info "Enabling fail2ban..."
sudo systemctl enable fail2ban --now
success "fail2ban active — SSH brute-force protection on"

# ── 14. Daily SQLite backup to local /data/backups ─────────────────────
info "Backup is handled in-process (runDailyBackup in server.js — already deployed)"
success "Backups will appear in /data/backups/ after first midnight"

# ── 15. Summary ────────────────────────────────────────────────────────
PUBLIC_IP=$(curl -s ifconfig.me || echo "unknown")
echo ""
echo "=================================================="
echo -e "  ${GREEN}Setup complete!${NC}"
echo "=================================================="
echo ""
echo "  Server IP   : $PUBLIC_IP"
echo "  App port    : 5173 (internal)"
[ -n "${DOMAIN:-}" ] && echo "  Domain      : https://$DOMAIN"
echo "  Health      : http://$PUBLIC_IP/health (direct, bypasses Caddy)"
echo "  Logs        : pm2 logs promptpilot"
echo "  Restart     : pm2 restart promptpilot"
echo "  Update app  : cd /app && git pull && npm ci --omit=dev && pm2 restart promptpilot"
echo ""
echo "  Next steps:"
echo "  1. Point your domain A record → $PUBLIC_IP"
echo "  2. Add your domain to Firebase Console → Auth → Authorized domains"
echo "  3. Update APP_URL in /app/.env → pm2 restart promptpilot"
[ -z "${DOMAIN:-}" ] && echo "  4. Re-run: sudo nano /etc/caddy/Caddyfile  (add your domain)"
echo ""
