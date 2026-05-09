-- ============================================================
-- CIE App — Full Database Schema
-- Run this in Supabase: SQL Editor → New Query → Run
-- ============================================================


-- ── departments ───────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS departments (
  id          SERIAL PRIMARY KEY,
  name        TEXT NOT NULL UNIQUE,
  description TEXT,
  lead_id     INTEGER,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- ── verticals ─────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS verticals (
  id          SERIAL PRIMARY KEY,
  name        TEXT NOT NULL UNIQUE,
  description TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- ── users ─────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  clerk_id      TEXT NOT NULL UNIQUE,
  email         TEXT NOT NULL UNIQUE,
  name          TEXT NOT NULL,
  role          TEXT NOT NULL DEFAULT 'member'
                  CHECK (role IN ('admin', 'lead', 'member')),
  department_id INTEGER REFERENCES departments(id) ON DELETE SET NULL,
  avatar_url    TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- FK: departments.lead_id → users.id (added after users table)
ALTER TABLE departments
  ADD CONSTRAINT fk_departments_lead
  FOREIGN KEY (lead_id) REFERENCES users(id) ON DELETE SET NULL;


-- ── user_verticals ────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS user_verticals (
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  vertical_id INTEGER NOT NULL REFERENCES verticals(id) ON DELETE CASCADE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, vertical_id)
);


-- ── tasks ─────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS tasks (
  id               SERIAL PRIMARY KEY,
  title            TEXT NOT NULL,
  description      TEXT,
  status           TEXT NOT NULL DEFAULT 'pending'
                     CHECK (status IN ('pending','accepted','in_progress','completed','approved','rejected')),
  priority         TEXT NOT NULL DEFAULT 'medium'
                     CHECK (priority IN ('low','medium','high')),
  deadline         TIMESTAMPTZ,
  progress         INTEGER NOT NULL DEFAULT 0,
  department_id    INTEGER REFERENCES departments(id) ON DELETE SET NULL,
  vertical_id      INTEGER REFERENCES verticals(id) ON DELETE SET NULL,
  assigned_to_id   INTEGER REFERENCES users(id) ON DELETE SET NULL,
  assigned_by_id   INTEGER REFERENCES users(id) ON DELETE SET NULL,
  rejection_reason TEXT,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- ── announcements ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS announcements (
  id         SERIAL PRIMARY KEY,
  title      TEXT NOT NULL,
  content    TEXT NOT NULL,
  author_id  INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- ── notifications ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS notifications (
  id         SERIAL PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type       TEXT NOT NULL
               CHECK (type IN ('task_assigned','task_accepted','task_rejected',
                               'task_completed','task_approved','announcement')),
  title      TEXT NOT NULL,
  message    TEXT NOT NULL,
  read       BOOLEAN NOT NULL DEFAULT FALSE,
  related_id INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- ── activity_log ──────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS activity_log (
  id          SERIAL PRIMARY KEY,
  actor_id    INTEGER REFERENCES users(id) ON DELETE SET NULL,
  type        TEXT NOT NULL,
  description TEXT NOT NULL,
  related_id  INTEGER,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- ── attendance ────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS attendance (
  id         SERIAL PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  date       DATE NOT NULL,
  status     TEXT NOT NULL DEFAULT 'present'
               CHECK (status IN ('present','absent','late')),
  type       TEXT NOT NULL DEFAULT 'general'
               CHECK (type IN ('general','microproject')),
  section    TEXT,   -- only for microproject attendance
  role       TEXT,   -- only for microproject attendance
  marked_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT attendance_user_date_type_unique UNIQUE (user_id, date, type)
);


-- ── updated_at trigger (auto-update on row change) ────────────
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER trg_departments_updated_at
  BEFORE UPDATE ON departments
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE OR REPLACE TRIGGER trg_verticals_updated_at
  BEFORE UPDATE ON verticals
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE OR REPLACE TRIGGER trg_users_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE OR REPLACE TRIGGER trg_tasks_updated_at
  BEFORE UPDATE ON tasks
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE OR REPLACE TRIGGER trg_announcements_updated_at
  BEFORE UPDATE ON announcements
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
