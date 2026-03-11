# TransLog SaaS — Logistics Operations Intelligence Platform

## Overview

TransLog SaaS is a multi-tenant web application designed for trucking/logistics companies to automate transport order management. The core workflow is:

1. **Inbox** — Dispatchers paste or receive transport order emails
2. **AI Parsing** — Google Gemini extracts structured data (pickup/delivery locations, dates, cargo, prices) from the raw email text
3. **Review** — Dispatchers review and correct AI-extracted data with confidence scoring
4. **Approval** — Managers approve or reject order drafts
5. **Export** — Approved orders are exported as JSON for downstream systems

The app is designed as a SaaS product with full multi-tenancy (company isolation), user authentication, and role-based access. The UI is dark-only, Czech-language, using a minimal black/cyan design system.

---

## User Preferences

Preferred communication style: Simple, everyday language.

---

## System Architecture

### Full-Stack Monorepo Layout

```
/client        — React frontend (Vite)
/server        — Express backend (Node.js/TypeScript)
/shared        — Shared TypeScript types, DB schema, Zod validators
/script        — Build scripts
/migrations    — Drizzle ORM migration files
```

The client and server share types via the `/shared` directory. Path aliases `@/` (client src) and `@shared/` (shared) are configured in both Vite and TypeScript.

### Frontend Architecture

- **React 18** with **Vite** as the bundler
- **Wouter** for client-side routing (lightweight React Router alternative)
- **TanStack React Query** for server state management and API caching
- **shadcn/ui** component library (New York style) built on **Radix UI** primitives
- **Tailwind CSS** with CSS variables for theming (dark-only design)
- **React Hook Form** + **Zod** for form validation
- **Recharts** for dashboard charts
- **Lucide React** for icons

Pages:
- `LoginPage` / `RegisterPage` — Auth
- `DashboardPage` — Stats overview, recent events, charts
- `InboxPage` — Email inbox, paste emails, trigger AI parsing
- `ReviewPage` — Edit AI-extracted draft data, see confidence score
- `OrdersPage` — View approved transport orders with detail slide-out
- `ExportPage` — Export orders as JSON files
- `EmailBoxPage` — Orders received via email webhook (Email Box)
- `SettingsPage` — Email intake address settings and forwarding instructions

The `AuthGuard` component wraps protected routes and redirects unauthenticated users to `/login`.

### Backend Architecture

- **Express.js** on Node.js with TypeScript (ESM modules)
- **express-session** with **connect-pg-simple** for PostgreSQL-backed sessions
- **Passport.js** (Local strategy) for authentication
- **bcrypt** for password hashing
- **Drizzle ORM** for type-safe database queries
- Storage abstraction in `server/storage.ts` implementing `IStorage` interface — all DB operations go through this interface

API structure follows REST conventions under `/api/`:
- `POST /api/auth/login`, `POST /api/auth/register`, `GET /api/auth/me`, `POST /api/auth/logout`
- `GET/POST /api/inbox`, `DELETE /api/inbox/:id`, `POST /api/inbox/:id/parse`
- `GET /api/drafts`, `GET/PATCH /api/drafts/:id`, `POST /api/drafts/:id/approve`, `POST /api/drafts/:id/reject`
- `GET /api/orders`, `GET /api/orders/stats`, `POST /api/orders/:id/export`
- `GET /api/attachments/:id` (view), `GET /api/attachments/:id/download` (download), `GET /api/inbox/:id/attachments` (list)
- `GET /api/events`

All routes use a `requireAuth` middleware that checks `req.session.userId`.

### Data Model (PostgreSQL via Drizzle ORM)

Key tables in `shared/schema.ts`:

| Table | Purpose |
|---|---|
| `companies` | Multi-tenant root entity (id, name, slug, plan) |
| `users` | Users per company (email, passwordHash, role: dispatcher/manager/admin) |
| `inbox_items` | Raw email text submitted by dispatchers (processing_status enum) |
| `order_drafts` | AI-extracted draft orders linked to inbox items (review_status enum) |
| `transport_orders` | Approved transport orders (order_status, export_status enums) |
| `order_events` | Audit log of all state transitions |
| `email_messages` | Incoming emails via webhook (status: processed/ignored/failed, isOrder flag) |
| `email_orders` | AI-extracted order data from email messages |
| `email_order_items` | Line items for email orders |
| `order_attachments` | Email attachment files linked to inbox items (filename, contentType, sizeBytes, extracted text content, rawBase64 for download) |
| `conversations` / `messages` | Chat feature schema (Replit integration) |

