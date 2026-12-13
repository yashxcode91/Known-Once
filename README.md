# Known Once — University Student Wellbeing Platform

> **Tell it once. Supported throughout.**  
> Unified university student wellbeing & case coordination platform built for the **ServiceNow Student Wellbeing Challenge** — engineered on a track-neutral foundation supporting both **Track 03 (Joined-Up Case Management)** and **Track 04 (Self-Service Support Portal)** without a rewrite.

---

## Table of Contents

- [Product Overview](#product-overview)
- [System Architecture](#system-architecture)
- [Monorepo Structure](#monorepo-structure)
- [Role Portals & Features](#role-portals--features)
- [Database Design (Prisma + PostgreSQL)](#database-design-prisma--postgresql)
- [API Reference](#api-reference)
- [Authentication & Security Architecture](#authentication--security-architecture)
- [Quick Start](#quick-start)
- [Seeded Demo Accounts](#seeded-demo-accounts)
- [Testing & Verification](#testing--verification)
- [Project Scripts & Documentation](#project-scripts--documentation)

---

## Product Overview

University support is frequently fragmented across counselling, academic mentoring, financial hardship, disability & access, and accommodation desks—forcing students to repeat sensitive history across separate offices while coordinators lack visibility into delays or capacity bottlenecks.

**Known Once** connects students, faculty support staff, and university service directors in one privacy-first application backed by a single relational PostgreSQL database:

- **Students** discover support via a `3×4` Quick Support Assistant and self-help guides, submit requests (including anonymous reporting), book In-Person / Video / Phone check-ins, and manage their profile.
- **Support Staff** triage incoming referrals from a shared priority queue, route requests across 6 support desks, record session coordination notes on check-ins, and collaborate across 12 academic faculties.
- **University Administrators** oversee overdue (`>7 days`) referrals, service capacity pressure, department metrics, user RBAC governance, and 7/30/90-day resolution outcomes with CSV/JSON exports.

---

## System Architecture

```mermaid
flowchart TD
    subgraph Browser["Browser Client — React 18 + Vite + TypeScript + Tailwind v4"]
        Public["Public & Auth Entry<br/>/, /login, /staff/login, /admin/login, /register"]
        StudentUI["Student Portal (/dashboard/student/*)<br/>Overview · Requests · Check-ins · Directory · Guides · Profile · 3x4 Assistant"]
        StaffUI["Support Staff Portal (/dashboard/staff/*)<br/>Overview · Service Queue · Check-ins · Collaboration · Student Roster"]
        AdminUI["University Admin Console (/dashboard/admin/*)<br/>Overview · Departments · Referrals · Governance · Outcomes · Services"]
    end

    Shared["@student-wellbeing/shared<br/>Zod Validation Schemas · Role Policies · Support Catalog & Guidance Constants"]

    subgraph Server["Express.js REST API (:4000)"]
        SecGate["Security Middleware Pipeline<br/>Helmet · Strict CORS · Origin/Referer CSRF · Auth Rate Limiter<br/>HttpOnly HS256 JWT Cookie · RBAC authorize(...) · Zod validateBody(...)"]
        AuthMod["/api/auth<br/>Register · Login · Logout · /me<br/>Google OAuth 2.0 PKCE S256"]
        StudentMod["/api/student<br/>Overview · Profile · Requests<br/>Appointments · Directory · Guides"]
        StaffMod["/api/staff<br/>Dashboard · Referral Triage<br/>Check-in Notes · Faculties · Roster"]
        AdminMod["/api/admin<br/>Departments · Referrals · Governance<br/>Services · Reports (7/30/90d)"]
    end

    DB[("PostgreSQL + Prisma ORM<br/>User · Account · StudentProfile · Department<br/>SupportService · SupportRequest · Appointment")]

    Browser --> Shared
    Shared --> Server
    Browser -- "Same-Origin Cookie Requests + X-CSRF-Token" --> SecGate
    SecGate --> AuthMod
    SecGate --> StudentMod
    SecGate --> StaffMod
    SecGate --> AdminMod
    AuthMod --> DB
    StudentMod --> DB
    StaffMod --> DB
    AdminMod --> DB
```

### Cross-Portal Synchronization Flow

Every state change in **Student**, **Support Staff**, or **Admin** persists to PostgreSQL and triggers `invalidateCrossPortalQueries(queryClient)` on the frontend:

```mermaid
flowchart LR
    S["Student raises request or books check-in"] --> DB[("PostgreSQL + Prisma")]
    DB --> ST["Support Staff accepts (IN_REVIEW), routes desk, adds session notes, resolves (RESOLVED)"]
    ST --> DB
    DB --> Sync["Cross-Portal Sync (React Query + REST)"]
    Sync --> SView["Student sees live status, routed desk & completed check-in notes"]
    Sync --> AView["Admin sees updated overdue (>7d), resolution rate %, capacity & CSV/JSON reports"]
```

---

## Monorepo Structure

```text
student-wellbeing/
├── apps/
│   ├── web/                                # React + Vite + Tailwind v4 frontend (:5173)
│   │   ├── public/known-once-logo.svg      # Known Once emblem
│   │   └── src/
│   │       ├── components/
│   │       │   ├── auth/OAuthButtons.tsx
│   │       │   ├── dashboard/OverviewWidgets.tsx
│   │       │   ├── student/                # StudentSupportChatbot (3x4), CategoryIcon, StudentFormControls
│   │       │   ├── ui/                     # Badge, Button, Card, Input, Textarea
│   │       │   ├── BrandMark.tsx
│   │       │   └── ProtectedRoute.tsx
│   │       ├── hooks/useAuth.tsx           # AuthProvider, /api/auth/me bootstrap, role redirects
│   │       ├── layouts/DashboardLayout.tsx # Responsive role sidebar & workspace switcher
│   │       ├── lib/api.ts                  # Credentialed fetch wrapper with CSRF token header
│   │       ├── pages/
│   │       │   ├── LandingPage.tsx         # Full-screen hero, role portals, 6 services, wellbeing pillars
│   │       │   ├── LoginPage.tsx           # Unified Student & Support Staff portal sign-in (/login, /staff/login)
│   │       │   ├── AdminLoginPage.tsx      # Dedicated administrator sign-in (/admin/login)
│   │       │   ├── RegisterPage.tsx        # Student registration (policy enforces STUDENT role)
│   │       │   ├── Student*.tsx            # Dashboard, Requests, Appointments, Directory, Resources, Profile
│   │       │   ├── Staff*.tsx              # Dashboard, Queue, Appointments, Collaboration, Students
│   │       │   └── Admin*.tsx              # Dashboard, Departments, Referrals, Governance, Outcomes, Services
│   │       └── services/                   # auth.service.ts, student.service.ts, staff.service.ts, admin.service.ts
│   │
│   └── server/                             # Node.js + Express + TypeScript API (:4000)
│       └── src/
│           ├── config/                     # env.ts, prisma.ts
│           ├── middleware/                 # auth.ts, csrf.ts, errorHandler.ts, rateLimit.ts, validateBody.ts
│           ├── modules/
│           │   ├── auth/                   # Email/password, JWT cookie, CSRF, Google OAuth 2.0 PKCE S256
│           │   ├── student/                # Student portal overview, requests, appointments, profile, directory
│           │   ├── staff/                  # Support staff dashboard, queue triage, appointments, faculties, roster
│           │   ├── admin/                  # Departments, referral oversight, user governance, services, reports
│           │   └── services/               # DB-backed SupportService catalog & fallback sync
│           ├── routes/protected.routes.ts  # Base RBAC check endpoints (/api/student|staff|admin/overview)
│           ├── utils/errors.ts             # Centralized typed HTTP errors
│           └── __tests__/                  # auth.test.ts, oauth.test.ts, student.test.ts, staff.test.ts, admin.test.ts
│
├── packages/
│   └── shared/                             # @student-wellbeing/shared
│       └── src/
│           ├── constants/                  # roles.ts, studentCatalog.ts (6 support desks & 6 guidance guides)
│           ├── schemas/                    # auth.ts, student.ts, staff.ts, admin.ts (Zod)
│           └── types/                      # auth.ts, student.ts, staff.ts, admin.ts
│
├── prisma/
│   ├── schema.prisma                       # 7 relational models + Role/Status enums
│   └── seed.ts                             # 101 seeded students, 5 staff, 1 admin, 12 depts, 6 services, 50 referrals, 30 appts
│
├── docs/
│   ├── Known-Once-Presentation.pptx        # Editable 6-slide presentation with flowcharts
│   ├── Known-Once-Presentation.pdf         # Rendered 6-slide presentation PDF
│   ├── Known-Once-Presentation-Brief.pdf   # Project reference brief
│   └── Known-Once-User-Credentials.pdf     # Seeded demo login directory
│
├── docker-compose.yml                      # Local PostgreSQL 16 service
├── .env.example                            # Environment template
└── pnpm-workspace.yaml
```

---

## Role Portals & Features

### 1. Public Landing & Authentication Entry
| Route | Description |
| :--- | :--- |
| `/` | Full-screen Known Once overview, 3 role portals showcase, 6 campus support desks, student care pillars, and workflow steps |
| `/login` | Tabbed **Student** & **Support Staff** sign-in portal with show/hide password toggle, Google PKCE OAuth option, and active session switcher |
| `/staff/login` | Direct entry to the **Support Staff** sign-in mode (`/login?mode=staff` also supported) |
| `/admin/login` | Dedicated **University Administrator** sign-in page with role verification |
| `/register` | Student registration creating `User` + linked `StudentProfile` (server enforces `STUDENT` role) |

### 2. Student Portal (`ROLES.STUDENT` or `ROLES.ADMIN`)
- **`/dashboard/student`**: Overview KPIs (active support circles, open requests, upcoming check-ins), profile completion progress, recent updates, and interactive guidance cards.
- **`/dashboard/student/requests`**: Submit new support requests (category, urgency, preferred service, optional anonymous/contact preferences) and track or cancel open requests.
- **`/dashboard/student/appointments`**: Schedule and manage `IN_PERSON`, `VIDEO`, or `PHONE` appointments against live database-configured services.
- **`/dashboard/student/directory`**: Live catalog of active campus support desks (locations, contacts, categories, and service summaries).
- **`/dashboard/student/resources`**: 6 practical campus wellbeing articles with full readable guidance modals/cards.
- **`/dashboard/student/profile`**: Update name, username, student identifier, faculty/department attribution, and year of study.
- **Corner `3×4` Assistant (`StudentSupportChatbot`)**: Compact 12-tile quick guide widget available across student routes for instant guidance on exam stress, counselling booking, academic deadlines, emergency funds, housing, and urgent help.

### 3. Support Staff Workspace (`ROLES.SUPPORT_STAFF` or `ROLES.ADMIN`)
- **`/dashboard/staff`**: Live staff KPIs (`Active support circles`, `Urgent & overdue queue`, `Scheduled check-ins`, `Campus coverage`), domain breakdown pie chart, service utilization gauges, priority triage inspector (`Accept to review`, `Mark resolved`), upcoming check-ins, and coordinator profile.
- **`/dashboard/staff/queue`**: Full searchable referral queue with status (`OPEN`, `IN_REVIEW`, `RESOLVED`, `CANCELLED`), category, and `Overdue (>7 days)` filters; supports inline Accept/Resolve actions and routing requests to any active support service (synced live with Student & Admin).
- **`/dashboard/staff/appointments`**: View all student bookings, mark sessions `COMPLETED` or `CANCELLED`, restore `SCHEDULED`, and attach pre-session preparation or follow-up notes.
- **`/dashboard/staff/collaboration`**: Cross-faculty overview displaying all active academic departments (linked students, staff leads, open referrals, scheduled check-ins, capacity load) and central campus support desks.
- **`/dashboard/staff/students`**: Searchable student roster filterable by faculty showing live open/resolved request counts and scheduled check-in counts with deep-links into `/dashboard/staff/queue?q=...`.

### 4. University Admin Console (`ROLES.ADMIN`)
- **`/dashboard/admin`**: Institutional KPIs (`Active support circles`, `Overdue referrals`, `Unassigned requests`, `Resolution rate`), domain/status breakdowns, high-utilization alerts (`≥90%`), and 7 / 30 / 90-day timeframe switcher.
- **`/dashboard/admin/departments`**: Create, edit, and activate/deactivate academic faculties with real linked student and support staff counts.
- **`/dashboard/admin/referrals`**: Institutional referral oversight across all requests with status transitions (`resolvedAt` tracking), service assignment, and overdue filtering.
- **`/dashboard/admin/governance`**: Role management (`STUDENT`, `SUPPORT_STAFF`, `ADMIN`) and account activation controls with server safeguards preventing self-demotion, self-deactivation, or removing the last active administrator.
- **`/dashboard/admin/outcomes`**: Analytics reports (demand trend, category breakdown, resolution metrics, appointment completion breakdown) with **JSON / CSV download** and printable view.
- **`/dashboard/admin/configuration`**: Create, edit, toggle, reorder, and delete DB-backed support services (immediately reflected in Student Directory, Student Appointments, and Staff Routing).
- **Workspace Switcher**: Admins can switch directly into **Support Staff View** (with full staff sub-routes) or **Student View** from the sidebar.

---

## Database Design (Prisma + PostgreSQL)

Defined in [prisma/schema.prisma](file:///Users/yashwardhanrai/Desktop/new/prisma/schema.prisma):

| Model | Purpose | Key Fields & Relations |
| :--- | :--- | :--- |
| `User` | Core identity & auth state | `id`, `fullName`, `email` (unique), `username` (unique opt.), `passwordHash`, `avatarUrl`, `role` (`STUDENT \| SUPPORT_STAFF \| ADMIN`), `isActive`, `emailVerified`, `departmentId` → `Department` |
| `Account` | Linked OAuth providers | `provider` (`GOOGLE`), `providerAccountId`, unique `(provider, providerAccountId)`, `userId` → `User` (`Cascade`) |
| `StudentProfile` | Academic & faculty metadata | `studentIdentifier` (unique opt.), `department`, `yearOfStudy`, `departmentId` → `Department`, `userId` → `User` (`Cascade`) |
| `Department` | Academic faculties & leads | `name` (unique), `code` (unique), `category`, `location`, `leadName`, `capacityPercent`, `isActive` |
| `SupportService` | DB-backed campus support desks | `slug` (unique), `name`, `category`, `description`, `location`, `contact`, `capacityPercent`, `isActive`, `sortOrder` |
| `SupportRequest` | Student referrals & status lifecycle | `title`, `description`, `category`, `serviceId`, `urgency`, `preferredContact`, `status` (`OPEN \| IN_REVIEW \| RESOLVED \| CANCELLED`), `resolvedAt`, `userId` → `User` |
| `Appointment` | Student check-in bookings | `serviceId`, `serviceName`, `scheduledAt`, `mode` (`IN_PERSON \| VIDEO \| PHONE`), `notes`, `status` (`SCHEDULED \| CANCELLED \| COMPLETED`), `userId` → `User` |

---

## API Reference

All routes except `/api/health`, `GET /api/auth/csrf`, and `/api/auth/google*` require same-origin CSRF headers for state-changing requests (`POST`, `PUT`, `PATCH`, `DELETE`). Protected routes authenticate via the HTTP-only `student_wellbeing_token` cookie.

| Prefix | Endpoints | Required Role |
| :--- | :--- | :--- |
| `/api/auth` | `GET /csrf`, `POST /register`, `POST /login`, `POST /logout`, `GET /me`, `GET /google`, `GET /google/callback` | Public (`/me` requires auth) |
| `/api/student` | `GET /overview`, `GET /portal`, `PUT /profile`, `GET\|POST /support-requests`, `POST /support-requests/:id/cancel`, `GET\|POST /appointments`, `POST /appointments/:id/cancel`, `GET /directory`, `GET /resources` | `STUDENT` or `ADMIN` |
| `/api/staff` | `GET /overview`, `GET /dashboard`, `GET /referrals`, `PUT /referrals/:id`, `GET /appointments`, `PUT /appointments/:id`, `GET /departments`, `GET /services`, `GET /students` | `SUPPORT_STAFF` or `ADMIN` |
| `/api/admin` | `GET /overview`, `GET\|POST /departments`, `PUT\|DELETE /departments/:id`, `GET /referrals`, `PUT /referrals/:id`, `GET /users`, `PUT /users/:id`, `GET\|POST /services`, `PUT\|DELETE /services/:slug`, `GET /reports` | `ADMIN` |

---

## Authentication & Security Architecture

- **Password Hashing**: `bcrypt` with cost factor **12**, timing-equalized verification on non-existent accounts, and a strict **72 UTF-8 byte** length limit (`registerSchema` / `loginSchema`).
- **Session Cookies**: Short-lived `HS256` JWT stored strictly in an `HttpOnly`, `SameSite=Lax`, `Secure` (in production) cookie named `student_wellbeing_token` (`never` stored in `localStorage` or `sessionStorage`).
- **CSRF Protection**: Enforced across all mutating `/api/*` requests via `XSRF-TOKEN` cookie + `X-CSRF-Token` header and `Origin` / `Referer` verification.
- **Google OAuth 2.0**: Server-driven authorization code flow with `PKCE S256` code challenge, `HttpOnly` signed state verification, verified-email requirement, and idempotent account linking.
- **Role Safety & RBAC**: Public registration strips any injected role and assigns `STUDENT`. Admin governance enforces `LAST_ADMIN_PROTECTED` and prevents self-demotion or self-deactivation.
- **Hardening**: `Helmet` HTTP security headers, strict `CLIENT_ORIGIN` CORS with `credentials: true`, centralized error formatting without production stack traces, and Express rate limiting on auth endpoints.

---

## Quick Start

### Prerequisites

- **Node.js** >= 20
- **pnpm** >= 9
- **Docker** (for local PostgreSQL, or a local PostgreSQL 16 instance)

### Setup Steps

1. **Copy environment configuration**:
   ```bash
   cp .env.example .env
   ```
   > For production or custom secrets, generate a strong `JWT_SECRET` (minimum 32–64 characters). Google OAuth (`GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI`) is optional in local development.

2. **Start PostgreSQL**:
   ```bash
   docker compose up -d
   ```

3. **Install dependencies & generate Prisma Client**:
   ```bash
   pnpm install
   pnpm db:generate
   ```

4. **Push schema & seed realistic institutional data**:
   ```bash
   pnpm db:push
   pnpm db:seed
   ```
   Seeds **6 default support services**, **12 academic departments** (`CS`, `ENG`, `BUS`, `MED`, `LAW`, `ART`, `SOC`, `SCI`, `EDU`, `ARC`, `PSY`, `ENV`), **1 administrator**, **5 faculty support staff accounts**, **101 student accounts** (at least 8 students linked across each new faculty), **50 referrals** (covering `OPEN`, `IN_REVIEW`, `RESOLVED`, `CANCELLED`, plus overdue `>7d` items), and **30 appointments**.

5. **Run development servers** (Web on `http://localhost:5173`, API on `http://localhost:4000`):
   ```bash
   pnpm dev
   ```

---

## Seeded Demo Accounts

Full credentials are documented in [Known-Once-User-Credentials.pdf](file:///Users/yashwardhanrai/Desktop/new/docs/Known-Once-User-Credentials.pdf). Key logins for testing all three portals:

| Portal | Login URL | Example Email | Password |
| :--- | :--- | :--- | :--- |
| **Student** | `http://localhost:5173/login` | `aarav.sharma.01@student.knownonce.edu` | `Student#101` |
| **Support Staff** | `http://localhost:5173/staff/login` | `elena.brooks@knownonce.edu` | `Staff#201` |
| **Administrator** | `http://localhost:5173/admin/login` | `admin@knownonce.edu` | `Admin#1234` |

*(Support staff accounts `Staff#201`–`Staff#205` correspond to faculty leads; student accounts `Student#101`–`Student#201` span all 12 academic departments.)*

---

## Testing & Verification

Run the automated backend Vitest + Supertest integration suite and workspace TypeScript/Vite build:

```bash
# Run all 5 backend Vitest + Supertest suites (26 integration tests)
pnpm test

# Build shared types, Express server, and Vite production bundle
pnpm build
```

Test suites located in `apps/server/src/__tests__/`:
- `auth.test.ts` (6 tests): registration normalization, role-stripping, duplicate email/username rejection, 72-byte bcrypt boundary, HTTP-only cookie lifecycle, RBAC enforcement, CSRF & rate limiting.
- `oauth.test.ts` (6 tests): username sanitization, unconfigured fallback redirect, PKCE `S256` state verification, unverified email rejection, idempotent account linking.
- `student.test.ts` (6 tests): auth guards, student portal overview, profile updates, support request lifecycle + cancellation ownership, appointment booking/validation, support directory & guides.
- `staff.test.ts` (2 tests): `SUPPORT_STAFF`/`ADMIN` RBAC enforcement, end-to-end live sync across Student submissions → Staff triage/routing/session notes → Student & Admin views.
- `admin.test.ts` (6 tests): admin authorization, CRUD departments with live student counts, referral oversight with `resolvedAt`, governance safeguards, DB-backed service config reflected in student directory, and reports analytics.

---

## Project Scripts & Documentation

### Workspace Scripts (`package.json`)
- `pnpm dev` — Start Express API (`:4000`) and Vite React app (`:5173`) concurrently
- `pnpm dev:server` / `pnpm dev:web` — Run backend or frontend independently
- `pnpm build` — Type-check & build `@student-wellbeing/shared`, `@student-wellbeing/server`, and `@student-wellbeing/web`
- `pnpm test` — Execute Vitest + Supertest suite in `@student-wellbeing/server`
- `pnpm lint` — Run workspace linting
- `pnpm db:generate` / `pnpm db:push` / `pnpm db:migrate` / `pnpm db:seed` / `pnpm db:studio` — Prisma Client, schema sync, seeding, and database browser

### Accompanying Project Docs
- [Known-Once-Presentation.pptx](file:///Users/yashwardhanrai/Desktop/new/docs/Known-Once-Presentation.pptx) — Editable 6-slide architecture & workflow deck
- [Known-Once-Presentation.pdf](file:///Users/yashwardhanrai/Desktop/new/docs/Known-Once-Presentation.pdf) — Visual 6-slide presentation with detailed system & security flowcharts
- [Known-Once-User-Credentials.pdf](file:///Users/yashwardhanrai/Desktop/new/docs/Known-Once-User-Credentials.pdf) — Complete seeded account credentials list
