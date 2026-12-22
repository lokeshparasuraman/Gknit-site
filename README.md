# GKNIT — Global Knowledge Network Info Technologies

Full-stack business website, lead management platform, live page editor, and RBAC-protected Admin Portal for **Global Knowledge Network Info Technologies (GKNIT)**.

---

## Tech Stack & Project Structure

Monorepo managed with **npm workspaces** (Windows-ready):

```text
gknit-tech/
├── apps/
│   ├── web/                 Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4, Motion
│   └── api/                 Node.js 20+, TypeScript, Fastify 5, Zod, Argon2id, JWT, OpenAPI/Swagger
├── packages/
│   ├── database/            PostgreSQL + Prisma ORM, SQL migrations, seed script
│   └── shared/              Shared Zod schemas, RBAC permissions, canonical defaults
├── deploy/
│   └── windows/
│       ├── local-dev.ps1    Windows PowerShell local dev launcher
│       └── deploy-prod.ps1  Windows PowerShell production build & PM2 launcher
├── scripts/
│   └── dev.mjs              Cross-platform parallel dev runner (API + Web)
├── ecosystem.config.cjs     PM2 process manager config (auto-loads root .env)
└── docs/
    ├── DATABASE_ERD.md      Entity-relationship diagram & schema reference
    ├── API_REFERENCE.md     REST API /api/v1 endpoint reference
    └── DEPLOYMENT.md        Operations & security notes
```

### Core Service Pillars (Editable Live in Admin)
1. **Digital Growth & Design** — Graphics Design, AI Video Creation, Web Development, Ecommerce Development, Android App Development
2. **WhatsApp & Automation** — WhatsApp Bulk Messaging, WhatsApp Business API, WhatsApp Automation / Bots, WhatsApp CRM Hosting
3. **Cloud Voice & CCaaS** — Cloud Telephony / CCaaS, Interactive Voice Response (IVR), Bulk Voice Calls, SIP Trunk Infrastructure
4. **CRM & Lead Management** — LeadMithra CRM Integration, Meta / Facebook Ads Engine, Automated Lead Generation, Real-time Sales Analytics

### Key Features
- **Public Website**: Home, Solutions, Industries, Insights, Careers (required resume upload), Newsroom, About, Contact, **Official A4 Letterpad (`/letterpad`)**, Privacy Policy, and Terms & Conditions.
- **Focused Default Homepage**: Clean, high-converting flow (*Hero Carousel → Featured Services → Services & Capabilities → Digital Readiness Check → Client Success Stories → Direct WhatsApp & Contact CTA*). Optional sections (*Industries Explorer*, *Interactive Platform Lab*, *Insights Hub*, *Careers & Newsroom*) can be toggled ON/OFF anytime in **Admin → Pages → Home**.
- **Admin Portal (`/admin` & `/admin/login`)**: Direct-URL-only management console (no public navbar/footer links) featuring:
  - **Overview** — Live PostgreSQL analytics & pipeline charts
  - **Leads** — Business client inquiries only (separated from job applicants)
  - **Services** — Add, edit, reorder, or delete service pillars, services, features & images
  - **Careers** — Manage open roles, review **Applicants** (dedicated hiring stages, resume download, WhatsApp/Call/Email actions, role filter, hiring notes), and edit **Industries**
  - **News & Blog** — Publish, edit, or delete **Insights** articles and **Newsroom** announcements
  - **Pages** — Plain-English editor for **Hero Carousel slides**, **Homepage Section visibility toggles**, and page text/banners
  - **Media** — Upload and manage reusable images
  - **Settings** — Company address, phones, WhatsApp number, business hours, and social links
  - **Access** — Team accounts, roles, permissions, and audit logs
- **Performance Optimizations**:
  - In-memory Fastify bootstrap & auth caching with instant invalidation on every Admin save
  - Non-blocking asynchronous audit logging (`recordAuditLog`) for fast Admin writes
  - Optimistic instant UI toggles in Admin
  - Composite PostgreSQL indexes (`leads(source, created_at DESC)`, `services`, `service_categories`, `page_sections`, `social_links`, `budget_ranges`) + refreshed `ANALYZE` statistics
  - Compressed site images (`6.5 MB → 1.4 MB`, ~78% smaller) with 30-day browser cache headers on `/images/*`
