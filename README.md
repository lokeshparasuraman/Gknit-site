# GKNIT — Global Knowledge Network Info Technologies

Full-stack business website, lead management platform, live CMS, and RBAC-protected Admin Portal for **Global Knowledge Network Info Technologies (GKNIT)**.

---

## Tech Stack & Structure

Monorepo managed with `pnpm` workspaces:

```text
gknit-tech/
├── apps/
│   ├── web/                Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4, Motion
│   └── api/                Node.js 20+, TypeScript, Fastify 5, Zod, Argon2id, JWT, OpenAPI/Swagger
├── packages/
│   ├── database/           PostgreSQL + Prisma ORM, SQL migrations, seed script, schema.sql
│   └── shared/             Shared Zod schemas, RBAC permission codes, canonical defaults
├── deploy/
│   ├── linux/
│   │   ├── deploy.sh       One-command Ubuntu Linux build, DB migration & PM2 deploy script
│   │   └── nginx-gknit.conf Production Nginx reverse proxy config (Web + API + Uploads)
│   └── windows/
│       ├── local-dev.ps1   Windows PowerShell local dev launcher
│       └── deploy-prod.ps1 Windows PowerShell production build & PM2 script
├── ecosystem.config.cjs    PM2 process configuration (auto-loads root .env)
└── docs/
    ├── DATABASE_ERD.md     Entity-relationship diagram & schema reference
    ├── API_REFERENCE.md    REST API /api/v1 endpoint reference
    └── DEPLOYMENT.md       Extended operations & security notes
```

### Core Service Pillars (Editable Live in Admin)
1. **Digital Growth & Design** — Graphics Design, AI Video Creation, Web Development, Ecommerce Development, Android App Development
2. **WhatsApp & Automation** — WhatsApp Bulk Messaging, WhatsApp Business API, WhatsApp Automation / Bots, WhatsApp CRM Hosting
3. **Cloud Voice & CCaaS** — Cloud Telephony / CCaaS, Interactive Voice Response (IVR), Bulk Voice Calls, SIP Trunk Infrastructure
4. **CRM & Lead Management** — LeadMithra CRM Integration, Meta / Facebook Ads Engine, Automated Lead Generation, Real-time Sales Analytics

### Key Features
- **Live Website & Interactive Demos**: Home, Solutions, Industries, Insights, Careers, Newsroom, About, Contact, Privacy Policy, and Terms & Conditions—plus interactive WhatsApp, Cloud Voice IVR, and LeadMithra CRM demos.
- **Admin Portal (`/admin` & `/admin/login`)**: Direct-URL-only management console (no public navbar/footer links) for Leads, Services & Images, Careers & Industries, Website CMS pages, Media uploads, Company Settings & Social Links, Users, and Audit Logs.
- **Instant Live Sync**: Every add, edit, or delete in Admin updates PostgreSQL, clears API caches, revalidates Next.js pages, and refreshes open website tabs automatically.
- **Production-Grade Security**: Argon2id password hashing, HS256 JWT in `HttpOnly; SameSite=Lax` cookies, CSRF double-submit tokens, strict startup secret validation (no hardcoded fallback secrets), rate limiting, and RBAC.

---

## Environment Variables (`.env`)

Create a `.env` file in the repository root (`.env` is gitignored and must never be committed).

Generate strong cryptographic secrets first:
```bash
openssl rand -hex 64   # JWT_SECRET (128 hex chars)
openssl rand -hex 64   # COOKIE_SECRET (128 hex chars, must differ from JWT_SECRET)
openssl rand -hex 32   # REVALIDATE_SECRET (64 hex chars)
```

Example `.env` for **local development**:
```env
NODE_ENV=development

# PostgreSQL
POSTGRES_USER=gknit_site
POSTGRES_PASSWORD=your_db_password
POSTGRES_DB=gknit_site
DATABASE_URL="postgresql://gknit_site:your_db_password@localhost:5433/gknit_site"

# Backend API
API_HOST=0.0.0.0
API_PORT=4000
CORS_ORIGIN=http://localhost:3000
PUBLIC_API_URL=http://localhost:4000
UPLOAD_DIR=./uploads
MAX_UPLOAD_SIZE_MB=10

# Frontend (Next.js)
NEXT_PUBLIC_SITE_URL=http://localhost:3000
NEXT_PUBLIC_API_URL=http://localhost:4000
INTERNAL_API_URL=http://127.0.0.1:4000

# Security Secrets (required — placeholders are rejected at startup)
JWT_SECRET=<paste-128-char-hex-1>
COOKIE_SECRET=<paste-128-char-hex-2>
REVALIDATE_SECRET=<paste-64-char-hex>
SESSION_TTL_SECONDS=604800
COOKIE_SECURE=false

# Initial Admin Seed (only used when running pnpm db:seed)
SEED_ADMIN_EMAIL=admin@gknit.co.in
SEED_ADMIN_PASSWORD=<strong-password-min-12-chars>
SEED_ADMIN_NAME=GKNIT Administrator
```

