-- Migration 0014: Cycle physical specifications, external donor attribution, and cycle notes table

ALTER TABLE cycles ADD COLUMN frame_type TEXT DEFAULT 'Step-Over';
ALTER TABLE cycles ADD COLUMN frame_size TEXT DEFAULT 'M';
ALTER TABLE cycles ADD COLUMN frame_serial TEXT;
ALTER TABLE cycles ADD COLUMN gear_type TEXT DEFAULT 'Single-Speed';
ALTER TABLE cycles ADD COLUMN donor_name TEXT;
ALTER TABLE cycles ADD COLUMN donor_phone TEXT;
ALTER TABLE cycles ADD COLUMN donor_date TEXT;
ALTER TABLE cycles ADD COLUMN donor_notes TEXT;

CREATE TABLE IF NOT EXISTS cycle_notes (
  id TEXT PRIMARY KEY,
  cycle_id TEXT NOT NULL REFERENCES cycles(id) ON DELETE CASCADE,
  author_id TEXT REFERENCES persons(id) ON DELETE SET NULL,
  category TEXT NOT NULL DEFAULT 'maintenance',
  note TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_cycle_notes_cycle ON cycle_notes(cycle_id, created_at DESC);
