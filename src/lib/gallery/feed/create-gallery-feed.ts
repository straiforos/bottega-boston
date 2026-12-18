import { env } from 'cloudflare:workers';
import { createFeedframerAdapter } from './feedframer.adapter';
import type { GalleryFeedPort, GalleryFeedStatus } from './gallery-feed.port';

const unconfigured: GalleryFeedPort = {
  async status(): Promise<GalleryFeedStatus> {
    return { configured: false, username: null };
  },
  async fetchStills() {
    throw new Error('FEEDFRAMER_API_KEY is not configured');
  },
};

/** Builds the gallery feed port from Worker secrets. */
export function createGalleryFeedPort(): GalleryFeedPort {
  const key = env.FEEDFRAMER_API_KEY?.trim();
  if (!key) return unconfigured;
  return createFeedframerAdapter(key);
}

export function isGalleryFeedConfigured() {
  return Boolean(env.FEEDFRAMER_API_KEY?.trim());
}
