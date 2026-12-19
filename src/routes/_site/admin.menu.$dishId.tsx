import { createFileRoute } from '@tanstack/react-router';
import { DishPhotoStudio } from '@/features/menu/admin/DishPhotoStudio';
import { staffPageHead } from '@/lib/seo/page-head';

export const Route = createFileRoute('/_site/admin/menu/$dishId')({
  head: () =>
    staffPageHead({
      title: 'Photo studio | Bottega staff',
      description: 'Staff studio for polishing a Bottega menu photo.',
    }),
  component: DishPhotoStudioRoute,
});

function DishPhotoStudioRoute() {
  const { dishId } = Route.useParams();
  return <DishPhotoStudio dishId={dishId} />;
}
