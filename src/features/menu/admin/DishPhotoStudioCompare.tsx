import { BusyMark } from '@/components/BusyMark';
import { staffContent } from '@/content/en/staff';

const t = staffContent.studio;

/** Before/after pair for the studio, with a busy overlay while Gemini works. */
export function DishPhotoStudioCompare({
  sourcePreview,
  resultUrl,
  busy,
}: {
  sourcePreview: string | null;
  resultUrl: string | null;
  busy: boolean;
}) {
  const showAfter = Boolean(resultUrl) || busy;
  return (
    <div className="dish-studio-compare">
      <figure>
        {sourcePreview ? <img src={sourcePreview} alt="" /> : <p>{t.missingPhoto}</p>}
        <figcaption>{resultUrl ? t.before : t.source}</figcaption>
      </figure>
      {showAfter && (
        <figure className={busy ? 'is-busy' : 'is-ready'}>
          <div className="dish-studio-frame">
            {resultUrl ? <img src={resultUrl} alt="" /> : <div className="dish-studio-placeholder" />}
            {busy && (
              <div className="dish-studio-busy">
                <BusyMark label={t.generating} decorative />
              </div>
            )}
          </div>
          <figcaption>{t.after}</figcaption>
        </figure>
      )}
    </div>
  );
}
