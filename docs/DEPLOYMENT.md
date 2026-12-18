# GKNIT Production Deployment Guide

This guide covers deploying **GKNIT — Global Knowledge Network Info Technologies** (`apps/web`, `apps/api`, and PostgreSQL 16) in production using Docker Compose and a TLS reverse proxy (Nginx or Caddy).

---

## 1. Pre-Deployment Environment Preparation

Create a production `.env` file on your server (never commit `.env` to version control):

```bash
cp .env.example .env
```

Generate strong cryptographic secrets for `JWT_SECRET` and `COOKIE_SECRET` (at least 64 characters each):

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Configure production values in `.env`:
- `NODE_ENV=production`
- `COOKIE_SECURE=true` (requires HTTPS)
- `CORS_ORIGIN=https://gknit.co.in,https://www.gknit.co.in`
- `NEXT_PUBLIC_SITE_URL=https://gknit.co.in`
- `NEXT_PUBLIC_API_URL=https://api.gknit.co.in`
- `PUBLIC_API_URL=https://api.gknit.co.in`
- `POSTGRES_PASSWORD=<strong-random-db-password>`
- `SEED_ADMIN_EMAIL=admin@gknit.co.in`
- `SEED_ADMIN_PASSWORD=<strong-initial-admin-password>`

---

## 2. Build & Launch Containers

```bash
docker compose up -d --build
```

The API container automatically applies pending PostgreSQL migrations (`prisma migrate deploy`) on startup before listening on port `4000`.

### First-Time Database Seeding

Run the idempotent seed once after the initial deployment to create system roles, RBAC permissions, lead statuses, INR budget ranges, initial company settings, service catalog, CMS pages, and the initial Super Admin account:

```bash
docker compose exec api pnpm --filter @gknit/database db:seed
```

After signing in at `https://gknit.co.in/admin`, immediately update your password and set your complete office street address under **Company Settings**.

---

## 3. Reverse Proxy & HTTPS (Example Caddyfile)

```caddy
gknit.co.in, www.gknit.co.in {
    encode gzip zstd
    reverse_proxy localhost:3000
}

api.gknit.co.in {
    encode gzip zstd
    reverse_proxy localhost:4000
}
```

---

## 4. Database Backups & Operations

Schedule daily PostgreSQL backups using `pg_dump`:

```bash
docker compose exec -T postgres pg_dump -U "$POSTGRES_USER" "$POSTGRES_DB" | gzip > "gknit_backup_$(date +%F).sql.gz"
```

Persist the `gknit_uploads` Docker volume alongside database backups so uploaded media assets remain intact across container rebuilds.

---

## 5. Production Security Checklist
- [ ] `COOKIE_SECURE=true` with HTTPS enforced on both web and API domains.
- [ ] Strong unique `JWT_SECRET`, `COOKIE_SECRET`, and `POSTGRES_PASSWORD`.
- [ ] PostgreSQL port `5432` restricted to internal Docker network / firewall in production.
- [ ] Default seed admin password rotated after initial sign-in.
- [ ] Review `/api/v1/admin/audit-logs` periodically for administrative changes.
