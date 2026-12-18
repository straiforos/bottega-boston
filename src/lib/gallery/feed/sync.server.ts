import { and, eq, inArray, isNotNull, isNull } from 'drizzle-orm';
import { env } from 'cloudflare:workers';
import { db, schema } from '@/lib/db';
import { GALLERY_SYNC_LIMIT, parseGallerySettings } from '@/lib/gallery/gallery-shared';
import { publicMediaUrl } from '@/lib/r2/presign';
import { createGalleryFeedPort, isGalleryFeedConfigured } from './create-gallery-feed';
import { markFeedSyncResult } from './feed-status';
import type { GalleryFeedStill } from './gallery-feed.port';

const MAX_BYTES = 8 * 1024 * 1024;

async function rehostImage(externalId: string, mediaUrl: string): Promise<string> {
  const res = await fetch(mediaUrl);
  if (!res.ok) throw new Error(`Download failed for ${externalId} (${res.status})`);
  const contentType = (res.headers.get('content-type') ?? '').split(';')[0]?.trim().toLowerCase() ?? '';
  if (!contentType.startsWith('image/')) throw new Error(`Non-image content for ${externalId}`);
  const buffer = await res.arrayBuffer();
  if (buffer.byteLength > MAX_BYTES) throw new Error(`Image too large for ${externalId}`);
  const ext = contentType.includes('png')
    ? 'png'
    : contentType.includes('webp')
      ? 'webp'
      : contentType.includes('gif')
        ? 'gif'
        : 'jpg';
  const key = `gallery/ig/${externalId}.${ext}`;
  await env.MEDIA.put(key, buffer, {
    httpMetadata: { contentType },
  });
  return publicMediaUrl(key);
}

async function readPinnedIds(): Promise<string[]> {
  const row = await db().query.homeContent.findFirst({
    where: eq(schema.homeContent.key, 'gallery'),
  });
  return [...parseGallerySettings(row?.data).pinnedIds];
}

async function upsertStills(stills: readonly GalleryFeedStill[]) {
  const pinnedIds = new Set(await readPinnedIds());
  const existing = await db()
    .select()
    .from(schema.galleryItems)
    .where(isNotNull(schema.galleryItems.instagramId));
  const byIg = new Map(existing.map((row) => [row.instagramId!, row]));

  const keepIds = new Set<string>();
  let sortOrder = 0;
  for (const still of stills) {
    const publicUrl = await rehostImage(still.externalId, still.mediaUrl);
    const prev = byIg.get(still.externalId);
    const id = prev?.id ?? `ig-${still.externalId}`;
    keepIds.add(id);
    if (prev) {
      await db()
        .update(schema.galleryItems)
        .set({
          mediaUrl: publicUrl,
          caption: still.caption,
          sortOrder,
          updatedAt: new Date().toISOString(),
          permalink: still.permalink,
          postedAt: still.postedAt,
          assetKey: null,
          mediaType: 'image',
        })
        .where(eq(schema.galleryItems.id, id));
    } else {
      await db().insert(schema.galleryItems).values({
        id,
        mediaType: 'image',
        assetKey: null,
        mediaUrl: publicUrl,
        posterUrl: null,
        variants: null,
        alt: '',
        caption: still.caption,
        sortOrder,
        updatedAt: new Date().toISOString(),
        instagramId: still.externalId,
        permalink: still.permalink,
        postedAt: still.postedAt,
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
    await db().delete(schema.galleryItems).where(and(isNull(schema.galleryItems.instagramId)));
  }
}

/** Pull latest stills via the gallery feed port, rehost on R2, upsert gallery_items. */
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
