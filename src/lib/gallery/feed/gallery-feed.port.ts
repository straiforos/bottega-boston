/** Domain item pulled from any Instagram feed provider. */
export type GalleryFeedStill = {
  externalId: string;
  mediaUrl: string;
  permalink: string;
  caption: string;
  postedAt: string;
  kind: 'image' | 'video';
  posterUrl: string | null;
};

export type GalleryFeedStatus = {
  configured: boolean;
  username: string | null;
};

/** Port: fetch recent gallery items for the home gallery sync. */
export interface GalleryFeedPort {
  status(): Promise<GalleryFeedStatus>;
  fetchStills(limit: number): Promise<GalleryFeedStill[]>;
}
