-- Instagram-connected gallery: connection row, synced media columns, staff settings stay in home_content.

CREATE TABLE instagram_connection (
  id text PRIMARY KEY DEFAULT 'site',
  ig_user_id text NOT NULL,
  username text NOT NULL,
  access_token_cipher text NOT NULL,
  expires_at text NOT NULL,
  connected_by text NOT NULL,
  connected_at text NOT NULL DEFAULT (datetime('now')),
  last_synced_at text,
  last_sync_error text
);

ALTER TABLE gallery_items ADD COLUMN instagram_id text;
ALTER TABLE gallery_items ADD COLUMN permalink text;
ALTER TABLE gallery_items ADD COLUMN posted_at text;
ALTER TABLE gallery_items ADD COLUMN hidden integer NOT NULL DEFAULT 0;

CREATE UNIQUE INDEX gallery_items_instagram_id_uq ON gallery_items(instagram_id) WHERE instagram_id IS NOT NULL;
