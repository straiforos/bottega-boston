export interface MediaVersion {
  readonly key: string;
  readonly url: string;
  readonly width: number;
}

export interface GalleryItem {
  readonly id: string;
  readonly type: 'image' | 'video';
  /** Default playable/viewable URL. */
  readonly url: string;
  readonly poster?: string | null;
  /** Sized versions: photos thumb/standard/hq, videos small/standard/hq. */
  readonly versions: readonly MediaVersion[];
  readonly alt: string;
  readonly caption: string;
  readonly sortOrder: number;
  /** Instagram post URL when the tile came from a sync. */
  readonly permalink?: string | null;
}

export interface GallerySettings {
  readonly limit: number;
  readonly pinnedIds: readonly string[];
}

export const DEFAULT_GALLERY_LIMIT = 10;
export const MIN_GALLERY_LIMIT = 1;
export const MAX_GALLERY_LIMIT = 24;
export const GALLERY_SYNC_LIMIT = 30;

export interface TileDraft {
  readonly alt: string;
  readonly caption: string;
}
