# GKNIT — Global Knowledge Network Info Technologies

Full-stack business website, user account portal, careers & applicant workspace, and live Admin CMS for **Global Knowledge Network Info Technologies (GKNIT)**.

---

## Project Structure

Monorepo managed with **npm workspaces**:

```text
gknit/
├── apps/
│   ├── web/            Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4
│   └── api/            Node.js 20+, TypeScript, Fastify 5, Zod, Prisma
├── packages/
│   ├── database/       PostgreSQL + Prisma schema, migrations, and seed script
│   └── shared/         Shared validation schemas, roles, and defaults
├── scripts/
│   ├── dev.sh          Linux dev launcher (loads .env, builds shared, migrates DB, calls dev.mjs)
│   ├── dev.mjs         Cross-platform runner that starts API + Web together in one terminal
│   └── deploy.sh       Linux production deploy (installs deps, migrates DB, builds, starts/restarts PM2)
├── deploy/windows/     Windows PowerShell dev & production scripts
├── docs/               API, database ERD, and deployment docs
└── ecosystem.config.cjs
```

---

## Key Features

- **Public Website** — Home, Industries, Services, Insights, Careers, Newsroom, About, Contact, Letterpad, Privacy Policy, and Terms.
- **User Accounts (`/account`)** — Sign up (unique email and 10-digit mobile number), sign in, mobile OTP password reset, profile details, resume upload, and **My Applications**.
- **Employee Login (`/employee-login`)** — Dedicated role-based login for authorized staff.
- **Admin Portal (`/admin`)** — Live side-by-side PC & mobile preview with modal editors for:
  - **Home**, **Industries**, **Services**, **Insights**, **Careers & Applicants**, **Newsroom**, **About**, and **Footer**
  - **Access** — Manage employees, website users, and activity logs
  - **Applicants** — Inline PDF resume viewer, hiring stages, email/WhatsApp/call/interview outreach, and discussion notes

---

## Quick Start (Linux)

### 1. Prerequisites
- Node.js `>= 20`
- PostgreSQL database (local or hosted)

### 2. Environment Setup
Create a `.env` file in the repository root (`.env` is gitignored — never commit secrets):

```env
NODE_ENV=development

# Database
DATABASE_URL="postgresql://USER:PASSWORD@HOST/DB?sslmode=require"

# API
API_HOST=127.0.0.1
API_PORT=4100
CORS_ORIGIN=http://localhost:3100
PUBLIC_API_URL=http://localhost:4100
UPLOAD_DIR=./uploads
MAX_UPLOAD_SIZE_MB=10

# Web
WEB_PORT=3100
NEXT_PUBLIC_SITE_URL=http://localhost:3100
NEXT_PUBLIC_API_URL=http://localhost:4100
INTERNAL_API_URL=http://127.0.0.1:4100

# Secrets (generate your own random values)
JWT_SECRET=<your-jwt-secret>
COOKIE_SECRET=<your-cookie-secret>
REVALIDATE_SECRET=<your-revalidate-secret>
SESSION_TTL_SECONDS=604800
COOKIE_SECURE=false

# Optional SMS webhook for OTP password resets
SMS_WEBHOOK_URL=

# Initial Admin Seed (only used with --seed)
SEED_ADMIN_EMAIL=admin@example.com
SEED_ADMIN_PASSWORD=<strong-password-min-8-chars>
SEED_ADMIN_NAME=GKNIT Administrator
```

Generate a random secret:
```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

### 3. Install & Run
```bash
npm install
bash scripts/dev.sh
```

To also seed a brand-new empty database:
```bash
bash scripts/dev.sh --seed
```

### 4. Local URLs
| Area | URL |
| :--- | :--- |
| Website | `http://localhost:3100` |
| User Account | `http://localhost:3100/account` |
| Employee Login | `http://localhost:3100/employee-login` |
| API Health | `http://localhost:4100/api/v1/health` |
| API Docs | `http://localhost:4100/api/v1/docs` |

If running on a remote Linux server without open ports, forward them from your local machine:
```bash
ssh -N -L 3100:127.0.0.1:3100 -L 4100:127.0.0.1:4100 USER@SERVER_IP
```

---

## Common Commands

| Command | Description |
| :--- | :--- |
| `bash scripts/dev.sh` | Load `.env`, build shared, run Prisma generate + migrate, start API & Web |
| `npm run dev` | Start API and Web in parallel |
| `npm run build` | Build all workspaces |
| `npm run typecheck` | Type-check all workspaces |
| `npm run db:generate` | Generate Prisma Client |
| `npm run db:migrate:deploy` | Apply database migrations |
| `npm run db:seed` | Seed initial data manually |
| `npm run pm2:start` | Start production processes via PM2 |

---

## Scripts Overview (`scripts/`)

| Script | Purpose | When to use |
| :--- | :--- | :--- |
| `bash scripts/dev.sh` | Loads `.env`, builds `@gknit/shared`, runs Prisma generate + migrate, then launches `scripts/dev.mjs`. | Daily development on Linux (`bash scripts/dev.sh --seed` for a fresh empty DB). |
| `node scripts/dev.mjs` (`npm run dev`) | Starts **`@gknit/api`** and **`@gknit/web`** in parallel in one terminal (Windows & Linux) and stops both cleanly on `Ctrl+C`. | Called automatically by `dev.sh`, or run directly when `.env` and DB are already ready. |
| `bash scripts/deploy.sh` | Installs deps (`npm ci`), builds `@gknit/shared`, migrates DB, builds API + Web, and starts/restarts PM2 for **`https://www.gknit.co.in`**. | Deploying or updating the live production Linux server (`--seed` only for a brand-new empty DB). |

---

## Production (`https://www.gknit.co.in`)

Set these values in your server `.env` before deploying:

```env
NODE_ENV=production
COOKIE_SECURE=true
API_PORT=4001
WEB_PORT=3001
CORS_ORIGIN=https://www.gknit.co.in,https://gknit.co.in
NEXT_PUBLIC_SITE_URL=https://www.gknit.co.in
NEXT_PUBLIC_API_URL=https://www.gknit.co.in
PUBLIC_API_URL=https://www.gknit.co.in
INTERNAL_API_URL=http://127.0.0.1:4001
```

Reverse-proxy `www.gknit.co.in` (HTTPS) to Next.js on `127.0.0.1:3001` (Next.js already proxies `/api/v1/*` and `/uploads/*` to `127.0.0.1:4001`), then run:

```bash
bash scripts/deploy.sh
```

---

## Security Notes
- Never commit `.env`, API keys, database credentials, or uploaded files.
- Use `COOKIE_SECURE=true` and `NODE_ENV=production` when serving over HTTPS.
- Passwords require at least 8 characters with uppercase, lowercase, a number, and a special character.
