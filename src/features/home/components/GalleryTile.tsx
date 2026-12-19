import { PillLabel } from '@/design-system/bottega-f5161c';
import { GalleryVideo } from '@/components/media/GalleryVideo';
import type { GalleryItem } from '@/lib/gallery/types';

/** One gallery tile; photos use their sized versions via srcset. */
export function GalleryTile({ item }: { item: GalleryItem }) {
  if (item.type === 'video') {
    return (
      <figure className="gallery-item">
        <GalleryVideo src={item.url} versions={item.versions} poster={item.poster} label={item.alt} />
      </figure>
    );
  }
  const srcSet = item.versions.length ? item.versions.map((v) => `${v.url} ${v.width}w`).join(', ') : undefined;
  const image = (
    <img
      src={item.versions[0]?.url ?? item.url}
      srcSet={srcSet}
      sizes="(max-width: 900px) 100vw, 50vw"
      loading="lazy"
      decoding="async"
      alt={item.alt}
    />
  );
  return (
    <figure className="gallery-item">
      {item.permalink ? (
        <a href={item.permalink} target="_blank" rel="noopener noreferrer" aria-label={item.alt}>
          {image}
        </a>
      ) : (
        image
      )}
      {item.caption && (
        <figcaption>
          <PillLabel variant="mustard">{item.caption}</PillLabel>
        </figcaption>
      )}
    </figure>
  );
}
