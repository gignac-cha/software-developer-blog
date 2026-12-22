-- One row per beacon sent by @tes.cha/footprint.
CREATE TABLE footprints (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  received_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  uuid TEXT NOT NULL,
  href TEXT,
  pathname TEXT,
  referrer TEXT,
  user_agent TEXT,
  country TEXT,
  arguments TEXT NOT NULL,
  payload TEXT NOT NULL
);

CREATE INDEX footprints_uuid ON footprints (uuid);
CREATE INDEX footprints_received_at ON footprints (received_at);
