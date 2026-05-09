# CIE App — Database

This folder contains all SQL files for the CIE App database (PostgreSQL via Supabase).

## Files

| File | Purpose |
|------|---------|
| `schema.sql` | Full database schema — run this once on a fresh database |
| `seed.sql` | Optional sample data for development |
| `migrations/002_attendance_type_section_role.sql` | Upgrade script if you had the old attendance table |

## Setup (Supabase)

1. Go to [supabase.com](https://supabase.com) → your project
2. Open **SQL Editor** → **New Query**
3. Paste and run `schema.sql`
4. Optionally run `seed.sql` for sample departments and verticals

## Tables

| Table | Description |
|-------|-------------|
| `users` | App users synced from Clerk |
| `departments` | Organisational departments |
| `verticals` | Project verticals (Microprojects, Studio, etc.) |
| `user_verticals` | Many-to-many: users ↔ verticals |
| `tasks` | Tasks assigned to members |
| `announcements` | Council-wide announcements |
| `notifications` | Per-user notification inbox |
| `activity_log` | Audit trail of actions |
| `attendance` | General + Microproject attendance records |
