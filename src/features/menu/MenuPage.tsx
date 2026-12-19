import { Button, Display, Marquee, PillLabel, Serif, Stamp } from '@/design-system/bottega-f5161c';
import { BottegaHeader } from '@/components/BottegaHeader';
import { Fragment, useLayoutEffect } from 'react';
import { getRouteApi } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { restaurantContent } from '@/content/en/restaurant';
import { lines } from '@/lib/home/home-shared';
import { menuSections as fallbackMenu } from '@/lib/menu-data';
import { menuQueryOptions } from '@/lib/menu/menu-api';
import { geminiStudioQueryOptions } from '@/lib/menu/studio-api';
import { useStaffSession } from '@/hooks/useStaffSession';
import { AddDish } from './admin/AddDish';
import { EditableDish } from './admin/EditableDish';
import { MenuDishCard } from './components/MenuDishCard';
import { MenuFilter } from './components/MenuFilter';
import { useMenuFilterRail } from './hooks/useMenuFilterRail';
import { useMenuFilters } from './hooks/useMenuFilters';

const menuRoute = getRouteApi('/_site/menu');

function StampLines({ text }: { text: string }) {
  return lines(text).map((line, i) => (
    <Fragment key={i}>
      {i > 0 && <br />}
      {line}
    </Fragment>
  ));
}

/** Land on a deep-linked section below the sticky header before the browser paints. */
function scrollToSectionTarget(targetId: string) {
  const el = document.getElementById(targetId);
  if (!el) return;
  const header = document.querySelector<HTMLElement>('.shared-header-stack');
  const top = el.getBoundingClientRect().top + window.scrollY - (header?.offsetHeight ?? 0);
  window.scrollTo({ top: Math.max(0, top), behavior: 'auto' });
}

/**
 * Mobile only: if the guest scrolled deep into dishes, bring results back under
 * the sticky filter strip. Desktop side-rail needs no scroll on filter clicks.
 */
function scrollToResultsIfNeeded() {
  if (window.matchMedia('(min-width: 901px)').matches) return;
  const content = document.querySelector<HTMLElement>('.menu-content');
  if (!content) return;
  const header = document.querySelector<HTMLElement>('.shared-header-stack');
  const headerH = header?.offsetHeight ?? 0;
  const rail = document.querySelector<HTMLElement>('.menu-filter-rail');
  const filterH = rail?.offsetHeight ?? 0;
  if (content.getBoundingClientRect().top >= headerH + filterH - 1) return;
  const top = content.getBoundingClientRect().top + window.scrollY - headerH - filterH;
  window.scrollTo({ top: Math.max(0, top), behavior: 'auto' });
}

export function MenuPage() {
  const { data: menuSections = fallbackMenu } = useQuery(menuQueryOptions);
  const { scrollTarget } = menuRoute.useLoaderData();
  const { isAdmin } = useStaffSession();
  const { data: gemini } = useQuery({ ...geminiStudioQueryOptions, enabled: isAdmin });
  const baseFilters = useMenuFilters();
  const filters = {
    ...baseFilters,
    setSelection: (value: string) => {
      baseFilters.setSelection(value);
      requestAnimationFrame(() => scrollToResultsIfNeeded());
    },
    setDietary: (value: Parameters<typeof baseFilters.setDietary>[0]) => {
      baseFilters.setDietary(value);
      requestAnimationFrame(() => scrollToResultsIfNeeded());
    },
  };

  // Deep-link land before paint; rail hook only syncs --menu-sticky-top.
  useLayoutEffect(() => {
    if (!scrollTarget) return;
    scrollToSectionTarget(scrollTarget);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const rail = useMenuFilterRail();
  return (
    <>
      <BottegaHeader />
      <main className="real-menu">
        <header className="menu-page-heading section-inner">
          <div className="menu-page-title">
            <Display as="h1" size="hero" tone="forest" className="menu-page-headline">
              {restaurantContent.menuPage.title}
            </Display>
            <div className="menu-page-stamp" aria-hidden="true">
              <Stamp size="sm" variant="light">
                <StampLines text={restaurantContent.menuPage.stamp} />
              </Stamp>
            </div>
          </div>
          <Serif as="p" size="md" tone="forest">
            {restaurantContent.menuPage.lead}
          </Serif>
          <div className="menu-legend">
            <PillLabel variant="chip-forest">GF · Gluten free</PillLabel>
            <PillLabel variant="chip-forest">V · Vegetarian</PillLabel>
            <PillLabel variant="chip-forest">VG · Vegan</PillLabel>
          </div>
        </header>
        <Marquee text="#pastaislife · #familyislife" variant="forest" />
        <div className="menu-browse section-inner">
          <div className="menu-filter-rail" ref={rail.railRef}>
            <div className="menu-filter-sticky bt-scrollbar" ref={rail.stickyRef}>
              <div ref={rail.filterRef}>
                <MenuFilter
                  menuSections={menuSections}
                  query={filters.query}
                  selection={filters.selection}
                  count={filters.count}
                  dietary={filters.dietary}
                  onDietaryChange={filters.setDietary}
                  onQueryChange={filters.setQuery}
                  onSelectionChange={filters.setSelection}
                />
              </div>
            </div>
          </div>
          <div className="menu-content">
            {filters.sections.map((section) => (
              <section
                key={section.id}
                id={section.id}
                className="menu-category-section"
                aria-labelledby={`${section.id}-title`}
              >
                <div className="menu-category-heading">
                  <Display as="h2" size="sm" tone="forest" id={`${section.id}-title`}>
                    {section.name}
                  </Display>
                  {section.note && <p>{section.note}</p>}
                </div>
                <div className="menu-dish-grid">
                  {section.items.map((item, index) => {
                    const priority = section.id === filters.sections[0]?.id && index < 4;
                    return isAdmin ? (
                      <EditableDish
                        key={item.id}
                        item={item}
                        priority={priority}
                        studioEnabled={gemini?.configured === true}
                      />
                    ) : (
                      <MenuDishCard key={item.id} item={item} priority={priority} />
                    );
                  })}
                </div>
                {isAdmin && (
                  <AddDish
                    sectionId={section.id}
                    nextSortOrder={(menuSections.find((s) => s.id === section.id)?.items.length ?? 0) + 1}
                  />
                )}
              </section>
            ))}
            {filters.count === 0 && (
              <div className="menu-no-results">
                <Serif size="md" tone="forest">
                  No dishes found.
                </Serif>
                <Button variant="ghost" onClick={filters.reset}>
                  Clear filters
                </Button>
              </div>
            )}
          </div>
        </div>
      </main>
      <Marquee text="Made with amore" />
    </>
  );
}
