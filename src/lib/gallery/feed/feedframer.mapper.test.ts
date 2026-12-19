import { describe, expect, it } from 'vitest';
import { mapFeedframerStills, type FeedframerPost } from './feedframer.mapper';

const post = (over: Partial<FeedframerPost>): FeedframerPost => ({
  id: '1',
  caption: 'Ciao',
  mediaType: 'IMAGE',
  mediaUrl: 'https://cdn.feedframer.com/a.jpg',
  permalink: 'https://www.instagram.com/p/x/',
  timestamp: '2026-01-01T12:00:00+00:00',
  ...over,
});

describe('mapFeedframerStills', () => {
  it('keeps images, carousels, and videos', () => {
    const items = mapFeedframerStills(
      [
        post({ id: 'img', mediaType: 'IMAGE' }),
        post({
          id: 'vid',
          mediaType: 'VIDEO',
          mediaUrl: 'https://cdn.feedframer.com/a.mp4',
          thumbnailUrl: 'https://cdn.feedframer.com/a.jpg',
        }),
        post({
          id: 'reel',
          mediaType: 'REELS',
          mediaUrl: 'https://cdn.feedframer.com/r.mp4',
          thumbnailUrl: 'https://cdn.feedframer.com/r.jpg',
        }),
        post({
          id: 'car',
          mediaType: 'CAROUSEL_ALBUM',
          mediaUrl: 'https://cdn.feedframer.com/first.jpg',
        }),
      ],
      30,
    );
    expect(items.map((item) => item.externalId)).toEqual(['img', 'vid', 'reel', 'car']);
    expect(items[1]).toMatchObject({
      kind: 'video',
      mediaUrl: 'https://cdn.feedframer.com/a.mp4',
      posterUrl: 'https://cdn.feedframer.com/a.jpg',
    });
    expect(items[3]?.mediaUrl).toBe('https://cdn.feedframer.com/first.jpg');
  });

  it('uses the thumbnail still when Instagram withheld the video file', () => {
    const items = mapFeedframerStills(
      [
        post({
          id: 'vid',
          mediaType: 'VIDEO',
          mediaUrl: 'https://cdn.feedframer.com/a.jpg',
          thumbnailUrl: 'https://cdn.feedframer.com/thumb.jpg',
        }),
      ],
      10,
    );
    expect(items).toEqual([
      expect.objectContaining({
        externalId: 'vid',
        kind: 'image',
        mediaUrl: 'https://cdn.feedframer.com/thumb.jpg',
        posterUrl: null,
      }),
    ]);
  });

  it('treats a carousel whose first item is video as a video', () => {
    const items = mapFeedframerStills(
      [
        post({
          id: 'car',
          mediaType: 'CAROUSEL_ALBUM',
          mediaUrl: 'https://cdn.feedframer.com/first.mp4',
          thumbnailUrl: 'https://cdn.feedframer.com/first.jpg',
        }),
      ],
      10,
    );
    expect(items[0]).toMatchObject({
      kind: 'video',
      mediaUrl: 'https://cdn.feedframer.com/first.mp4',
      posterUrl: 'https://cdn.feedframer.com/first.jpg',
    });
  });

  it('respects the limit', () => {
    const posts = Array.from({ length: 5 }, (_, i) => post({ id: String(i) }));
    expect(mapFeedframerStills(posts, 2)).toHaveLength(2);
  });

  it('drops posts missing required fields', () => {
    expect(
      mapFeedframerStills([post({ permalink: null }), post({ mediaUrl: '' }), post({ id: 'ok' })], 10),
    ).toHaveLength(1);
  });
});
