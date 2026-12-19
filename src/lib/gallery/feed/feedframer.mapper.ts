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

const IMAGE_EXT = /\.(jpe?g|png|webp|gif)(\?|$)/i;

/**
 * Keep IMAGE, CAROUSEL_ALBUM, and VIDEO/REELS.
 * Carousels use Feedframer's first-item mediaUrl. Videos keep the mp4 plus thumbnail poster.
 * When Instagram withheld the video file, fall back to the thumbnail still.
 */
export function mapFeedframerStills(posts: readonly FeedframerPost[], limit: number): GalleryFeedStill[] {
  const items: GalleryFeedStill[] = [];
  for (const post of posts) {
    if (items.length >= limit) break;
    const item = itemFromPost(post);
    if (item) items.push(item);
  }
  return items;
}

function itemFromPost(post: FeedframerPost): GalleryFeedStill | null {
  const type = (post.mediaType ?? '').toUpperCase();
  const mediaUrl = post.mediaUrl?.trim() || '';
  const thumbnailUrl = post.thumbnailUrl?.trim() || '';
  const permalink = post.permalink?.trim();
  const postedAt = post.timestamp?.trim();
  const id = post.id != null ? String(post.id) : '';
  if (!id || !permalink || !postedAt) return null;

  const base = {
    externalId: id,
    permalink,
    caption: (post.caption ?? '').trim(),
    postedAt,
  };

  if (type === 'VIDEO' || type === 'REELS' || looksLikeVideoUrl(mediaUrl)) {
    if (mediaUrl && !looksLikeImageUrl(mediaUrl)) {
      return { ...base, kind: 'video', mediaUrl, posterUrl: thumbnailUrl || null };
    }
    const stillUrl = thumbnailUrl || mediaUrl;
    if (!stillUrl) return null;
    return { ...base, kind: 'image', mediaUrl: stillUrl, posterUrl: null };
  }

  if (type !== 'IMAGE' && type !== 'CAROUSEL_ALBUM') return null;
  if (!mediaUrl) return null;
  return { ...base, kind: 'image', mediaUrl, posterUrl: null };
}

function looksLikeImageUrl(url: string): boolean {
  return IMAGE_EXT.test(url);
}

function looksLikeVideoUrl(url: string): boolean {
  return /\.(mp4|mov|m4v|webm)(\?|$)/i.test(url);
}
