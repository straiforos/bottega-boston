import { createServerFn } from '@tanstack/react-start';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { requireStaffSession } from '@/integrations/auth/session-middleware';
import { db, schema } from '@/lib/db';
import type { Json } from '@/lib/json';
import { isGalleryFeedConfigured } from '@/lib/gallery/feed/create-gallery-feed';
import { readFeedStatusRow } from '@/lib/gallery/feed/feed-status';
import { runGalleryFeedSync } from '@/lib/gallery/feed/sync.server';
import {
  MAX_GALLERY_LIMIT,
  MIN_GALLERY_LIMIT,
  parseGallerySettings,
  resolvePublicGallery,
} from './gallery-shared';

function mapGalleryRows(rows: (typeof schema.galleryItems.$inferSelect)[]) {
  return rows.map((r) => ({
    id: r.id,
    media_type: r.mediaType,
    asset_key: r.assetKey,
    media_url: r.mediaUrl,
    poster_url: r.posterUrl,
    variants: r.variants as Json | null,
    alt: r.alt,
    caption: r.caption,
    sort_order: r.sortOrder,
    instagram_id: r.instagramId,
    permalink: r.permalink,
    posted_at: r.postedAt,
    hidden: r.hidden,
  }));
}

async function loadGallerySettings() {
  const row = await db().query.homeContent.findFirst({
    where: eq(schema.homeContent.key, 'gallery'),
  });
  return parseGallerySettings(row?.data);
}

export const fetchGallery = createServerFn({ method: 'GET' }).handler(async () => {
  const rows = await db().select().from(schema.galleryItems);
  const settings = await loadGallerySettings();
  return resolvePublicGallery(mapGalleryRows(rows), settings);
});

export const fetchGalleryAdmin = createServerFn({ method: 'GET' })
  .middleware([requireStaffSession])
  .handler(async () => {
    const configured = isGalleryFeedConfigured();
    const [statusRow, settings, rows] = await Promise.all([
      readFeedStatusRow(),
      loadGallerySettings(),
      db().select().from(schema.galleryItems),
    ]);
    const mapped = mapGalleryRows(rows);
    const igRows = mapped
      .filter((r) => r.instagram_id)
      .sort((a, b) => (b.posted_at ?? '').localeCompare(a.posted_at ?? ''));
    return {
      feed: {
        configured,
        username: statusRow?.username ?? null,
        lastSyncedAt: statusRow?.lastSyncedAt ?? null,
        lastSyncError: statusRow?.lastSyncError ?? null,
      },
      settings,
      items: igRows.map((r) => ({
        id: r.id,
        instagramId: r.instagram_id!,
        url: r.media_type === 'video' ? (r.poster_url ?? r.media_url ?? '') : (r.media_url ?? ''),
        alt: r.alt,
        caption: r.caption,
        permalink: r.permalink,
        postedAt: r.posted_at,
        hidden: Boolean(r.hidden),
        pinned: settings.pinnedIds.includes(r.id),
      })),
    };
  });

export const saveGallerySettings = createServerFn({ method: 'POST' })
  .middleware([requireStaffSession])
  .inputValidator((input: unknown) =>
    z
      .object({
        limit: z.number().int().min(MIN_GALLERY_LIMIT).max(MAX_GALLERY_LIMIT),
        pinnedIds: z.array(z.string().min(1).max(80)).max(MAX_GALLERY_LIMIT),
      })
      .parse(input),
  )
  .handler(async ({ data }) => {
    await db()
      .insert(schema.homeContent)
      .values({
        key: 'gallery',
        data: { limit: data.limit, pinnedIds: data.pinnedIds },
        updatedAt: new Date().toISOString(),
      })
      .onConflictDoUpdate({
        target: schema.homeContent.key,
        set: {
          data: { limit: data.limit, pinnedIds: data.pinnedIds },
          updatedAt: new Date().toISOString(),
        },
      });
    return { ok: true };
  });

export const setGalleryItemHidden = createServerFn({ method: 'POST' })
  .middleware([requireStaffSession])
  .inputValidator((input: unknown) =>
    z.object({ id: z.string().min(1).max(80), hidden: z.boolean() }).parse(input),
  )
  .handler(async ({ data }) => {
    await db()
      .update(schema.galleryItems)
      .set({ hidden: data.hidden, updatedAt: new Date().toISOString() })
      .where(eq(schema.galleryItems.id, data.id));
    return { ok: true };
  });

export const setGalleryItemAlt = createServerFn({ method: 'POST' })
  .middleware([requireStaffSession])
  .inputValidator((input: unknown) =>
    z.object({ id: z.string().min(1).max(80), alt: z.string().max(200) }).parse(input),
  )
  .handler(async ({ data }) => {
    await db()
      .update(schema.galleryItems)
      .set({ alt: data.alt.trim(), updatedAt: new Date().toISOString() })
      .where(eq(schema.galleryItems.id, data.id));
    return { ok: true };
  });

export const syncGalleryFeed = createServerFn({ method: 'POST' })
  .middleware([requireStaffSession])
  .handler(async () => {
    const result = await runGalleryFeedSync();
    if (!result.ok) throw new Error(result.error ?? 'Sync failed');
    return result;
  });
