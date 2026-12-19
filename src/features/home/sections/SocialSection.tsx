import { useQuery } from '@tanstack/react-query';
import { Button } from '@/design-system/bottega-f5161c';
import { ArrowIcon } from '@/components/ArrowIcon';
import { restaurantContent } from '@/content/en/restaurant';
import { galleryQueryOptions } from '@/lib/gallery/gallery-api';
import { fallbackGallery } from '@/lib/gallery/gallery-assets';
import { GalleryTile } from '../components/GalleryTile';
import { useScrollArrows } from '../hooks/useScrollArrows';

export function SocialSection() {
  const { data: items = fallbackGallery } = useQuery(galleryQueryOptions);
  const arrows = useScrollArrows<HTMLDivElement>([items.length]);
  const labels = restaurantContent.media;

  return (
    <section className="social-section">
      <div className="gallery-strip">
        <div className="gallery" ref={arrows.ref}>
          {items.map((item) => (
            <GalleryTile key={item.id} item={item} />
          ))}
        </div>
        {arrows.canPrev && (
          <span className="gallery-arrow" data-side="prev">
            <Button variant="cream" size="md" aria-label={labels.galleryPrev} onClick={() => arrows.page(-1)}>
              <ArrowIcon direction="left" size="md" />
            </Button>
          </span>
        )}
        {arrows.canNext && (
          <span className="gallery-arrow" data-side="next">
            <Button variant="cream" size="md" aria-label={labels.galleryNext} onClick={() => arrows.page(1)}>
              <ArrowIcon direction="right" size="md" />
            </Button>
          </span>
        )}
      </div>
    </section>
  );
}
