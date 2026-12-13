# WellbeingHub — University Student Wellbeing Platform (Phase 1)

Common, reusable platform foundation for the **ServiceNow Student Wellbeing Challenge**, designed to support either **Track 03 (Joined-Up Case Management)** or **Track 04 (Self-Service Support Portal)** without requiring a rewrite.

## Architecture Overview

- **`apps/web`**: React + Vite + TypeScript + Tailwind CSS v4 + React Router + TanStack Query + React Hook Form + Zod.
- **`apps/server`**: Node.js + Express.js + TypeScript REST API with Prisma ORM, JWT in HTTP-only cookies (`student_wellbeing_token`), double-submit CSRF protection (`XSRF-TOKEN` + `X-CSRF-Token`), bcrypt password hashing, Helmet, CORS, and rate limiting.
- **`packages/shared`**: Shared Zod validation schemas, TypeScript types, and extensible role constants.
- **`prisma/`**: PostgreSQL schema (`User` and `StudentProfile` models, `Role` enum).

## Prerequisites

- Node.js >= 20
- pnpm >= 9
- Docker (for PostgreSQL)

## Quick Start

1. **Copy environment variables**:
   ```bash
   cp .env.example .env
   ```

2. **Start PostgreSQL**:
   ```bash
   docker compose up -d
   ```

3. **Install dependencies & generate Prisma client**:
   ```bash
   pnpm install
   pnpm db:generate
   ```

4. **Apply schema & seed sample data**:
   ```bash
   pnpm db:push
   pnpm db:seed
   ```
   This seeds default services, 5 departments, 1 administrator (`admin@knownonce.edu` / `Admin#1234`), 5 support staff accounts (`Staff#201`–`Staff#205`), 45 students (`Student#101`–`Student#145`), 50 referrals, and 30 appointments.

5. **Start development servers** (API on `:4000`, Web on `:5173`):
   ```bash
   pnpm dev
   ```

## Scripts

- `pnpm dev` — Run both server and web in parallel
- `pnpm build` — Build shared, server, and web packages
- `pnpm test` — Run backend Vitest + Supertest suite
- `pnpm db:generate` — Generate Prisma Client
- `pnpm db:migrate` — Run Prisma migrations
- `pnpm db:push` — Sync Prisma schema to PostgreSQL
- `pnpm db:seed` — Seed demo accounts, departments, services, referrals, and appointments
