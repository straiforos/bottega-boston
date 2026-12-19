import { Button, Card, Serif } from '@/design-system/bottega-f5161c';
import { galleryContent } from '@/content/en/gallery';

const t = galleryContent.staff;

export type GalleryAdminPost = {
  id: string;
  url: string;
  alt: string;
  caption: string;
  permalink: string | null;
  postedAt: string | null;
  hidden: boolean;
};

function formatWhen(iso: string | null | undefined) {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString();
}

export function GalleryAdminPostCard({
  item,
  pinned,
  altDraft,
  busy,
  onAltChange,
  onPin,
  onHide,
  onSaveAlt,
}: {
  item: GalleryAdminPost;
  pinned: boolean;
  altDraft: string;
  busy: boolean;
  onAltChange: (value: string) => void;
  onPin: () => void;
  onHide: () => void;
  onSaveAlt: () => void;
}) {
  const when = formatWhen(item.postedAt);

  return (
    <article className="gallery-admin-item" data-hidden={item.hidden ? 'true' : undefined}>
      <div className="gallery-admin-photo">
        {item.url ? <img src={item.url} alt={item.alt || item.caption || ''} /> : null}
      </div>
      <Card variant="cream" shape="rect" className="gallery-admin-card">
        {when && (
          <Serif as="p" size="sm" tone="forest">
            {when}
          </Serif>
        )}
        <p className="gallery-admin-caption">{item.caption || '—'}</p>
        {item.permalink && (
          <a href={item.permalink} target="_blank" rel="noopener noreferrer">
            {t.openPost}
          </a>
        )}
        <label>
          {t.alt}
          <input
            type="text"
            value={altDraft}
            onChange={(e) => onAltChange(e.target.value)}
            maxLength={200}
            aria-describedby={`alt-hint-${item.id}`}
          />
        </label>
        <p id={`alt-hint-${item.id}`} className="request-muted">
          {t.altHint}
        </p>
        <div className="admin-row-actions">
          <Button size="sm" variant="ghost" disabled={busy} onClick={onPin}>
            {pinned ? t.unpin : t.pin}
          </Button>
          <Button size="sm" variant="ghost" disabled={busy} onClick={onHide}>
            {item.hidden ? t.show : t.hide}
          </Button>
          <Button size="sm" variant="ghost" disabled={busy} onClick={onSaveAlt}>
            {t.saveAlt}
          </Button>
        </div>
      </Card>
    </article>
  );
}
