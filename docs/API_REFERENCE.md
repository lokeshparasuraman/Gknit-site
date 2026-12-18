# GKNIT REST API v1 Reference

Base URL (local): `http://localhost:4000`
Interactive OpenAPI / Swagger UI: `http://localhost:4000/api/v1/docs`

---

## Security & Authentication Model
- **Password Hashing**: Argon2id (`memoryCost: 65536`, `timeCost: 3`, `parallelism: 1`).
- **Sessions**: Signed HS256 JWT stored in an `HttpOnly`, `SameSite=Lax` cookie (`gknit_session`, `Secure` enabled in production).
- **CSRF Protection**: Double-submit token cookie (`gknit_csrf`) verified against `X-CSRF-Token` header on state-changing admin requests (`POST`, `PUT`, `PATCH`, `DELETE`).
- **RBAC**: Every admin endpoint enforces a granular permission code (e.g. `leads:read`, `leads:write`, `settings:write`, `roles:write`).
- **Rate Limiting**: Global request throttling plus stricter limits on `/api/v1/auth/login` (10 req / 15 min) and `/api/v1/leads` (8 req / 10 min).

---

## System Endpoints
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/health` | Service and PostgreSQL health probe |
| `GET` | `/api/v1/health` | Versioned API health probe |
| `GET` | `/api/v1/docs` | Interactive OpenAPI 3.0 Swagger UI |

## Public Website Endpoints
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/v1/public/bootstrap` | Company settings, active social links, solution categories & services, INR budget ranges, homepage CMS sections, published testimonials & case studies |
| `GET` | `/api/v1/public/services` | Active service categories and services |
| `GET` | `/api/v1/public/services/:slug` | Single category detail + related categories |
| `GET` | `/api/v1/public/pages/:slug` | Published CMS page and visible sections |
| `GET` | `/api/v1/public/search?q=...` | Real-time catalog search across categories, services, and pages |
| `POST` | `/api/v1/leads` | Validated, honeypot-protected lead inquiry submission (transactional) |
| `POST` | `/api/v1/newsletter/subscribe` | Newsletter email subscription |

## Authentication Endpoints
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/v1/auth/login` | Authenticate user and set `HttpOnly` session + CSRF cookies |
| `POST` | `/api/v1/auth/logout` | Clear session cookies |
| `GET` | `/api/v1/auth/me` | Retrieve current authenticated user & RBAC permissions |
| `POST` | `/api/v1/auth/change-password` | Verify current password and update Argon2id hash |

## Admin Endpoints (`/api/v1/admin/*`)
| Module | Method & Path | Permission |
| :--- | :--- | :--- |
| **Leads** | `GET /api/v1/admin/leads`, `GET /api/v1/admin/leads/meta`, `GET /api/v1/admin/leads/:id` | `leads:read` |
| **Leads** | `PATCH /api/v1/admin/leads/:id`, `POST /api/v1/admin/leads/:id/activities` | `leads:write` |
| **Leads** | `POST /api/v1/admin/leads/:id/assign` | `leads:assign` |
| **Leads** | `DELETE /api/v1/admin/leads/:id` | `leads:delete` |
| **Services** | `GET /api/v1/admin/service-categories` | `services:read` |
| **Services** | `POST/PATCH /api/v1/admin/service-categories`, `POST/PATCH/DELETE /api/v1/admin/services` | `services:write` |
| **CMS** | `GET /api/v1/admin/pages` | `pages:read` |
| **CMS** | `POST/PATCH /api/v1/admin/pages`, `POST/PATCH/DELETE /api/v1/admin/page-sections` | `pages:write` |
| **Settings** | `GET /api/v1/admin/settings`, `GET /api/v1/admin/social-links` | `settings:read` |
| **Settings** | `PATCH /api/v1/admin/settings`, `POST/PATCH/DELETE /api/v1/admin/social-links` | `settings:write` |
| **Media** | `GET /api/v1/admin/media` | `media:read` |
| **Media** | `POST /api/v1/admin/media/upload`, `DELETE /api/v1/admin/media/:id` | `media:write` |
| **Content** | `GET/POST/PATCH/DELETE /api/v1/admin/testimonials` | `testimonials:write` |
| **Content** | `GET/POST/PATCH/DELETE /api/v1/admin/case-studies` | `case_studies:write` |
| **Newsletter** | `GET /api/v1/admin/newsletter`, `DELETE /api/v1/admin/newsletter/:id` | `newsletter:read` / `newsletter:write` |
| **Users & RBAC** | `GET /api/v1/admin/users`, `GET /api/v1/admin/roles` | `users:read` |
| **Users & RBAC** | `POST/PATCH /api/v1/admin/users` | `users:write` |
| **Users & RBAC** | `PUT /api/v1/admin/roles/:id/permissions` | `roles:write` |
| **Analytics** | `GET /api/v1/admin/analytics/overview` | `analytics:read` |
| **Security** | `GET /api/v1/admin/audit-logs` | `audit_logs:read` |
