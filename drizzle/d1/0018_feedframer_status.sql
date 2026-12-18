-- Thin gallery feed status for Feedframer sync (no encrypted Instagram tokens).

CREATE TABLE gallery_feed_status (
  id text PRIMARY KEY DEFAULT 'site',
  username text,
  last_synced_at text,
  last_sync_error text
);

INSERT INTO gallery_feed_status (id, username, last_synced_at, last_sync_error)
SELECT id, username, last_synced_at, last_sync_error FROM instagram_connection;

DROP TABLE instagram_connection;
