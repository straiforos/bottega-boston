import { useQuery } from '@tanstack/react-query';
import { galleryQueryOptions } from '@/lib/gallery/gallery-api';
import { fallbackGallery } from '@/lib/gallery/gallery-assets';
import { GalleryTile } from '../components/GalleryTile';

export function SocialSection() {
  const { data: items = fallbackGallery } = useQuery(galleryQueryOptions);

  return (
    <section className="social-section">
      <div className="gallery section-inner">
        {items.map((item) => (
          <GalleryTile key={item.id} item={item} />
        ))}
      </div>
    </section>
  );
}
