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
  it('keeps images and carousels, skips video and reels', () => {
    const stills = mapFeedframerStills(
      [
        post({ id: 'img', mediaType: 'IMAGE' }),
        post({ id: 'vid', mediaType: 'VIDEO', mediaUrl: 'https://cdn.feedframer.com/a.mp4' }),
        post({ id: 'reel', mediaType: 'REELS', mediaUrl: 'https://cdn.feedframer.com/r.mp4' }),
        post({
          id: 'car',
          mediaType: 'CAROUSEL_ALBUM',
          mediaUrl: 'https://cdn.feedframer.com/first.jpg',
        }),
      ],
      30,
    );
    expect(stills.map((s) => s.externalId)).toEqual(['img', 'car']);
    expect(stills[1]?.mediaUrl).toBe('https://cdn.feedframer.com/first.jpg');
  });

  it('respects the limit', () => {
    const posts = Array.from({ length: 5 }, (_, i) => post({ id: String(i) }));
    expect(mapFeedframerStills(posts, 2)).toHaveLength(2);
  });

  it('drops posts missing required fields', () => {
    expect(
      mapFeedframerStills(
        [post({ permalink: null }), post({ mediaUrl: '' }), post({ id: 'ok' })],
        10,
      ),
    ).toHaveLength(1);
  });
});
