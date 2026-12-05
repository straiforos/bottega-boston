import type { Json } from '@/lib/json';
import { links } from '@/content/links';
import { restaurantContent } from '@/content/en/restaurant';
import coffee from '@/assets/coffee.asset.json';
import pastaFood from '@/assets/the-food.asset.json';
import mercatino from '@/assets/mercatino.jpg.asset.json';
import clubVideo from '@/assets/club-video.asset.json';
import videoPoster from '@/assets/video-poster.asset.json';

export const CARD_VARIANTS = ['cream', 'mustard', 'cobalt', 'forest', 'white'] as const;
export const CARD_SHAPES = ['rect', 'arch'] as const;
/** Caption pill placements on the full-bleed offering card. */
export const CAPTION_POSITIONS = [
  'top-left',
  'top-center',
  'top-right',
  'middle-left',
  'middle-center',
  'middle-right',
  'bottom-left',
  'bottom-center',
  'bottom-right',
] as const;
export type CardVariant = (typeof CARD_VARIANTS)[number];
export type CardShape = (typeof CARD_SHAPES)[number];
export type CaptionPosition = (typeof CAPTION_POSITIONS)[number];
export type StoryMediaKind = 'video' | 'image';
/** Ink tones that stay legible on the forest About surface. */
export const STORY_TONES = ['mustard', 'cream'] as const;
export type StoryTone = (typeof STORY_TONES)[number];
export const STORY_TITLE_STYLES = ['display', 'serif'] as const;
export type StoryTitleStyle = (typeof STORY_TITLE_STYLES)[number];

export interface HeroContent {
  headline: string;
  showStamp: boolean;
  stamp: string;
  imageUrl: string;
  imageAlt: string;
}

export interface StoryContent {
  mediaKind: StoryMediaKind;
  videoUrl: string;
  posterUrl: string;
  imageUrl: string;
  imageAlt: string;
  /** Pill on the arch; empty hides it. */
  caption: string;
  title: string;
  titleStyle: StoryTitleStyle;
  titleTone: StoryTone;
  subtitle: string;
  subtitleTone: StoryTone;
  /** Body copy; paragraphs separated by blank lines. */
  body: string;
  linkLabel: string;
  linkHref: string;
  linkTone: StoryTone;
}

export interface OfferingCard {
  shape: CardShape;
  variant: CardVariant;
  titleStyle: 'display' | 'serif';
  title: string;
  badge: string;
  /** Optional in-site or absolute href for the badge pill (e.g. `/menu?section=catering`). */
  badgeHref: string;
  /** Where the caption pill sits on the media (defaults to bottom-left). */
  captionPosition: CaptionPosition;
  subtitle: string;
  /** Photo or video on the card face; video needs videoUrl (+ optional poster). */
  mediaKind: StoryMediaKind;
  videoUrl: string;
  posterUrl: string;
  imageUrl: string;
  imageAlt: string;
  linkLabel: string;
  linkHref: string;
  stamp: string;
  /** Optional href for the corner stamp (e.g. `/menu?section=catering`). */
  stampHref: string;
}

export interface HomeContent {
  hero: HeroContent;
  ribbon: string;
  story: StoryContent;
  cards: [OfferingCard, OfferingCard, OfferingCard];
}

