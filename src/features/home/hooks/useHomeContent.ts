import { useSyncExternalStore } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { getRouteApi } from '@tanstack/react-router';
import { homeContentQueryOptions, type HomeContent } from '@/lib/home/home-content';

const homeRoute = getRouteApi('/_site/');
const HOME_KEY0 = homeContentQueryOptions.queryKey[0];

/**
 * Home `home_content` from the index loader (required D1 query — no defaults).
 *
 * Browser QueryClient starts empty — `getServerSnapshot` always returns loader
 * `home` so hydration matches SSR HTML. Staff saves patch the cache; we
 * subscribe so the page updates without a remount refetch flash.
 */
export function useHomeContent() {
  const { home } = homeRoute.useLoaderData();
  const queryClient = useQueryClient();

  if (queryClient.getQueryData(homeContentQueryOptions.queryKey) === undefined) {
    queryClient.setQueryData(homeContentQueryOptions.queryKey, home);
  }

  const data = useSyncExternalStore(
    (onStoreChange) =>
      queryClient.getQueryCache().subscribe((event) => {
        if (event?.query.queryKey[0] === HOME_KEY0) onStoreChange();
      }),
    () => queryClient.getQueryData<HomeContent>(homeContentQueryOptions.queryKey) ?? home,
    () => home,
  );

  return { data };
}