> **Production changes**: Set `NODE_ENV=production`, `COOKIE_SECURE=true`, `API_HOST=127.0.0.1`, and replace `http://localhost:3000` / `http://localhost:4000` with `https://yourdomain.com` (keep `INTERNAL_API_URL=http://127.0.0.1:4000`).

---

## Local Development (Windows / macOS / Linux)

### Prerequisites
- Node.js `>= 20`
- `pnpm` (`npm install -g pnpm`)
- PostgreSQL 16 (Docker, local install, Neon, or SSH tunnel to your Linux server DB)

### 1. Connect PostgreSQL
Choose one:
- **SSH Tunnel to your live Linux server DB**:
  ```powershell
  ssh -L 5433:127.0.0.1:5432 user@YOUR_SERVER_IP -N
  ```
- **Local Docker PostgreSQL**:
  ```powershell
  docker run -d --name gknit-local-pg -e POSTGRES_USER=gknit_site -e POSTGRES_PASSWORD=your_db_password -e POSTGRES_DB=gknit_site -p 5433:5432 postgres:16-alpine
  ```

### 2. Install, Migrate & Seed
```bash
pnpm install
pnpm db:generate
pnpm db:migrate:deploy
pnpm db:seed
```

### 3. Run Locally
```bash
pnpm dev
```
- **Website**: `http://localhost:3000`
- **Admin Portal**: `http://localhost:3000/admin/login`
- **API Health**: `http://localhost:4000/api/v1/health`
- **Swagger Docs**: `http://localhost:4000/api/v1/docs`

---

## Ubuntu Linux Production Deployment

### 1. Server Prerequisites (Ubuntu 22.04 / 24.04)
```bash
sudo apt update && sudo apt upgrade -y
sudo apt install -y curl git nginx certbot python3-certbot-nginx postgresql postgresql-contrib

curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs
sudo npm install -g pnpm pm2
```

### 2. Create PostgreSQL Database
```bash
sudo -u postgres psql -c "CREATE USER gknit_site WITH PASSWORD 'STRONG_DB_PASSWORD';"
sudo -u postgres psql -c "CREATE DATABASE gknit_site OWNER gknit_site;"
```
*(Optional: restore an existing dump with `psql "$DATABASE_URL" < packages/database/gknit-full-dump.sql`.)*

### 3. Clone & Deploy
> **Important**: Never copy `node_modules`, `.next`, or `dist` from Windows to Ubuntu—always clone via Git or let `ubuntu-deploy.sh` reinstall clean Linux packages.

```bash
sudo mkdir -p /var/www/gknit-tech
sudo chown -R $USER:$USER /var/www/gknit-tech
cd /var/www/gknit-tech
git clone <YOUR_REPO_URL> .

# Create production .env with fresh openssl secrets and your domain
nano .env

# Run one-command Ubuntu deploy (add RUN_SEED=true on first install if not restoring a dump)
chmod +x deploy/linux/deploy.sh
RUN_SEED=true ./deploy/linux/deploy.sh

# Persist PM2 across server reboots
pm2 startup
pm2 save
```

### 4. Configure Custom Domain & Free HTTPS (Nginx + Certbot)
```bash
sudo cp deploy/linux/nginx-gknit.conf /etc/nginx/sites-available/gknit
sudo sed -i 's/yourdomain.com/YOUR_ACTUAL_DOMAIN/g' /etc/nginx/sites-available/gknit
sudo ln -sf /etc/nginx/sites-available/gknit /etc/nginx/sites-enabled/
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t && sudo systemctl reload nginx

# Issue auto-renewing Let's Encrypt SSL certificate
sudo certbot --nginx -d YOUR_ACTUAL_DOMAIN -d www.YOUR_ACTUAL_DOMAIN

# Lock firewall to HTTP/HTTPS + SSH only
sudo ufw allow 'Nginx Full'
sudo ufw allow OpenSSH
sudo ufw enable
```

---

## Common Scripts

| Command | Description |
| :--- | :--- |
| `pnpm dev` | Run Fastify API and Next.js Web in parallel |
| `pnpm dev:api` / `pnpm dev:web` | Run only Backend API or Frontend Web |
| `pnpm build` | Build `@gknit/shared`, `@gknit/database`, `@gknit/api`, and `@gknit/web` |
| `pnpm typecheck` | Type-check all packages |
| `pnpm db:generate` | Generate Prisma Client |
| `pnpm db:migrate:deploy` | Apply production SQL migrations |
| `pnpm db:seed` | Seed initial roles, services, CMS pages, and admin user |
| `pnpm pm2:start` / `pnpm pm2:restart` | Start or reload production processes via `ecosystem.config.cjs` |

---

## Security & Secret Rotation
- `JWT_SECRET`, `COOKIE_SECRET`, and `REVALIDATE_SECRET` do not auto-rotate; rotate them manually in `.env` every 3–6 months (or if compromised) using `openssl rand -hex 64`, then run `pnpm pm2:restart`.
- Change the default admin password immediately after your first login at `/admin/login`.
