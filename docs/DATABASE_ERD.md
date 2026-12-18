# GKNIT PostgreSQL Database ERD & Relational Design

The GKNIT database is a fully normalized **20-table PostgreSQL relational schema** implemented with Prisma ORM (`packages/database/prisma/schema.prisma`) and versioned SQL migrations (`packages/database/prisma/migrations/20261216000001_init/migration.sql`).

## Core Design Principles
- **UUID Primary Keys**: Every table uses `UUID` primary keys generated with `gen_random_uuid()`.
- **Strict Relational Normalization**: Zero comma-separated foreign keys or denormalized lists—many-to-many relationships use dedicated join tables (`role_permissions`, `lead_services`).
- **Referential Integrity**: Explicit foreign keys with appropriate `ON DELETE` rules (`CASCADE` for owned child rows such as `page_sections`, `lead_activities`, `lead_services`, `role_permissions`; `RESTRICT` for referenced lookup entities; `SET NULL` for optional assignees/actors).
- **Performance Indexes**: Targeted B-tree indexes on foreign keys, status filters, display ordering, email lookup, and descending timestamps.
- **Transactional Mutations**: Public lead capture and admin role-permission updates execute inside atomic Prisma `$transaction` blocks.

## Entity Relationship Diagram

```mermaid
erDiagram
    roles ||--o{ users : "assigned_to"
    roles ||--o{ role_permissions : "grants"
    permissions ||--o{ role_permissions : "included_in"

    service_categories ||--o{ services : "contains"
    service_categories ||--o{ case_studies : "categorizes"

    lead_statuses ||--o{ leads : "tracks_stage"
    budget_ranges ||--o{ leads : "estimates"
    users ||--o{ leads : "assigned_owner"
    leads ||--o{ lead_services : "requests"
    services ||--o{ lead_services : "requested_in"
    leads ||--o{ lead_activities : "logs_history"
    users ||--o{ lead_activities : "recorded_by"

    pages ||--o{ page_sections : "composed_of"
    users ||--o{ media_assets : "uploaded_by"
    users ||--o{ audit_logs : "performed_by"

    roles {
        uuid id PK
        varchar code UK
        varchar name
        boolean is_system
        timestamptz created_at
        timestamptz updated_at
    }

    permissions {
        uuid id PK
        varchar code UK
        varchar name
        varchar module
    }

    role_permissions {
        uuid id PK
        uuid role_id FK
        uuid permission_id FK
    }

    users {
        uuid id PK
        varchar email UK
        varchar full_name
        varchar password_hash
        uuid role_id FK
        boolean is_active
        timestamptz last_login_at
    }

    service_categories {
        uuid id PK
        varchar slug UK
        varchar name
        varchar headline
        varchar hero_theme
        int display_order
        boolean is_active
    }

    services {
        uuid id PK
        uuid category_id FK
        varchar slug UK
        varchar name
        jsonb features
        jsonb benefits
        jsonb use_cases
        boolean is_active
    }

    budget_ranges {
        uuid id PK
        varchar label UK
        int min_amount_inr
        int max_amount_inr
    }

    lead_statuses {
        uuid id PK
        varchar code UK
        varchar label
        varchar color_hex
        boolean is_default
    }

    leads {
        uuid id PK
        varchar reference_code UK
        varchar full_name
        varchar company_name
        varchar phone
        varchar email
        text message
        boolean consent_given
        varchar priority
        uuid status_id FK
        uuid budget_range_id FK
        uuid assigned_to_id FK
    }

    lead_services {
        uuid id PK
        uuid lead_id FK
        uuid service_id FK
    }

    lead_activities {
        uuid id PK
        uuid lead_id FK
        uuid actor_user_id FK
        varchar activity_type
        varchar summary
        text details
    }

    company_settings {
        uuid id PK
        varchar singleton_key UK
        varchar brand_name
        varchar legal_name
        varchar primary_phone
        varchar secondary_phone
        varchar email
        varchar address_line
        varchar city
        varchar state
        varchar currency
        varchar timezone
    }

    pages {
        uuid id PK
        varchar slug UK
        varchar title
        varchar status
    }

    page_sections {
        uuid id PK
        uuid page_id FK
        varchar section_key
        varchar title
        text body
        int display_order
        boolean is_visible
    }

    social_links {
        uuid id PK
        varchar platform UK
        varchar label
        varchar url
    }

    media_assets {
        uuid id PK
        varchar file_name
        varchar mime_type
        int size_bytes
        varchar storage_path UK
        varchar public_url
        uuid uploaded_by_id FK
    }

    testimonials {
        uuid id PK
        varchar author_name
        varchar company_name
        text quote
        boolean is_published
    }

    case_studies {
        uuid id PK
        varchar slug UK
        varchar title
        varchar client_name
        uuid service_category_id FK
        boolean is_published
    }

    newsletter_subscribers {
        uuid id PK
        varchar email UK
        varchar status
        timestamptz subscribed_at
    }

    audit_logs {
        uuid id PK
        uuid actor_user_id FK
        varchar action
        varchar entity_type
        varchar entity_id
        jsonb old_values
        jsonb new_values
        timestamptz created_at
    }
```
