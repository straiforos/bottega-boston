import type { GalleryFeedStill } from './gallery-feed.port';

/** Subset of Feedframer GET /api/v1/me post fields we read. */
export type FeedframerPost = {
  id?: string | number;
  caption?: string | null;
  mediaType?: string | null;
  mediaUrl?: string | null;
  thumbnailUrl?: string | null;
  permalink?: string | null;
  timestamp?: string | null;
};

export type FeedframerMeResponse = {
  username?: string | null;
  posts?: FeedframerPost[] | null;
};

/**
 * Keep IMAGE and CAROUSEL_ALBUM (Feedframer's mediaUrl is the first carousel item).
 * Skip VIDEO / REELS and posts missing a usable image URL or permalink.
 */
export function mapFeedframerStills(posts: readonly FeedframerPost[], limit: number): GalleryFeedStill[] {
  const stills: GalleryFeedStill[] = [];
  for (const post of posts) {
    if (stills.length >= limit) break;
    const still = stillFromPost(post);
    if (still) stills.push(still);
  }
  return stills;
}

function stillFromPost(post: FeedframerPost): GalleryFeedStill | null {
  const type = (post.mediaType ?? '').toUpperCase();
  if (type !== 'IMAGE' && type !== 'CAROUSEL_ALBUM') return null;
  const mediaUrl = post.mediaUrl?.trim();
  const permalink = post.permalink?.trim();
  const postedAt = post.timestamp?.trim();
  const id = post.id != null ? String(post.id) : '';
  if (!id || !mediaUrl || !permalink || !postedAt) return null;
  return {
    externalId: id,
    mediaUrl,
    permalink,
    caption: (post.caption ?? '').trim(),
    postedAt,
  };
}
