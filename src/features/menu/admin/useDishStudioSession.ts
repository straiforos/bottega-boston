import { useEffect, useMemo, useRef, useState } from 'react';
import { useSnackbar } from '@/design-system/bottega-f5161c/bottega';
import { staffContent } from '@/content/en/staff';
import { adminDraftKey } from '@/lib/events/form-draft';
import { useMediaDraft } from '@/lib/events/media-draft';
import { studioFailureKind } from '@/lib/gemini/studio-error';
import { buildStudioPrompt, composeStudioPrompt } from '@/lib/menu/studio-prompt';
import { publishStudioPhoto, resolveStudioSourceKey, runDishPolish } from '@/lib/menu/studio-api';
import { studioSourceUrl } from '@/lib/menu/studio-keys';
import type { MenuItem } from '@/lib/menu/types';

const t = staffContent.studio;

/** Draft photo, prompt, Gemini polish, and publish for one studio visit. */
export function useDishStudioSession({
  item,
  sectionName,
  onSaved,
}: {
  item: MenuItem;
  sectionName: string;
  onSaved: () => Promise<void>;
}) {
  const { show, dismiss } = useSnackbar();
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
  const progressToast = useRef<string | null>(null);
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

  useEffect(() => {
    return () => {
      if (progressToast.current) dismiss(progressToast.current);
    };
  }, [dismiss]);

  const holdToast = (message: string) => {
    if (progressToast.current) dismiss(progressToast.current);
    progressToast.current = show({ message, variant: 'info', duration: null });
  };

  const releaseToast = () => {
    if (!progressToast.current) return;
    dismiss(progressToast.current);
    progressToast.current = null;
  };

  const generate = async () => {
    setBusy(sourceKey ? 'generate' : 'prepare');
    setError(null);
    holdToast(sourceKey ? t.generating : t.preparing);
    try {
      const key = sourceKey ?? (await resolveStudioSourceKey(item.id, item, draftFile));
      setSourceKey(key);
      setBusy('generate');
      holdToast(t.generating);
      const polished = await runDishPolish(item.id, key, composeStudioPrompt(prompt, steering));
      setResultUrl(polished.url);
      setResultKey(polished.key);
      releaseToast();
      show({ message: t.ready, variant: 'success' });
    } catch (caught) {
      const kind = studioFailureKind(caught);
      const message = kind === 'quota' ? t.quota : kind === 'safety' ? t.safety : t.failed;
      setError(message);
      releaseToast();
      show({ message, variant: 'danger' });
    } finally {
      setBusy(null);
    }
  };

  const save = async () => {
    if (!resultKey) return;
    setBusy('save');
    setError(null);
    holdToast(t.saving);
    try {
      await publishStudioPhoto(item, `/media/${resultKey}`);
      await clearMedia();
      releaseToast();
      await onSaved();
    } catch {
      setError(staffContent.failed);
      releaseToast();
      show({ message: staffContent.failed, variant: 'danger' });
      setBusy(null);
    }
  };

  const waiting = busy !== null || !mediaReady;
  const status =
    busy === 'prepare' ? t.preparing : busy === 'generate' ? t.generating : busy === 'save' ? t.saving : null;

  return {
    prompt,
    setPrompt,
    steering,
    setSteering,
    sourcePreview,
    resultUrl,
    resultKey,
    busy,
    error,
    waiting,
    status,
    generate,
    save,
  };
}
