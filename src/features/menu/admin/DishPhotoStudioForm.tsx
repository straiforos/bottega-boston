import { useEffect, useId, useMemo, useState } from 'react';
import { Button, Serif, TextField } from '@/design-system/bottega-f5161c';
import { useSnackbar } from '@/design-system/bottega-f5161c/bottega';
import { staffContent } from '@/content/en/staff';
import { adminDraftKey } from '@/lib/events/form-draft';
import { useMediaDraft } from '@/lib/events/media-draft';
import { buildStudioPrompt, composeStudioPrompt, isCateringSection } from '@/lib/menu/studio-prompt';
import { studioFailureKind } from '@/lib/gemini/studio-error';
import { publishStudioPhoto, resolveStudioSourceKey, runDishPolish } from '@/lib/menu/studio-api';
import { studioSourceUrl } from '@/lib/menu/studio-keys';
import type { MenuItem } from '@/lib/menu/types';

const t = staffContent.studio;

/** Prompt, generate, before/after, and publish for one dish photo. */
export function DishPhotoStudioForm({
  item,
  sectionName,
  onClose,
  onSaved,
}: {
  item: MenuItem;
  sectionName: string;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const { show } = useSnackbar();
  const {
    file: draftFile,
    clearMedia,
    ready: mediaReady,
  } = useMediaDraft(adminDraftKey(`dish:${item.id}`), () =>
    show({ message: staffContent.mediaDraftFailed, variant: 'danger' }),
  );
  const defaultPrompt = useMemo(
    () => buildStudioPrompt({ dishName: item.name, description: item.description, sectionName }),
    [item.name, item.description, sectionName],
  );
  const [prompt, setPrompt] = useState(defaultPrompt);
  const [steering, setSteering] = useState('');
  const [sourcePreview, setSourcePreview] = useState<string | null>(null);
  const [sourceKey, setSourceKey] = useState<string | null>(null);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [resultKey, setResultKey] = useState<string | null>(null);
  const [busy, setBusy] = useState<'prepare' | 'generate' | 'save' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const promptId = useId();
  const liveUrl = studioSourceUrl(item.imageUrl, item.imageVariants);

  useEffect(() => {
    setPrompt(defaultPrompt);
  }, [defaultPrompt]);

  useEffect(() => {
    if (!draftFile) {
      setSourcePreview(liveUrl);
      return;
    }
    const url = URL.createObjectURL(draftFile);
    setSourcePreview(url);
    return () => URL.revokeObjectURL(url);
  }, [draftFile, liveUrl]);

  const generate = async () => {
    setBusy(sourceKey ? 'generate' : 'prepare');
    setError(null);
    try {
      const key = sourceKey ?? (await resolveStudioSourceKey(item.id, item, draftFile));
      setSourceKey(key);
      setBusy('generate');
      const polished = await runDishPolish(item.id, key, composeStudioPrompt(prompt, steering));
      setResultUrl(polished.url);
      setResultKey(polished.key);
    } catch (error) {
      const kind = studioFailureKind(error);
      const message = kind === 'quota' ? t.quota : kind === 'safety' ? t.safety : t.failed;
      setError(message);
      show({ message, variant: 'danger' });
    } finally {
      setBusy(null);
    }
  };

  const save = async () => {
    if (!resultKey) return;
    setBusy('save');
    setError(null);
    try {
      await publishStudioPhoto(item, `/media/${resultKey}`);
      await clearMedia();
      await onSaved();
    } catch {
      setError(staffContent.failed);
      show({ message: staffContent.failed, variant: 'danger' });
      setBusy(null);
    }
  };

  const waiting = busy !== null || !mediaReady;
  const status =
    busy === 'prepare' ? t.preparing : busy === 'generate' ? t.generating : busy === 'save' ? t.saving : null;

  return (
    <div className="dish-studio-form">
      <Serif as="p" size="md" tone="forest">
        {item.name}
        {' · '}
        {isCateringSection(sectionName) ? t.catering : t.dining}
      </Serif>
      <div className="dish-studio-compare">
        <figure>
          {sourcePreview ? <img src={sourcePreview} alt="" /> : <p>{t.missingPhoto}</p>}
          <figcaption>{resultUrl ? t.before : t.source}</figcaption>
        </figure>
        {resultUrl && (
          <figure>
            <img src={resultUrl} alt="" />
            <figcaption>{t.after}</figcaption>
          </figure>
        )}
      </div>
      <div className="bt-field">
        <label className="bt-field__label" htmlFor={promptId}>
          {t.prompt}
        </label>
        <textarea
          id={promptId}
          className="bt-input"
          rows={8}
          value={prompt}
          disabled={waiting}
          onChange={(event) => setPrompt(event.target.value)}
        />
        <p className="bt-field__hint">{t.promptHint}</p>
      </div>
      <TextField
        label={t.steering}
        hint={t.steeringHint}
        value={steering}
        disabled={waiting}
        onChange={(event) => setSteering(event.target.value)}
      />
      {status && <p aria-live="polite">{status}</p>}
      {error && (
        <p className="bt-field__hint bt-field__hint--error" role="alert">
          {error}
        </p>
      )}
      <div className="dish-studio-actions">
        <Button size="sm" disabled={waiting || !sourcePreview || !prompt.trim()} onClick={() => void generate()}>
          {resultUrl ? t.retry : t.generate}
        </Button>
        <Button size="sm" variant="primary" disabled={waiting || !resultKey} onClick={() => void save()}>
          {t.save}
        </Button>
        <Button size="sm" variant="ghost" disabled={waiting} onClick={onClose}>
          {t.discard}
        </Button>
      </div>
    </div>
  );
}
