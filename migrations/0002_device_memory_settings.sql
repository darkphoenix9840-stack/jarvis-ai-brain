-- Device-scoped memory consent settings.
-- Use a new table because the existing memory_settings table belongs to a
-- legacy user_id/memory_enabled schema and must remain untouched.
CREATE TABLE IF NOT EXISTS jarvis_memory_settings (
  device_id TEXT PRIMARY KEY,
  enabled INTEGER NOT NULL DEFAULT 0 CHECK (enabled IN (0, 1)),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
