import { describe, expect, it } from 'vitest';
import { isDishStudioKey, menuImageKeyFromUrl, studioSourceUrl } from './studio-keys';

describe('studio keys', () => {
  it('allows keys under the dish folder only', () => {
    expect(isDishStudioKey('dish-1', 'menu-images/dish-1/studio.jpg')).toBe(true);
    expect(isDishStudioKey('dish-1', 'menu-images/dish-2/studio.jpg')).toBe(false);
    expect(isDishStudioKey('dish-1', 'gallery-media/dish-1/x.jpg')).toBe(false);
    expect(isDishStudioKey('dish-1', 'menu-images/dish-1/../secret')).toBe(false);
  });

  it('reads menu-images keys from relative and https URLs', () => {
    expect(menuImageKeyFromUrl('/media/menu-images/dish-0/studio.jpg')).toBe('menu-images/dish-0/studio.jpg');
    expect(menuImageKeyFromUrl('https://cdn.example/menu-images/dish-0/1-hq.webp')).toBe(
      'menu-images/dish-0/1-hq.webp',
    );
    expect(menuImageKeyFromUrl('/media/gallery-media/home-hero/x.webp')).toBeNull();
  });

  it('prefers the hq variant as the polish source', () => {
    expect(
      studioSourceUrl('/media/menu-images/dish-0/studio.jpg', [
        { key: 'thumb', url: '/thumb' },
        { key: 'hq', url: '/hq' },
      ]),
    ).toBe('/hq');
  });
});