export const defaultHomeContent: HomeContent = {
  hero: {
    headline: '#PASTAISLIFE',
    showStamp: true,
    stamp: 'Buona\nSemplice\nItalian.',
    // Photo URL is D1-only (`home_content` via SSR). Empty until the row is present.
    imageUrl: '',
    imageAlt: 'A woman in sunglasses eating Bottega pasta at a marble table under the #PASTA IS LIFE neon',
  },
  ribbon: restaurantContent.home.familyIsLife,
  story: {
    mediaKind: 'video',
    videoUrl: clubVideo.url,
    posterUrl: videoPoster.url,
    imageUrl: videoPoster.url,
    imageAlt: 'Bottega Pasta Club — meet, eat, and celebrate life',
    caption: '',
    title: 'Bottega\nPasta Club.',
    titleStyle: 'display',
    titleTone: 'mustard',
    subtitle: 'The place to meet, eat,\nand celebrate life.',
    subtitleTone: 'cream',
    body: 'Judgment-free and full of carbs. A haven where joy is served on a plate alongside a slice of bread.\n\nWith a cannolo in hand and an espresso in the other, we cin cin for a place that feels like home.',
    linkLabel: 'Come join the club',
    linkHref: '#club',
    linkTone: 'mustard',
  },
  cards: [
    {
      shape: 'rect',
      variant: 'cream',
      titleStyle: 'display',
      title: 'Coffee + house drinks',
      badge: '',
      badgeHref: '',
      captionPosition: 'bottom-center',
      subtitle: '& dolci',
      mediaKind: 'image',
      videoUrl: '',
      posterUrl: '',
      imageUrl: coffee.url,
      imageAlt: 'A Bottega guest holding a cappuccino and iced coffee',
      linkLabel: 'Catering menu',
      linkHref: '/menu?section=catering',
      stamp: 'Catering\nmenu',
      stampHref: '/menu?section=catering',
    },
    {
      shape: 'arch',
      variant: 'mustard',
      titleStyle: 'display',
      title: 'The food',
      badge: '',
      badgeHref: '',
      captionPosition: 'middle-center',
      subtitle: 'Breakfast, lunch, dinner\n& everything in between.',
      mediaKind: 'video',
      videoUrl: clubVideo.url,
      posterUrl: pastaFood.url,
      imageUrl: pastaFood.url,
      imageAlt: 'A woman holding a plate of Bottega pesto pasta',
      linkLabel: 'Food menu',
      linkHref: '/menu',
      stamp: '',
      stampHref: '',
    },
    {
      shape: 'rect',
      variant: 'cobalt',
      titleStyle: 'serif',
      title: 'Il Mercatino',
      badge: 'The little market',
      badgeHref: '',
      captionPosition: 'top-center',
      subtitle: 'A little Bottega.\nTo take home.',
      mediaKind: 'image',
      videoUrl: '',
      posterUrl: '',
      imageUrl: mercatino.url,
      imageAlt: 'Inside Il Mercatino at Bottega: shelves of pasta, pantry goods and totes',
      linkLabel: 'Explore the market',
      linkHref: `mailto:${links.email}?subject=Il%20Mercatino%20inquiry`,
      stamp: '',
      stampHref: '',
    },
  ],
};

/** Dark card surfaces get cream ink; light ones forest, so staff can never pick an illegible pairing. */
export function cardInk(variant: CardVariant) {
  const dark = variant === 'cobalt' || variant === 'forest';
  return { text: dark ? ('cream' as const) : ('forest' as const), link: dark ? ('mustard' as const) : ('forest' as const) };
}

