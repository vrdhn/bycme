-- Seed 009: Sample system notifications and messages

INSERT INTO messages (
  id,
  recipient_id,
  sender_id,
  title,
  body,
  category,
  is_read,
  read_at,
  created_at
)
VALUES
  (
    'msg-sample-001',
    'rdr-001',
    NULL,
    'Welcome to Bycme',
    'Your rider account is active at Gate 1 Hub. You can view available cycles and start riding.',
    'system',
    0,
    NULL,
    datetime('now', '-2 hours')
  ),
  (
    'msg-sample-002',
    'rdr-002',
    'admin-001',
    'Facility Notice',
    'Gate 2 shed will undergo scheduled maintenance this Sunday morning.',
    'announcement',
    1,
    datetime('now', '-1 hour'),
    datetime('now', '-1 day')
  ),
  (
    'msg-sample-003',
    'mgr-001',
    NULL,
    'HubHero Assigned',
    'You are currently assigned as manager for Gate 1 Hub.',
    'role',
    0,
    NULL,
    datetime('now', '-3 hours')
  ),
  (
    'msg-sample-004',
    'admin-001',
    NULL,
    'System Diagnostic Status',
    'All system services are operational and running normal diagnostics.',
    'system',
    0,
    NULL,
    datetime('now', '-1 hour')
  )
ON CONFLICT(id) DO UPDATE SET
  title = excluded.title,
  body = excluded.body,
  category = excluded.category,
  is_read = excluded.is_read;