All records include `companyId` for tenant isolation — every query filters by company.

Enums used: `processing_status`, `review_status`, `order_status`, `export_status`, `user_role`, `email_message_status`

Companies table includes `emailIntakeToken` (unique) for identifying tenants via intake email addresses (`objednavky+{token}@veniflow.app`).

### AI Integration

`server/ai.ts` uses **Google Gemini** (via `@google/genai`) to parse transport emails. The system prompt is in Czech and instructs the model to extract structured logistics data. Returns a confidence score (0–1) and lists any missing required fields or warnings. This is used by the `/api/inbox/:id/parse` endpoint.

**Email Intake AI Services** (`server/services/`):
- `emailClassification.ts` — Classifies incoming emails as order/non-order using Gemini
- `orderExtraction.ts` — Extracts structured order data (order number, customer, items, amounts) from order emails, including text extracted from PDF/text attachments
- `attachmentExtraction.ts` — Extracts text content from email attachments (PDF via pdf-parse, plain text files)
- `emailProcessing.ts` — Orchestrates webhook email processing: classification, attachment saving, text extraction, and order creation

**Email Intake API Endpoints**:
- `POST /api/email-intake/webhook` — Public webhook for incoming emails (no auth, identifies tenant by token in `to` address)
- `GET /api/email-messages` — List order emails for authenticated tenant
- `GET /api/email-messages/:id` — Email detail with order + items
- `GET /api/settings/email-intake` — Returns tenant's intake email address

### Build System

- Development: `tsx server/index.ts` with Vite middleware for HMR
- Production: Custom `script/build.ts` runs Vite for client, then esbuild for server (bundling selected dependencies for faster cold starts), outputs to `dist/`
- Static files served from `dist/public`

### Replit Integration Modules

`server/replit_integrations/` contains pre-built modules:
- `chat/` — Conversation + message storage with Gemini chat API
- `image/` — Image generation via Gemini
- `batch/` — Batch processing with rate-limit retry logic (p-limit, p-retry)

These are available but may not all be wired into routes currently.

---

## External Dependencies

### Database
- **PostgreSQL** — Required via `DATABASE_URL` environment variable
- **Drizzle ORM** (`drizzle-orm`, `drizzle-kit`) — Schema definition, migrations (`db:push`), and type-safe queries
- **pg** (node-postgres) — Database connection pool

### AI / ML
- **Google Gemini API** (`@google/genai`) — Email data extraction and chat features
  - Accessed via Replit AI Integrations service using `AI_INTEGRATIONS_GEMINI_API_KEY` and `AI_INTEGRATIONS_GEMINI_BASE_URL` env vars
  - Models used: `gemini-2.5-flash`, `gemini-2.5-pro`, `gemini-2.5-flash-image`

### Authentication & Sessions
- **passport** + **passport-local** — Local username/password auth strategy
- **express-session** — Session management
- **connect-pg-simple** — Stores sessions in PostgreSQL (`SESSION_SECRET` env var)
- **bcrypt** — Password hashing

### Required Environment Variables
| Variable | Purpose |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `SESSION_SECRET` | Express session signing secret |
| `AI_INTEGRATIONS_GEMINI_API_KEY` | Gemini API key |
| `AI_INTEGRATIONS_GEMINI_BASE_URL` | Gemini base URL (Replit AI Integrations) |

### Frontend Libraries
- **Radix UI** — Accessible primitive components (full suite installed)
- **shadcn/ui** — Component system layered on Radix
- **TanStack React Query v5** — Server state/caching
- **React Hook Form** + **@hookform/resolvers** — Form management
- **Zod** — Schema validation (shared between client and server)
- **Recharts** — Dashboard charts
- **date-fns** — Date formatting (Czech locale used)
- **Wouter** — Lightweight client-side routing
- **Tailwind CSS** — Utility-first styling

### Replit-Specific
- `@replit/vite-plugin-runtime-error-modal` — Dev error overlay
- `@replit/vite-plugin-cartographer` — Code navigation (dev only)
- `@replit/vite-plugin-dev-banner` — Dev banner (dev only)