import { createFileRoute } from '@tanstack/react-router';
import { GalleryAdminPage } from '@/features/gallery/GalleryAdminPage';
import { staffPageHead } from '@/lib/seo/page-head';

export const Route = createFileRoute('/_site/admin/gallery')({
  head: () =>
    staffPageHead({
      title: 'Gallery | Bottega staff',
      description: 'Sync Feedframer Instagram posts and choose which appear on the home gallery.',
    }),
  component: GalleryAdminPage,
});
