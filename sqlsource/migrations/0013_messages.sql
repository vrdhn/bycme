-- Migration 0013: Messages and notifications table

CREATE TABLE IF NOT EXISTS messages (
  id TEXT PRIMARY KEY,
  recipient_id TEXT NOT NULL REFERENCES persons(id) ON DELETE CASCADE,
  sender_id TEXT REFERENCES persons(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'system',
  is_read INTEGER NOT NULL DEFAULT 0,
  read_at DATETIME,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_messages_recipient ON messages(recipient_id);
CREATE INDEX IF NOT EXISTS idx_messages_unread ON messages(recipient_id, is_read);
CREATE INDEX IF NOT EXISTS idx_messages_created ON messages(created_at);