- **Security**: Argon2id password hashing, HS256 JWT in `HttpOnly; SameSite=Lax` cookies, CSRF double-submit tokens, startup secret validation (no hardcoded fallbacks), rate limiting, and RBAC.

---

## Quick Start (Windows + npm)

### Prerequisites
- **Node.js `>= 20`** (includes `npm`)
- **PostgreSQL 16** (online **Neon**, local install, or Docker)

### 1. Configure `.env`
Create a `.env` file in the repository root (`.env` is gitignored — never commit it).

Generate strong secrets in Node:
```powershell
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

Example `.env`:
```env
NODE_ENV=development

# Online PostgreSQL (e.g., Neon) or local PostgreSQL
DATABASE_URL="postgresql://USER:PASSWORD@HOST/DB?sslmode=require"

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
JWT_SECRET=<128-char-hex-secret-1>
COOKIE_SECRET=<128-char-hex-2>
REVALIDATE_SECRET=<64-char-hex-secret>
SESSION_TTL_SECONDS=604800
COOKIE_SECURE=false

# Initial Admin Seed (only used when running npm run db:seed manually)
SEED_ADMIN_EMAIL=admin@gknit.co.in
SEED_ADMIN_PASSWORD=<strong-password-min-12-chars>
SEED_ADMIN_NAME=GKNIT Administrator
```

> **Note**: The database does **not** auto-seed on startup or redeploy. Only run `npm run db:seed` once on a brand-new empty database.

### 2. Install, Generate Prisma & Run
```powershell
npm install
npm run db:generate
npm run dev
```
*(Or simply run `.\deploy\windows\local-dev.ps1`.)*

### 3. Local URLs
| Service | URL |
| :--- | :--- |
| Public Website | `http://localhost:3000` |
| Official Letterpad | `http://localhost:3000/letterpad` |
| Admin Login | `http://localhost:3000/admin/login` |
| API Health Check | `http://localhost:4000/api/v1/health` |
| Live Bootstrap Data | `http://localhost:4000/api/v1/public/bootstrap` |
| Swagger API Docs | `http://localhost:4000/api/v1/docs` |

---

## Windows Production Build & Launch

```powershell
.\deploy\windows\deploy-prod.ps1
```
Pass `-RunSeed` only on a brand-new empty database:
```powershell
.\deploy\windows\deploy-prod.ps1 -RunSeed
```

Or run manually:
```powershell
npm ci
npm run db:generate
npm run build
npm run pm2:start   # or: npm run start:api & npm run start:web
```

`ecosystem.config.cjs` automatically reads `API_PORT` and `WEB_PORT` (or `PORT` / `NEXT_PUBLIC_SITE_URL`) from your root `.env`.

---

## Common Commands

| Command | Description |
| :--- | :--- |
| `npm run dev` | Run Fastify API and Next.js Web in parallel (`scripts/dev.mjs`) |
| `npm run dev:api` / `npm run dev:web` | Run only Backend API or Frontend Web |
| `npm run build` | Build `@gknit/shared`, `@gknit/database`, `@gknit/api`, and `@gknit/web` |
| `npm run typecheck` | Type-check all 4 workspaces |
| `npm run db:generate` | Generate Prisma Client |
| `npm run db:migrate:deploy` | Apply production SQL migrations |
| `npm run db:seed` | Seed initial roles, services, pages, and admin user (manual only) |
| `npm run pm2:start` / `npm run pm2:restart` | Start or reload production processes via `ecosystem.config.cjs` |

---

## Security Notes
- Rotate `JWT_SECRET`, `COOKIE_SECRET`, and `REVALIDATE_SECRET` manually in `.env` every 3–6 months (or if compromised), then run `npm run pm2:restart`.
- Change the default admin password after your first login at `/admin/login`.
- Set `COOKIE_SECURE=true` and `NODE_ENV=production` whenever serving over HTTPS.
