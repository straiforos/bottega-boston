import { createFileRoute } from '@tanstack/react-router';
import { restaurantContent } from '@/content/en/restaurant';
import { HomePage } from '@/features/home/HomePage';
import { homeContentQueryOptions, type HomeContent } from '@/lib/home/home-content';
import { pageHead } from '@/lib/seo/page-head';

export type HomeLoaderData = {
  home: HomeContent;
};

export const Route = createFileRoute('/_site/')({
  // Live Worker SSR only (`/` is excluded from prerender) — D1 is required, no defaults.
  loader: async ({ context: { queryClient } }): Promise<HomeLoaderData> => {
    const home = await queryClient.ensureQueryData(homeContentQueryOptions);
    return { home };
  },
  head: ({ loaderData }) => {
    const heroImageUrl = loaderData?.home.hero.imageUrl?.trim();
    const head = pageHead({
      ...restaurantContent.metadata.home,
      path: '/',
      ...(heroImageUrl ? { image: heroImageUrl } : {}),
    });
    return {
      ...head,
      links: [
        ...head.links,
        ...(heroImageUrl
          ? [{ rel: 'preload' as const, as: 'image' as const, href: heroImageUrl }]
          : []),
      ],
    };
  },
  component: HomePage,
});
