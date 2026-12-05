import { describe, expect, it } from 'vitest';
import { cardInk, defaultHomeContent, hrefIssue, mergeHomeContent, validateCard, validateHero } from './home-shared';

describe('home content', () => {
  it('keeps exactly three cards', () => {
    expect(mergeHomeContent([{ key: 'card-4', data: { title: 'x' } }]).cards).toHaveLength(3);
  });
  it('applies a stored card shape and style', () => {
    const c = mergeHomeContent([{ key: 'card-1', data: { shape: 'arch', variant: 'forest' } }]).cards[0];
    expect([c.shape, c.variant]).toEqual(['arch', 'forest']);
  });
  it('dark surfaces use cream ink, light use forest', () => {
    expect(cardInk('cobalt').text).toBe('cream');
    expect(cardInk('forest').text).toBe('cream');
    expect(cardInk('mustard').text).toBe('forest');
  });
  it('rejects unsafe links', () => {
    expect(validateCard({ ...defaultHomeContent.cards[0], linkHref: 'javascript:alert(1)' })).not.toBeNull();
  });
  it('rejects mailto: used with a web URL', () => {
    const message = hrefIssue('mailto:https://eatbottega.com');
    expect(message).toMatch(/email addresses, not web URLs/i);
    expect(validateCard({ ...defaultHomeContent.cards[0], linkHref: 'mailto:www.example.com' })).toMatch(/email addresses, not web URLs/i);
  });
  it('allows mailto: with an email and query', () => {
    expect(hrefIssue('mailto:ciao@eatbottega.com?subject=Hello')).toBeNull();
    expect(validateCard({ ...defaultHomeContent.cards[2] })).toBeNull();
  });
  it('allows an optional badge link to a menu section', () => {
    expect(
      validateCard({
        ...defaultHomeContent.cards[0],
        badge: 'Catering',
        badgeHref: '/menu?section=catering',
      }),
    ).toBeNull();
  });
  it('rejects a badge link without label text', () => {
    expect(validateCard({ ...defaultHomeContent.cards[0], badge: '', badgeHref: '/menu?section=catering' })).not.toBeNull();
  });
  it('merges stored badgeHref onto a card', () => {
    const c = mergeHomeContent([
      { key: 'card-1', data: { badge: 'Catering', badgeHref: '/menu?section=catering' } },
    ]).cards[0];
    expect(c.badge).toBe('Catering');
    expect(c.badgeHref).toBe('/menu?section=catering');
  });
  it('allows an optional stamp link to a menu section', () => {
    expect(
      validateCard({
        ...defaultHomeContent.cards[0],
        stamp: 'Catering\nmenu',
        stampHref: '/menu?section=catering',
      }),
    ).toBeNull();
  });
  it('rejects a stamp link without stamp text', () => {
    expect(validateCard({ ...defaultHomeContent.cards[0], stamp: '', stampHref: '/menu?section=catering' })).not.toBeNull();
  });
  it('merges stored stampHref onto a card', () => {
    const c = mergeHomeContent([
      { key: 'card-1', data: { stamp: 'Catering|menu', stampHref: '/menu?section=catering' } },
    ]).cards[0];
    expect(c.stampHref).toBe('/menu?section=catering');
  });
  it('allows hiding the hero stamp', () => {
    const h = mergeHomeContent([
      {
        key: 'hero',
        data: {
          showStamp: false,
          imageUrl: '/media/gallery-media/home-hero/1794657982060-hq.webp',
        },
      },
    ]).hero;
    expect(h.showStamp).toBe(false);
    expect(validateHero({ ...h, stamp: '' })).toBeNull();
  });
  it('takes hero photo from D1 only (including JSON-string rows)', () => {
    expect(defaultHomeContent.hero.imageUrl).toBe('');
    expect(mergeHomeContent([]).hero.imageUrl).toBe('');
    expect(
      mergeHomeContent([
        {
          key: 'hero',
          // SQL migrations may persist `data` as text; merge must parse it.
          data: '{"imageUrl":"/media/gallery-media/home-hero/1794657982060-hq.webp"}',
        },
      ]).hero.imageUrl,
    ).toBe('/media/gallery-media/home-hero/1794657982060-hq.webp');
  });
  it('stores editable ribbon text', () => {
    expect(mergeHomeContent([{ key: 'ribbon', data: { text: 'Ciao' } }]).ribbon).toBe('Ciao');
  });
  it('merges story media kind, copy and tones', () => {
    const story = mergeHomeContent([
      {
        key: 'story',
        data: {
          mediaKind: 'image',
          videoUrl: defaultHomeContent.story.videoUrl,
          posterUrl: defaultHomeContent.story.posterUrl,
          imageUrl: '/media/story.jpg',
          imageAlt: 'Our dining room',
          caption: 'About us',
          title: 'Ciao\nBottega.',
          titleStyle: 'serif',
          titleTone: 'cream',
          subtitle: 'Come sit with us.',
          subtitleTone: 'mustard',
          body: 'First paragraph.\n\nSecond.',
          linkLabel: 'Join',
          linkHref: '#club',
          linkTone: 'cream',
        },
      },
    ]).story;
    expect(story.mediaKind).toBe('image');
    expect(story.imageUrl).toBe('/media/story.jpg');
    expect(story.caption).toBe('About us');
    expect(story.titleStyle).toBe('serif');
    expect(story.titleTone).toBe('cream');
    expect(story.linkLabel).toBe('Join');
  });
  it('fills missing story copy from defaults', () => {
    const story = mergeHomeContent([
      {
        key: 'story',
        data: {
          mediaKind: 'video',
          videoUrl: defaultHomeContent.story.videoUrl,
          posterUrl: defaultHomeContent.story.posterUrl,
          imageUrl: defaultHomeContent.story.imageUrl,
          imageAlt: defaultHomeContent.story.imageAlt,
          caption: '',
        },
      },
    ]).story;
    expect(story.title).toBe(defaultHomeContent.story.title);
    expect(story.body).toContain('Judgment-free');
  });
  it('defaults coffee and market cards to image; food card demos video', () => {
    expect(defaultHomeContent.cards[0].mediaKind).toBe('image');
    expect(mergeHomeContent([]).cards[1].mediaKind).toBe('video');
    expect(mergeHomeContent([]).cards[1].videoUrl).toBeTruthy();
    expect(defaultHomeContent.cards[2].mediaKind).toBe('image');
  });
  it('merges offering card video fields', () => {
    const card = mergeHomeContent([
      {
        key: 'card-2',
        data: {
          ...defaultHomeContent.cards[1],
          mediaKind: 'video',
          videoUrl: '/media/card-video.mp4',
          posterUrl: '/media/card-poster.jpg',
        },
      },
    ]).cards[1];
    expect(card.mediaKind).toBe('video');
    expect(card.videoUrl).toBe('/media/card-video.mp4');
    expect(card.posterUrl).toBe('/media/card-poster.jpg');
  });
  it('rejects a video card without a video URL', () => {
    expect(
      validateCard({
        ...defaultHomeContent.cards[0],
        mediaKind: 'video',
        videoUrl: '',
      }),
    ).toMatch(/video/i);
  });
  it('merges caption position and keeps demo defaults when missing', () => {
    const empty = mergeHomeContent([]);
    expect(empty.cards[0].captionPosition).toBe('bottom-center');
    expect(empty.cards[1].captionPosition).toBe('middle-center');
    expect(empty.cards[2].captionPosition).toBe('top-center');
    expect(
      mergeHomeContent([
        { key: 'card-1', data: { ...defaultHomeContent.cards[0], captionPosition: 'top-right' } },
      ]).cards[0].captionPosition,
    ).toBe('top-right');
  });
});
