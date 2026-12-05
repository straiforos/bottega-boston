import { queryOptions } from '@tanstack/react-query';
import { fetchHomeContent, saveHomeContent as saveHomeContentFn } from './home.functions';

export {
  CARD_SHAPES,
  CARD_VARIANTS,
  CAPTION_POSITIONS,
  cardInk,
  defaultHomeContent,
  hrefIssue,
  isSafeHref,
  lines,
  mergeHomeContent,
  validateCard,
  validateHero,
  validateRibbon,
  validateStory,
  type CaptionPosition,
  type CardShape,
  type CardVariant,
  type HeroContent,
  type HomeContent,
  type OfferingCard,
  STORY_TONES,
  STORY_TITLE_STYLES,
  type StoryContent,
  type StoryMediaKind,
  type StoryTitleStyle,
  type StoryTone,
} from './home-shared';
export const homeContentQueryOptions = queryOptions({
  queryKey: ['home-content'],
  queryFn: () => fetchHomeContent(),
  // Index loader seeds the cache; skip remount/focus refetches (no default stand-in).
  staleTime: Infinity,
  refetchOnMount: false,
  refetchOnWindowFocus: false,
  refetchOnReconnect: false,
});

export async function saveHomeContent(key: string, data: object) {
  await saveHomeContentFn({ data: { key, data: data as Record<string, unknown> } });
}
