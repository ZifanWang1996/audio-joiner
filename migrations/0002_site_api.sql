CREATE TABLE IF NOT EXISTS shipsite_contact_messages (
  id TEXT PRIMARY KEY, path TEXT NOT NULL, payload TEXT NOT NULL, created_at TEXT NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS audio_joiner_contact_request_id
  ON shipsite_contact_messages(json_extract(payload, '$.request_id')) WHERE json_valid(payload);
CREATE TABLE IF NOT EXISTS shipsite_events (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, path TEXT NOT NULL, props TEXT NOT NULL, occurred_at TEXT NOT NULL
);
ALTER TABLE shipsite_events ADD COLUMN sid TEXT;
CREATE INDEX IF NOT EXISTS audio_joiner_events_time ON shipsite_events(occurred_at);
CREATE TABLE IF NOT EXISTS audio_joiner_rate_log (
  scope TEXT NOT NULL, visitor TEXT NOT NULL, at INTEGER NOT NULL, token TEXT NOT NULL,
  PRIMARY KEY (scope, visitor, at, token)
);
CREATE INDEX IF NOT EXISTS audio_joiner_rate_time ON audio_joiner_rate_log(at);
