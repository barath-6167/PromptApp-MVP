# Runbook 0003 — Migrate from Railway to Oracle Cloud Always Free

**GitHub issue:** #9  
**Deadline:** Before Railway $5 trial credit expires (~30 days from first deploy)  
**Current URL:** `promptpilot-production-8460.up.railway.app`

---

## Why Oracle

|               | Railway             | Oracle Cloud Always Free                                                                                                |
| ------------- | ------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Cost          | $5 credit then paid | Permanently free                                                                                                        |
| Time limit    | ~30 days on trial   | None                                                                                                                    |
| VM spec       | Shared              | 1 OCPU (Ampere A1), 6 GB RAM                                                                                            |
| Block storage | Volume available    | 200 GB free                                                                                                             |
| HTTPS         | Automatic           | Via Caddy (automatic Let's Encrypt)                                                                                     |
| Catch         | —                   | Requires PAYG upgrade to prevent 7-day idle reclamation (free within Always Free limits — no charge unless you go over) |

---

## Part 1 — Supervisor actions (you must do these first)

### 1.1 Create Oracle Cloud account

1. Go to [cloud.oracle.com](https://cloud.oracle.com) → Sign Up
2. Complete identity verification
3. **Important:** After creating the account, go to **Billing → Upgrade to Pay As You Go**. This is required to prevent Oracle from reclaiming your VM after 7 days of idle. You will not be charged as long as you stay within Always Free limits (1 Ampere VM + 200 GB block storage).

### 1.2 Provision the VM

1. Compute → Instances → Create Instance
2. **Name:** `promptpilot-prod`
3. **Image:** Ubuntu 22.04 (Canonical)
4. **Shape:** VM.Standard.A1.Flex — 1 OCPU, 6 GB RAM (**Always Free eligible**)
5. **Boot volume:** 50 GB (included in Always Free)
6. **SSH key:** Upload your public key (or generate a new pair and save the private key)
7. Click Create

### 1.3 Open firewall ports

In your VCN (Virtual Cloud Network) Security List, add inbound rules:

| Protocol | Port | Source    | Purpose                   |
| -------- | ---- | --------- | ------------------------- |
| TCP      | 22   | 0.0.0.0/0 | SSH                       |
| TCP      | 80   | 0.0.0.0/0 | HTTP (redirects to HTTPS) |
| TCP      | 443  | 0.0.0.0/0 | HTTPS                     |

Also open ports in the VM's OS firewall:

```bash
sudo iptables -I INPUT -p tcp --dport 80 -j ACCEPT
sudo iptables -I INPUT -p tcp --dport 443 -j ACCEPT
sudo netfilter-persistent save
```

### 1.4 Create and attach a block volume (for persistent SQLite data)

1. Block Storage → Create Block Volume → 50 GB → same availability domain as VM → Create
2. Compute → Instances → select `promptpilot-prod` → Attached block volumes → Attach volume
3. Choose **Paravirtualized** attachment. Note the device path (usually `/dev/sdb`)
4. Format and mount:
   ```bash
   sudo mkfs.ext4 /dev/sdb
   sudo mkdir -p /data
   sudo mount /dev/sdb /data
   echo '/dev/sdb /data ext4 defaults,nofail 0 2' | sudo tee -a /etc/fstab
   sudo chown ubuntu:ubuntu /data
   ```

---

## Part 2 — Server setup (run on the Oracle VM via SSH)

```bash
ssh ubuntu@<oracle-public-ip>
```

### 2.1 Install Node 22 via nvm

```bash
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.7/install.sh | bash
source ~/.bashrc
nvm install 22
nvm use 22
nvm alias default 22
node --version  # should print v22.x.x
```

### 2.2 Clone the repo and install dependencies

```bash
git clone https://github.com/barath-6167/Barath-PromptpilotTake2.git /app
cd /app
npm ci --omit=dev
```

### 2.3 Create the `.env` file

```bash
cp .env.example .env
nano .env
```

Copy all values from Railway → Variables tab into this file. Key values to set:

- `PORT=5173`
- `NODE_ENV=production`
- `DATA_DIR=/data`
- `JWT_SECRET=<same strong secret as Railway>`
- `OPENAI_API_KEY=<your key>`
- `FIREBASE_*` credentials
- `EMAIL_FROM` and `EMAIL_PASSWORD`
- `APP_URL=https://your-domain.com` (update after DNS cutover)

### 2.4 Install and configure pm2

```bash
npm install -g pm2
cd /app
pm2 start server.js --name promptpilot
pm2 startup  # copy and run the printed command (looks like: sudo env PATH=... pm2 startup ...)
pm2 save
```

Verify the app is running:

```bash
pm2 status
curl http://localhost:5173/health
# Expected: {"status":"ok",...}
```

### 2.5 Install Caddy for HTTPS

```bash
sudo apt install -y debian-keyring debian-archive-keyring apt-transport-https curl
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' \
  | sudo gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' \
  | sudo tee /etc/apt/sources.list.d/caddy-stable.list
sudo apt update && sudo apt install caddy
```

Create `/etc/caddy/Caddyfile`:

```
your-domain.com {
    reverse_proxy localhost:5173
}
```

Reload Caddy:

```bash
sudo systemctl reload caddy
sudo systemctl enable caddy
```

Caddy automatically provisions a Let's Encrypt certificate on first request.

---

## Part 3 — Migrate SQLite data from Railway

### 3.1 Download the database from Railway

On your local machine (or Railway shell):

```bash
# In Railway shell:
cp /data/users.db /tmp/users-migration.db

# On your local machine, download via Railway CLI:
railway run cp /data/users.db /tmp/users-migration.db
# Then download from the Railway file browser, or use:
railway shell  # then scp out
```

### 3.2 Copy to Oracle

```bash
scp /path/to/users-migration.db ubuntu@<oracle-ip>:/data/users.db
```

### 3.3 Verify integrity on Oracle

```bash
sqlite3 /data/users.db "PRAGMA integrity_check;"
# Expected: ok
sqlite3 /data/users.db "SELECT COUNT(*) FROM users;"
# Expected: number matching your Railway user count
```

Restart the app to pick up the migrated DB:

```bash
pm2 restart promptpilot
```

---

## Part 4 — DNS cutover

1. Log in to your domain registrar
2. Create an **A record**: `@` → Oracle public IP (and `www` → same IP if needed)
3. TTL: 300 seconds (5 min) — allows fast rollback

Update `APP_URL` in the Oracle `.env`:

```bash
nano /app/.env
# Change APP_URL=https://promptpilot-production-8460.up.railway.app
# To:   APP_URL=https://your-domain.com
pm2 restart promptpilot
```

Update Firebase authorized domains:

- Firebase Console → Authentication → Settings → Authorized domains
- Add `your-domain.com`
- Keep the Railway domain until traffic fully migrates

---

## Part 5 — Verification checklist

Run these after DNS propagates (check with `dig your-domain.com`):

- [ ] `curl https://your-domain.com/health` returns `{"status":"ok",...}`
- [ ] Open app in browser → sign in with Google
- [ ] Generate a prompt → confirm it works
- [ ] Check Sentry dashboard → no new errors
- [ ] Check pm2 logs: `pm2 logs promptpilot --lines 50`
- [ ] Check backup runs: look for `[backup] completed` in logs after startup

---

## Part 6 — Decommission Railway

Wait 48 hours after Oracle is confirmed healthy, then:

1. Railway dashboard → select the `chic-passion` service → Settings → Delete service
2. This stops billing (no more credit usage)
3. Remove the Railway domain from Firebase authorized domains

---

## Rollback plan

If Oracle has problems within the first 48 hours:

1. Re-point DNS A record back to Railway's IP (check Railway dashboard for the IP)
2. Railway service is still running — traffic resumes immediately
3. Investigate the Oracle issue before retrying
