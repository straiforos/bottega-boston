---
name: Feedframer gallery adapter
overview: Replace Meta Instagram OAuth with a GalleryFeedPort + Feedframer adapter so the home gallery still uses Bottega tiles while Feedframer owns the Meta connection.
todos:
  - id: port
    content: Add GalleryFeedPort, Feedframer adapter, and FEEDFRAMER_API_KEY env wiring
    status: completed
  - id: sync
    content: Refactor sync to use the port; keep R2 rehost and gallery_items upsert
    status: completed
  - id: remove-oauth
    content: Remove Meta Instagram OAuth routes, token crypto, and INSTAGRAM_* secrets
    status: completed
  - id: admin
    content: Simplify /admin/gallery for Feedframer status + Sync now; keep pin/hide/limit/alt
    status: completed
  - id: docs-tests
    content: Update AGENTS.md and add mapper/sync port tests
    status: completed
isProject: false
---

# Feedframer port/adapter gallery

Replace the custom Instagram Login sync with a **port/adapter**: Feedframer supplies posts; Bottega keeps `GalleryTile`, pin/hide/limit, R2 rehost, and `/admin/gallery`. Feedframer is the Meta tech provider (no LLC/BV on Bottega). Use **Premium** so `page[size]` can exceed 6.

```mermaid
flowchart LR
  Staff -->|"connect in Feedframer"| Feedframer
  Cron --> Port
  Port --> Adapter
  Adapter -->|"GET /api/v1/me"| Feedframer
  Adapter --> Sync
  Sync --> R2
  Sync --> D1
  Home --> GalleryTile
```

## Port and adapter

Add under `src/lib/gallery/feed/`:

- **`gallery-feed.port.ts`** — `GalleryFeedStill` (`externalId`, `mediaUrl`, `permalink`, `caption`, `postedAt`) and `GalleryFeedPort` with `status()` and `fetchStills(limit)`.
- **`feedframer.adapter.ts`** — `GET https://feedframer.com/api/v1/me?api_key=…&page[size]=N`. Prefer IMAGE stills; for carousels use the first image URL Feedframer returns; skip VIDEO/REELS. Map into `GalleryFeedStill`.
- **`create-gallery-feed.ts`** — builds the Feedframer adapter from `env.FEEDFRAMER_API_KEY`. Missing key → `configured: false`.

Credential: **Worker secret** `FEEDFRAMER_API_KEY` (`.dev.vars`, [worker-configuration.d.ts](worker-configuration.d.ts), [.env.example](.env.example), [.github/workflows/deploy.yml](.github/workflows/deploy.yml)). Staff connects `@eatbottega` in Feedframer’s dashboard; Bottega never runs Meta OAuth.

## Sync

Move/refactor [src/lib/instagram/sync.server.ts](src/lib/instagram/sync.server.ts) → `src/lib/gallery/feed/sync.server.ts`:

1. `port.fetchStills(GALLERY_SYNC_LIMIT)` (30).
2. Rehost each still to R2 under `gallery/ig/{externalId}` (same as today).
3. Upsert `gallery_items` keyed by `instagram_id`; preserve staff `alt` / `hidden`.
4. Delete stale non-pinned/non-hidden synced rows; after first successful sync delete bundled `asset_key` seeds.
5. Write `last_synced_at` / `last_sync_error` on a thin status row.

[src/worker.ts](src/worker.ts) keeps the 6-hour cron calling this sync.

## Remove Meta OAuth

Delete:

- [src/routes/api/auth/instagram.ts](src/routes/api/auth/instagram.ts), [instagram.callback.ts](src/routes/api/auth/instagram.callback.ts)
- [src/lib/instagram/token-crypto.ts](src/lib/instagram/token-crypto.ts) (+ test)
- Meta token fields / encrypt usage in [src/lib/instagram/connection.ts](src/lib/instagram/connection.ts)
- `INSTAGRAM_APP_ID` / `INSTAGRAM_APP_SECRET`
- Instagram-specific oauth cookie usage if only used for this flow

Repurpose `instagram_connection` (or equivalent status table) to store **username**, **last_synced_at**, **last_sync_error** only — no ciphertext. “Configured” = `FEEDFRAMER_API_KEY` set; username filled after first successful `/me`.

## Admin UI

Update [src/features/gallery/GalleryAdminPage.tsx](src/features/gallery/GalleryAdminPage.tsx) and [src/content/en/gallery.ts](src/content/en/gallery.ts):

- Remove Connect / Disconnect OAuth and `?ig=` callback handling.
- Show configured vs missing key, `@username`, Sync now, last sync / error.
- Keep limit, pin, hide, alt.

Public path unchanged: [resolvePublicGallery](src/lib/gallery/gallery-shared.ts), [GalleryTile](src/features/home/components/GalleryTile.tsx), [SocialSection](src/features/home/sections/SocialSection.tsx).

## Docs and tests

- Update gallery bullets in [AGENTS.md](AGENTS.md): Feedframer port, not Instagram Login.
- Vitest: Feedframer JSON → stills mapper; sync with a fake port; public picker regression stays.
- Note in AGENTS: Free Feedframer is 6 posts; production needs Premium for the default home limit of 10.

## Ops after ship

1. Connect `@eatbottega` in Feedframer (Business/Creator).
2. Use Premium.
3. Set `FEEDFRAMER_API_KEY`.
4. Staff → `/admin/gallery` → Sync now.
