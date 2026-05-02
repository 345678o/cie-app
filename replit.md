# CIE Task Management App

## Overview
A full-stack task management and productivity platform for the **Centre for Innovation and Entrepreneurship (CIE)** university innovation council. Features role-based access control, task lifecycle management, department/vertical organization, announcements, and real-time notifications.

## Architecture

### Stack
- **Frontend**: React + Vite (`artifacts/cie-web`, port 3000, served at `/`)
- **Backend**: Express.js (`artifacts/api-server`, port 8080, served at `/api`)
- **Database**: PostgreSQL via Drizzle ORM (`lib/db`)
- **Auth**: Clerk (managed auth with `@clerk/react` + server middleware)
- **API Contract**: OpenAPI spec → Orval codegen → React Query hooks

### Monorepo Structure
```
artifacts/
  api-server/       — Express backend with Clerk middleware
  cie-web/          — React+Vite frontend (port 3000)
  mockup-sandbox/   — Component preview sandbox (port 8081)
lib/
  api-spec/         — OpenAPI spec (openapi.yaml) — source of truth
  api-client-react/ — Generated React Query hooks (via Orval)
  api-zod/          — Generated Zod schemas (via Orval)
  db/               — Drizzle schema + migrations
```

## Key Files
- `lib/api-spec/openapi.yaml` — Full API specification
- `lib/api-zod/src/index.ts` — Must only export from `./generated/api` (Orval regenerates it)
- `artifacts/api-server/src/app.ts` — Express app with Clerk middleware
- `artifacts/api-server/src/routes/index.ts` — Route registration
- `lib/db/src/schema/index.ts` — Drizzle schema barrel
- `artifacts/cie-web/src/App.tsx` — React app entry with Clerk + routing
- `artifacts/cie-web/src/index.css` — Tailwind v4 theme (indigo/violet primary)

## Frontend Pages
- `/` — Landing page (guest) / redirects signed-in users to /dashboard
- `/sign-in`, `/sign-up` — Clerk auth pages
- `/dashboard` — Stats, my verticals, announcements, notifications, activity feed
- `/tasks` — Task list with filters; `/tasks/:id` — Task detail with actions
- `/announcements` — Announcement feed (admin can post)
- `/departments` — 7 departments (admin can manage)
- `/verticals` — 6 verticals (admin can manage)
- `/members` — User directory (admin can edit roles/departments)
- `/profile` — Current user profile + notifications

## Roles & Permissions
- **Admin**: Full access — manage departments, verticals, members, create tasks, approve tasks, post announcements
- **Lead**: Create tasks, approve completed tasks, see department tasks
- **Member**: Accept/reject/complete assigned tasks, update progress

## Task Status Flow
`pending` → (accept/reject) → `accepted` → (progress updates) → `in_progress` → `completed` → (lead/admin approval) → `approved`

## Departments (7)
Technical, Graphic Design, Photography, Content, Creatives, Promotions & Sponsorship, Operations & Finance

## Verticals (6)
Microprojects, Product Development, Core & Events, CIE Studio, Inventory, Cohort

## Auth Notes
- Clerk `publishableKey` from `VITE_CLERK_PUBLISHABLE_KEY` env var
- `useSyncUser` hook called on first sign-in to sync Clerk user → DB
- `useGetMe` used everywhere for current user data (role, departmentId, etc.)
- Server uses `clerkMiddleware()` + `getAuth()` for protected routes

## Codegen
After editing `lib/api-spec/openapi.yaml`, run:
```
pnpm --filter @workspace/api-spec run codegen
```
Then manually fix `lib/api-zod/src/index.ts` to only contain:
```typescript
export * from "./generated/api";
```

## Design System
- Primary: indigo-600 (`hsl(250, 84%, 54%)`)
- Accent: amber (`hsl(38, 92%, 50%)`)
- Font: Inter
- Tailwind v4 with `@layer theme, base, clerk, components, utilities`
- Clerk theme: `shadcn` base theme with cssLayerName: "clerk"

## Environment Variables
- `DATABASE_URL` — PostgreSQL connection string
- `SESSION_SECRET` — Express session secret
- `CLERK_SECRET_KEY` — Clerk server-side secret
- `CLERK_PUBLISHABLE_KEY` — Clerk publishable key (server)
- `VITE_CLERK_PUBLISHABLE_KEY` — Clerk publishable key (client)
