-- Migration 002: Add type, section, role columns to attendance table
-- Skip this if you ran schema.sql fresh — it already includes these columns.
-- Only needed if upgrading an existing database that had the old attendance table.

-- 1. Add new columns
ALTER TABLE attendance
  ADD COLUMN IF NOT EXISTS type    TEXT NOT NULL DEFAULT 'general',
  ADD COLUMN IF NOT EXISTS section TEXT,
  ADD COLUMN IF NOT EXISTS role    TEXT;

-- 2. Drop the old unique constraint (user_id + date only)
ALTER TABLE attendance
  DROP CONSTRAINT IF EXISTS attendance_user_date_unique;

-- 3. Add new unique constraint (user_id + date + type)
ALTER TABLE attendance
  ADD CONSTRAINT attendance_user_date_type_unique UNIQUE (user_id, date, type);
