-- ============================================================
-- CIE App — Seed Data (optional sample data for development)
-- Run AFTER schema.sql
-- ============================================================

-- ── Sample departments ────────────────────────────────────────
INSERT INTO departments (name, description) VALUES
  ('Technology',   'Software development and infrastructure'),
  ('Design',       'UI/UX and brand design'),
  ('Marketing',    'Promotions and outreach'),
  ('Operations',   'Events and logistics'),
  ('Finance',      'Budgeting and sponsorships')
ON CONFLICT (name) DO NOTHING;

-- ── Sample verticals ──────────────────────────────────────────
INSERT INTO verticals (name, description) VALUES
  ('Microprojects', 'Short-term innovation projects with mentors'),
  ('Studio',        'Design and creative studio projects'),
  ('Cohort',        'Cohort-based learning programs'),
  ('Flagship',      'Annual flagship events and competitions')
ON CONFLICT (name) DO NOTHING;
