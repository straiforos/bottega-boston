import { describe, expect, it, vi } from 'vitest';

vi.mock('./gallery-assets', () => ({
  galleryAssets: { 'social-1': { url: '/bundled-1.jpg', versions: [] } },
}));

import {
  altFromCaption,
  buildGalleryItems,
  moveTile,
  parseGallerySettings,
  resolvePublicGallery,
  validateTileDraft,
  type GalleryRow,
} from './gallery-shared';

const row = (over: Partial<GalleryRow>): GalleryRow => ({
  id: 'a',
  media_type: 'image',
  asset_key: null,
  media_url: null,
  poster_url: null,
  variants: null,
  alt: 'alt',
  caption: '',
  sort_order: 0,
  instagram_id: null,
  permalink: null,
  posted_at: null,
  hidden: false,
  ...over,
});

const ig = (over: Partial<GalleryRow>): GalleryRow =>
  row({
    id: over.id ?? 'ig-1',
    instagram_id: over.instagram_id ?? '100',
    media_url: over.media_url ?? '/ig.jpg',
    posted_at: over.posted_at ?? '2026-01-02T12:00:00+0000',
    permalink: over.permalink ?? 'https://www.instagram.com/p/abc/',
    caption: over.caption ?? 'Fresh pasta tonight. Come by.',
    alt: over.alt ?? '',
    ...over,
  });

describe('gallery rules', () => {
  it('requires alt text', () => {
    expect(validateTileDraft({ alt: '  ', caption: '' })).toMatch(/screen readers/);
  });

  it('resolves bundled media by asset key', () => {
    const items = buildGalleryItems([row({ asset_key: 'social-1', sort_order: 1 })]);
    expect(items[0]?.url).toBe('/bundled-1.jpg');
  });

  it('drops rows with nothing to show', () => {
    expect(buildGalleryItems([row({})])).toEqual([]);
  });

  it('swaps sort order with a neighbour', () => {
    const items = [
      { id: 'a', type: 'image' as const, url: '/a', poster: null, versions: [], alt: '', caption: '', sortOrder: 0 },
      { id: 'b', type: 'image' as const, url: '/b', poster: null, versions: [], alt: '', caption: '', sortOrder: 1 },
    ];
    expect(moveTile(items, 'a', 1)).toEqual([
      { id: 'a', sortOrder: 1 },
      { id: 'b', sortOrder: 0 },
    ]);
  });

  it('defaults gallery settings to limit 10', () => {
    expect(parseGallerySettings(null)).toEqual({ limit: 10, pinnedIds: [] });
    expect(parseGallerySettings({ limit: 3, pinnedIds: ['x'] })).toEqual({ limit: 3, pinnedIds: ['x'] });
    expect(parseGallerySettings({ limit: 99 }).limit).toBe(24);
  });

  it('falls back to bundled tiles when no Instagram rows exist', () => {
    const items = resolvePublicGallery([row({ asset_key: 'social-1', id: 'tile-1' })], { limit: 10, pinnedIds: [] });
    expect(items).toHaveLength(1);
    expect(items[0]?.id).toBe('tile-1');
  });

  it('hides posts, pins first, then fills newest up to the limit', () => {
    const rows = [
      ig({ id: 'old', instagram_id: '1', posted_at: '2026-01-01T00:00:00+0000', media_url: '/old.jpg' }),
      ig({ id: 'new', instagram_id: '2', posted_at: '2026-01-03T00:00:00+0000', media_url: '/new.jpg' }),
      ig({ id: 'mid', instagram_id: '3', posted_at: '2026-01-02T00:00:00+0000', media_url: '/mid.jpg' }),
      ig({ id: 'hid', instagram_id: '4', posted_at: '2026-01-04T00:00:00+0000', media_url: '/hid.jpg', hidden: true }),
      ig({ id: 'pin', instagram_id: '5', posted_at: '2025-01-01T00:00:00+0000', media_url: '/pin.jpg' }),
    ];
    const items = resolvePublicGallery(rows, { limit: 3, pinnedIds: ['pin'] });
    expect(items.map((i) => i.id)).toEqual(['pin', 'new', 'mid']);
    expect(items.every((i) => i.caption === '')).toBe(true);
  });

  it('keeps synced video rows playable with their poster', () => {
    const items = resolvePublicGallery(
      [
        ig({
          id: 'clip',
          instagram_id: '9',
          media_type: 'video',
          media_url: '/media/gallery/ig/9.mp4',
          poster_url: '/media/gallery/ig/9-poster.jpg',
        }),
      ],
      { limit: 10, pinnedIds: [] },
    );
    expect(items[0]).toMatchObject({
      type: 'video',
      url: '/media/gallery/ig/9.mp4',
      poster: '/media/gallery/ig/9-poster.jpg',
    });
  });

  it('builds alt from the caption when staff left it blank', () => {
    expect(altFromCaption('Hello world. More text.')).toBe('Hello world.');
    const items = resolvePublicGallery([ig({ alt: '', caption: 'Sunday lunch at Bottega.' })], {
      limit: 10,
      pinnedIds: [],
    });
    expect(items[0]?.alt).toBe('Sunday lunch at Bottega.');
  });
});