export function isSafeHref(href: string) {
  return /^(\/(?!\/)|#|https:\/\/|mailto:|tel:)/.test(href.trim());
}

const MAILTO_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Null when the href is fine; otherwise a staff-facing reason (mailto must be an email, not a URL). */
export function hrefIssue(href: string, label = 'Links'): string | null {
  const value = href.trim();
  if (!isSafeHref(value)) return `${label} must start with /, #, https://, mailto: or tel:.`;
  if (!/^mailto:/i.test(value)) return null;
  const address = value.slice(value.indexOf(':') + 1).split(/[?#]/, 1)[0].trim();
  if (!address) return 'Add an email after mailto: (e.g. mailto:ciao@eatbottega.com).';
  if (/^(https?:\/\/|www\.)/i.test(address) || address.includes('://') || !MAILTO_EMAIL.test(address)) {
    return 'mailto: is only for email addresses, not web URLs. Use https:// for a website.';
  }
  return null;
}

export function validateCard(card: OfferingCard): string | null {
  if (!card.title.trim()) return 'Add a title.';
  if (card.title.length > 40) return 'Keep the title under 40 characters.';
  if (card.badge.length > 40) return 'Keep the label under 40 characters.';
  const badgeHref = (card.badgeHref ?? '').trim();
  if (badgeHref) {
    if (!card.badge.trim()) return 'Add a label before linking it.';
    const badgeProblem = hrefIssue(badgeHref, 'Label links');
    if (badgeProblem) return badgeProblem;
  }
  const stampHref = (card.stampHref ?? '').trim();
  if (stampHref) {
    if (!card.stamp.trim()) return 'Add stamp text before linking it.';
    const stampProblem = hrefIssue(stampHref, 'Stamp links');
    if (stampProblem) return stampProblem;
  }
  if (card.mediaKind !== 'video' && card.mediaKind !== 'image') return 'Pick video or image.';
  if (card.mediaKind === 'video') {
    if (!card.videoUrl.trim()) return 'Add a video.';
  } else if (!card.imageUrl.trim()) {
    return 'Add a photo.';
  }
  if (!card.imageAlt.trim()) return 'Describe the photo for people using screen readers.';
  if (!card.linkLabel.trim()) return 'Add a link label.';
  const linkProblem = hrefIssue(card.linkHref);
  if (linkProblem) return linkProblem;
  if (!CARD_VARIANTS.includes(card.variant) || !CARD_SHAPES.includes(card.shape)) return 'Pick a style.';
  if (!CAPTION_POSITIONS.includes(card.captionPosition)) return 'Pick a caption position.';
  return null;
}

export function validateHero(hero: HeroContent): string | null {
  if (!hero.headline.trim()) return 'Add a headline.';
  if (hero.headline.length > 24) return 'Keep the headline under 24 characters.';
  if (!hero.imageUrl.trim()) return 'Add a photo.';
  if (!hero.imageAlt.trim()) return 'Describe the photo for people using screen readers.';
  if (hero.showStamp && !hero.stamp.trim()) return 'Add stamp text or hide the stamp.';
  return null;
}

export function validateRibbon(text: string): string | null {
  if (!text.trim()) return 'Add ribbon text.';
  if (text.length > 60) return 'Keep the ribbon under 60 characters.';
  return null;
}

export function validateStory(story: StoryContent): string | null {
  if (story.mediaKind !== 'video' && story.mediaKind !== 'image') return 'Pick video or image.';
  if (story.caption.length > 40) return 'Keep the media label under 40 characters.';
  if (!story.title.trim()) return 'Add a title.';
  if (story.title.length > 60) return 'Keep the title under 60 characters.';
  if (!STORY_TITLE_STYLES.includes(story.titleStyle)) return 'Pick a title style.';
  if (!STORY_TONES.includes(story.titleTone) || !STORY_TONES.includes(story.subtitleTone) || !STORY_TONES.includes(story.linkTone)) {
    return 'Pick mustard or cream.';
  }
  if (story.subtitle.length > 120) return 'Keep the subtitle under 120 characters.';
  if (!story.body.trim()) return 'Add body text.';
  if (story.body.length > 600) return 'Keep the body under 600 characters.';
  if (story.linkLabel.trim()) {
    const linkProblem = hrefIssue(story.linkHref);
    if (linkProblem) return linkProblem;
  }
  if (story.mediaKind === 'video') {
    if (!story.videoUrl.trim()) return 'Add a video.';
  } else {
    if (!story.imageUrl.trim()) return 'Add a photo.';
    if (!story.imageAlt.trim()) return 'Describe the photo for people using screen readers.';
  }
  return null;
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** D1/SQL migrations may leave `data` as a JSON string; normalize before merge. */
function rowData(data: unknown): unknown {
  if (typeof data !== 'string') return data;
  try {
    return JSON.parse(data) as unknown;
  } catch {
    return null;
  }
}

/** Pure: overlay stored rows on the defaults, ignoring unknown or malformed values. */
export function mergeHomeContent(rows: { key: string; data: Json }[]): HomeContent {
  const byKey = new Map(rows.map((r) => [r.key, rowData(r.data)]));
  const pick = <T extends object>(base: T, raw: unknown): T => {
    if (!isObject(raw)) return base;
    const out = { ...base } as Record<string, unknown>;
    for (const [k, v] of Object.entries(base)) {
      if (typeof raw[k] !== typeof v) continue;
      // Ignore blank strings so a partial D1 row cannot wipe a real photo URL.
      if (typeof v === 'string' && typeof raw[k] === 'string' && !raw[k].trim()) continue;
      out[k] = raw[k];
    }
    return out as T;
  };
  const ribbon = byKey.get('ribbon');
  const storyMerged = pick(defaultHomeContent.story, byKey.get('story'));
  // Legacy rows may still store forest ink — coerce to cream on the forest surface.
  const coerceTone = (tone: StoryTone | string): StoryTone =>
    STORY_TONES.includes(tone as StoryTone) ? (tone as StoryTone) : 'cream';
  const storyNormalized =
    storyMerged.mediaKind === 'video' || storyMerged.mediaKind === 'image'
      ? {
          ...storyMerged,
          titleTone: coerceTone(storyMerged.titleTone),
          subtitleTone: coerceTone(storyMerged.subtitleTone),
          linkTone: coerceTone(storyMerged.linkTone),
        }
      : defaultHomeContent.story;
  const story = storyNormalized;
  const cards = defaultHomeContent.cards.map((card, i) => {
    const merged = pick(card, byKey.get(`card-${i + 1}`));
    const withCaption = {
      ...merged,
      captionPosition: CAPTION_POSITIONS.includes(merged.captionPosition)
        ? merged.captionPosition
        : ('bottom-left' as CaptionPosition),
    };
    return validateCard(withCaption) ? card : withCaption;
  }) as HomeContent['cards'];
  return {
    hero: pick(defaultHomeContent.hero, byKey.get('hero')),
    ribbon: isObject(ribbon) && typeof ribbon.text === 'string' && ribbon.text.trim() ? ribbon.text : defaultHomeContent.ribbon,
    story: validateStory(story) ? defaultHomeContent.story : story,
    cards,
  };
}

export const lines = (text: string) => text.split('\n').map((l) => l.trim()).filter(Boolean);
