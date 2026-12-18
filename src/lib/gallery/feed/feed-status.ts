import { eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';

export const FEED_STATUS_ID = 'site';

export type GalleryFeedStatusPublic = {
  configured: boolean;
  username: string | null;
  lastSyncedAt: string | null;
  lastSyncError: string | null;
};

export async function readFeedStatusRow() {
  return db().query.galleryFeedStatus.findFirst({
    where: eq(schema.galleryFeedStatus.id, FEED_STATUS_ID),
  });
}

export async function markFeedSyncResult(ok: boolean, error: string | null, username?: string | null) {
  const row = await readFeedStatusRow();
  const patch = ok
    ? {
        lastSyncedAt: new Date().toISOString(),
        lastSyncError: null as string | null,
        ...(username ? { username } : {}),
      }
    : {
        lastSyncError: error,
        ...(username ? { username } : {}),
      };

  if (row) {
    await db()
      .update(schema.galleryFeedStatus)
      .set(patch)
      .where(eq(schema.galleryFeedStatus.id, FEED_STATUS_ID));
    return;
  }

  await db().insert(schema.galleryFeedStatus).values({
    id: FEED_STATUS_ID,
    username: username ?? null,
    lastSyncedAt: ok ? new Date().toISOString() : null,
    lastSyncError: ok ? null : error,
  });
}
