import type { Json } from '@/lib/json';
import { galleryAssets } from './gallery-assets';
import {
  DEFAULT_GALLERY_LIMIT,
  MAX_GALLERY_LIMIT,
  MIN_GALLERY_LIMIT,
  type GalleryItem,
  type GallerySettings,
  type MediaVersion,
  type TileDraft,
} from './types';

export type { GalleryItem, GallerySettings, MediaVersion, TileDraft };
export { DEFAULT_GALLERY_LIMIT, MAX_GALLERY_LIMIT, MIN_GALLERY_LIMIT, GALLERY_SYNC_LIMIT } from './types';

export interface GalleryRow {
  id: string;
  media_type: string;
  asset_key: string | null;
  media_url: string | null;
  poster_url: string | null;
  variants: Json | null;
  alt: string;
  caption: string;
  sort_order: number;
  instagram_id?: string | null;
  permalink?: string | null;
  posted_at?: string | null;
  hidden?: boolean;
}

/** Parse home_content.gallery; missing or invalid fields fall back to defaults. */
export function parseGallerySettings(raw: unknown): GallerySettings {
  const data = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const limitRaw = typeof data.limit === 'number' ? data.limit : DEFAULT_GALLERY_LIMIT;
  const limit = Math.min(MAX_GALLERY_LIMIT, Math.max(MIN_GALLERY_LIMIT, Math.floor(limitRaw)));
  const pinnedIds = Array.isArray(data.pinnedIds)
    ? data.pinnedIds.filter((id): id is string => typeof id === 'string' && id.length > 0)
    : [];
  return { limit, pinnedIds };
}

/** First sentence of a caption, capped for alt text. */
export function altFromCaption(caption: string, max = 200): string {
  const trimmed = caption.trim().replace(/\s+/g, ' ');
  if (!trimmed) return 'Photo from Bottega on Instagram';
  const sentence = trimmed.split(/(?<=[.!?])\s+/)[0] ?? trimmed;
  return sentence.length <= max ? sentence : `${sentence.slice(0, max - 1).trimEnd()}…`;
}

function toItem(row: GalleryRow): GalleryItem | null {
  const bundled = row.asset_key ? galleryAssets[row.asset_key] : undefined;
  const versions = Array.isArray(row.variants) ? (row.variants as unknown as MediaVersion[]) : [];
  const url = row.media_url ?? bundled?.url;
  if (!url) return null;
  const staffAlt = row.alt.trim();
  return {
    id: row.id,
    type: row.media_type === 'video' ? ('video' as const) : ('image' as const),
    url,
    poster: row.poster_url ?? bundled?.poster ?? null,
    versions: versions.length ? versions : (bundled?.versions ?? []),
    alt: staffAlt || (row.instagram_id ? altFromCaption(row.caption) : row.alt),
    caption: row.instagram_id ? '' : row.caption,
    sortOrder: row.sort_order,
    permalink: row.permalink ?? null,
  };
}

/** Pure mapper: orders tiles, resolves bundled media, and drops rows with nothing to show. */
export function buildGalleryItems(rows: GalleryRow[]): GalleryItem[] {
  return [...rows]
    .sort((a, b) => a.sort_order - b.sort_order)
    .flatMap((row) => {
      const item = toItem(row);
      return item ? [item] : [];
    });
}

/**
 * Public strip from Instagram sync: hide, pin, then newest, capped at limit.
 * When no Instagram rows exist, falls back to bundled/manual tiles.
 */
export function resolvePublicGallery(rows: GalleryRow[], settings: GallerySettings): GalleryItem[] {
  const igRows = rows.filter((row) => row.instagram_id);
  if (igRows.length === 0) {
    return buildGalleryItems(rows.filter((row) => !row.instagram_id));
  }

  const visible = igRows.filter((row) => !row.hidden);
  const byId = new Map(visible.map((row) => [row.id, row]));
  const pinned: GalleryRow[] = [];
  for (const id of settings.pinnedIds) {
    const row = byId.get(id);
    if (row) {
      pinned.push(row);
      byId.delete(id);
    }
  }
  const rest = [...byId.values()].sort((a, b) => {
    const aTime = a.posted_at ?? '';
    const bTime = b.posted_at ?? '';
    if (aTime !== bTime) return bTime.localeCompare(aTime);
    return a.id.localeCompare(b.id);
  });

  return [...pinned, ...rest]
    .slice(0, settings.limit)
    .flatMap((row, index) => {
      const item = toItem({ ...row, sort_order: index });
      return item ? [item] : [];
    });
}

export function validateTileDraft(draft: TileDraft): string | null {
  if (!draft.alt.trim()) return 'Describe the photo or video for people using screen readers.';
  if (draft.alt.length > 200) return 'Keep the description under 200 characters.';
  if (draft.caption.length > 60) return 'Keep the caption under 60 characters.';
  return null;
}

/** Swap positions with the neighbour in the given direction; returns the two updates to make. */
export function moveTile(items: readonly GalleryItem[], id: string, direction: -1 | 1) {
  const index = items.findIndex((item) => item.id === id);
  const other = items[index + direction];
  if (index < 0 || !other) return [];
  return [
    { id, sortOrder: other.sortOrder },
    { id: other.id, sortOrder: items[index].sortOrder },
  ];
}
