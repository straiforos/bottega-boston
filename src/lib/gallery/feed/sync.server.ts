import { and, eq, inArray, isNotNull, isNull } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { GALLERY_SYNC_LIMIT, parseGallerySettings } from '@/lib/gallery/gallery-shared';
import { createGalleryFeedPort, isGalleryFeedConfigured } from './create-gallery-feed';
import { markFeedSyncResult } from './feed-status';
import type { GalleryFeedStill } from './gallery-feed.port';
import { rehostFeedItem } from './rehost.server';

async function readPinnedIds(): Promise<string[]> {
  const row = await db().query.homeContent.findFirst({
    where: eq(schema.homeContent.key, 'gallery'),
  });
  return [...parseGallerySettings(row?.data).pinnedIds];
}

async function upsertStills(stills: readonly GalleryFeedStill[]) {
  const pinnedIds = new Set(await readPinnedIds());
  const existing = await db().select().from(schema.galleryItems).where(isNotNull(schema.galleryItems.instagramId));
  const byIg = new Map(existing.map((row) => [row.instagramId!, row]));

  const keepIds = new Set<string>();
  let sortOrder = 0;
  for (const still of stills) {
    const hosted = await rehostFeedItem(still);
    const prev = byIg.get(still.externalId);
    const id = prev?.id ?? `ig-${still.externalId}`;
    keepIds.add(id);
    const fields = {
      mediaUrl: hosted.mediaUrl,
      posterUrl: hosted.posterUrl,
      caption: still.caption,
      sortOrder,
      updatedAt: new Date().toISOString(),
      permalink: still.permalink,
      postedAt: still.postedAt,
      assetKey: null,
      mediaType: hosted.kind,
      variants: null,
    };
    if (prev) {
      await db().update(schema.galleryItems).set(fields).where(eq(schema.galleryItems.id, id));
    } else {
      await db()
        .insert(schema.galleryItems)
        .values({
          id,
          ...fields,
          alt: '',
          instagramId: still.externalId,
          hidden: false,
        });
    }
    sortOrder += 1;
  }

  const stale = existing
    .filter((row) => !keepIds.has(row.id) && !row.hidden && !pinnedIds.has(row.id))
    .map((row) => row.id);
  if (stale.length) {
    await db().delete(schema.galleryItems).where(inArray(schema.galleryItems.id, stale));
  }

  if (stills.length > 0) {
    await db()
      .delete(schema.galleryItems)
      .where(and(isNull(schema.galleryItems.instagramId)));
  }
}

/** Pull latest posts via the gallery feed port, rehost on R2, upsert gallery_items. */
export async function runGalleryFeedSync(): Promise<{ ok: boolean; count: number; error?: string }> {
  if (!isGalleryFeedConfigured()) {
    return { ok: false, count: 0, error: 'FEEDFRAMER_API_KEY is not configured' };
  }

  const port = createGalleryFeedPort();
  try {
    const status = await port.status();
    const stills = await port.fetchStills(GALLERY_SYNC_LIMIT);
    await upsertStills(stills);
    await markFeedSyncResult(true, null, status.username);
    return { ok: true, count: stills.length };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    await markFeedSyncResult(false, message).catch(() => undefined);
    return { ok: false, count: 0, error: message };
  }
}
