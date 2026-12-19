import { useEffect, useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { Button, Display } from '@/design-system/bottega-f5161c';
import { useSnackbar } from '@/design-system/bottega-f5161c/bottega';
import { BottegaHeader } from '@/components/BottegaHeader';
import { staffContent } from '@/content/en/staff';
import { useStaffSession } from '@/hooks/useStaffSession';
import { menuQueryOptions } from '@/lib/menu/menu-api';
import { geminiStudioQueryOptions } from '@/lib/menu/studio-api';
import type { MenuItem, MenuSection } from '@/lib/menu/types';
import { DishPhotoStudioForm } from './DishPhotoStudioForm';

const t = staffContent.studio;

function findDish(sections: readonly MenuSection[], dishId: string): { item: MenuItem; section: MenuSection } | null {
  for (const section of sections) {
    const item = section.items.find((entry) => entry.id === dishId);
    if (item) return { item, section };
  }
  return null;
}

/** Full-page staff studio: polish a dish photo, review it, then publish. */
export function DishPhotoStudio({ dishId }: { dishId: string }) {
  const { isAdmin, ready } = useStaffSession();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { show } = useSnackbar();
  const { data: sections = [], isPending } = useQuery({ ...menuQueryOptions, enabled: isAdmin });
  const { data: gemini } = useQuery({ ...geminiStudioQueryOptions, enabled: isAdmin });
  const found = useMemo(() => findDish(sections, dishId), [sections, dishId]);
  const close = () => void navigate({ to: '/menu' });

  useEffect(() => {
    if (ready && !isAdmin) void navigate({ to: '/' });
  }, [ready, isAdmin, navigate]);

  return (
    <>
      <BottegaHeader />
      <main className="email-page dish-studio-page">
        <div className="email-page-inner dish-studio">
          <div>
            <Button variant="ghost" size="sm" onClick={close}>
              {t.back}
            </Button>
          </div>
          <Display as="h1" size="lg" tone="forest">
            {t.title}
          </Display>
          {!isAdmin || isPending || (isAdmin && !gemini) ? (
            <p>{ready && !isAdmin ? t.staffOnly : '…'}</p>
          ) : !found ? (
            <p>{t.notFound}</p>
          ) : !gemini?.configured ? (
            <p>{t.notConfigured}</p>
          ) : (
            <DishPhotoStudioForm
              item={found.item}
              sectionName={found.section.name}
              onClose={close}
              onSaved={async () => {
                await queryClient.invalidateQueries({ queryKey: menuQueryOptions.queryKey });
                show({ message: t.saved, variant: 'success' });
                close();
              }}
            />
          )}
        </div>
      </main>
    </>
  );
}
