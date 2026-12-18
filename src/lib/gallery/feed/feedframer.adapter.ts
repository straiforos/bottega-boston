import type { GalleryFeedPort, GalleryFeedStatus, GalleryFeedStill } from './gallery-feed.port';
import { mapFeedframerStills, type FeedframerMeResponse } from './feedframer.mapper';

const FEEDFRAMER_ME = 'https://feedframer.com/api/v1/me';

/** Feedframer JSON adapter — they own Meta OAuth; we only hold an API key. */
export function createFeedframerAdapter(apiKey: string): GalleryFeedPort {
  const key = apiKey.trim();

  async function fetchMe(limit: number): Promise<FeedframerMeResponse> {
    const url = new URL(FEEDFRAMER_ME);
    url.searchParams.set('api_key', key);
    url.searchParams.set('page[size]', String(Math.max(1, Math.min(100, limit))));
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Feedframer request failed (${res.status})`);
    return (await res.json()) as FeedframerMeResponse;
  }

  return {
    async status(): Promise<GalleryFeedStatus> {
      if (!key) return { configured: false, username: null };
      try {
        const me = await fetchMe(1);
        return { configured: true, username: me.username?.trim() || null };
      } catch {
        return { configured: true, username: null };
      }
    },

    async fetchStills(limit: number): Promise<GalleryFeedStill[]> {
      if (!key) throw new Error('FEEDFRAMER_API_KEY is not configured');
      // Request extra so VIDEO/REELS can be skipped while still filling the sync pool.
      const me = await fetchMe(Math.min(100, Math.max(limit * 2, limit)));
      return mapFeedframerStills(me.posts ?? [], limit);
    },
  };
}
