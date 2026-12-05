import { useState, type FormEvent, type ReactNode } from 'react';
import { useSnackbar } from '@/design-system/bottega-f5161c/bottega';
import { adminDraftKey, clearStoredDraft, isDirty, readDraft, useAdminDraft } from '@/lib/events/form-draft';
import { useMediaDraft } from '@/lib/events/media-draft';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, Card, Checkbox, FileUpload, Radio, TextField } from '@/design-system/bottega-f5161c';
import { staffContent } from '@/content/en/staff';
import { uploadTileMedia } from '@/lib/gallery/gallery-api';
import {
  CAPTION_POSITIONS,
  CARD_SHAPES,
  CARD_VARIANTS,
  defaultHomeContent,
  homeContentQueryOptions,
  saveHomeContent,
  STORY_TITLE_STYLES,
  STORY_TONES,
  validateCard,
  validateHero,
  validateRibbon,
  validateStory,
  type CaptionPosition,
  type HeroContent,
  type HomeContent,
  type OfferingCard,
  type StoryContent,
  type StoryTone,
} from '@/lib/home/home-content';
import { menuSections as fallbackMenu } from '@/lib/menu-data';
import { menuQueryOptions } from '@/lib/menu/menu-api';
import { menuHrefForSelection, selectionFromMenuHref } from '@/lib/menu/filter-menu';
import { GalleryEditorDialog } from './GalleryEditorDialog';
import { GalleryActionIcon } from './GalleryActionIcon';

type UploadedHomeMedia = {
  media_url: string;
  poster_url: string | null;
  media_type: 'image' | 'video';
};

async function uploadHomeMedia(key: string, file: File, onProgress: (f: number) => void): Promise<UploadedHomeMedia> {
  const { processMedia } = await import('@/lib/media/process-media');
  const processed = await processMedia(file, onProgress);
  const uploaded = await uploadTileMedia(`home-${key}`, processed);
  return {
    media_url: uploaded.media_url,
    poster_url: uploaded.poster_url,
    media_type: uploaded.media_type,
  };
}

async function uploadStoryMedia(file: File, onProgress: (f: number) => void) {
  const { processMedia } = await import('@/lib/media/process-media');
  const processed = await processMedia(file, onProgress);
  return uploadTileMedia('home-story', processed);
}

interface ShellProps<T> {
  label: string;
  contentKey: string;
  initial: T;
  /** Photo-only upload (hero). */
  withImage?: boolean;
  /** Photo or video upload (offering cards). */
  withMedia?: boolean;
  validate: (draft: T) => string | null;
  toData: (draft: T, media: UploadedHomeMedia | null) => object;
  fields: (
    draft: T,
    set: (next: T) => void,
    disabled: boolean,
    media: { file: File | null; setFile: (f: File | null) => void; ready: boolean },
  ) => ReactNode;
}

/** Floating staff edit button that opens a dialog form; saving refreshes the live page. */
function EditShell<T>({ label, contentKey, initial, withImage, withMedia, validate, toData, fields }: ShellProps<T>) {
  const needsMedia = Boolean(withImage || withMedia);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const queryClient = useQueryClient();
  const { show } = useSnackbar();
  const key = adminDraftKey(`home:${contentKey}`);
  const { file, setFile, clearMedia, ready: mediaReady } = useMediaDraft(key, () => show({ message: staffContent.mediaDraftFailed, variant: 'danger' }), open && needsMedia);
  useAdminDraft(key, draft, initial, () => {}, open);

  const start = () => {
    const saved = readDraft<T>(key);
    setDraft(saved && isDirty(saved, initial) ? saved : initial);
    setError(null);
    setOpen(true);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      // Upload first so validate sees the final media URL (hero is DB-backed, no asset default).
      const uploaded = file ? await uploadHomeMedia(contentKey, file, (f) => setProgress(Math.round(f * 100))) : null;
      const saved = toData(draft, uploaded);
      const problem = validate(saved as T);
      if (problem) {
        setError(problem);
        show({ message: problem, variant: 'danger' });
        return;
      }
      await saveHomeContent(contentKey, saved);
      // Patch only — do not invalidate/refetch (avoids a frame of empty hero when
      // the QueryClient was empty or D1 read lags the write).
      queryClient.setQueryData<HomeContent>(homeContentQueryOptions.queryKey, (prev) => {
        const base = prev ?? defaultHomeContent;
        if (contentKey === 'ribbon') return { ...base, ribbon: String((saved as { text?: string }).text ?? base.ribbon) };
        if (contentKey === 'hero') return { ...base, hero: saved as HeroContent };
        if (contentKey === 'story') return { ...base, story: saved as StoryContent };
        const cardMatch = /^card-([1-3])$/.exec(contentKey);
        if (cardMatch) {
          const i = Number(cardMatch[1]) - 1;
          const cards = [...base.cards] as HomeContent['cards'];
          cards[i] = saved as HomeContent['cards'][number];
          return { ...base, cards };
        }
        return base;
      });
      clearStoredDraft(key);
      if (needsMedia) await clearMedia();
      show({ message: staffContent.changesSaved, variant: 'success' });
      setOpen(false);
    } catch {
      setError(staffContent.failed);
      show({ message: staffContent.failed, variant: 'danger' });
    } finally {
      setSaving(false);
      setProgress(null);
    }
  };

  const preparingLabel = withMedia && file?.type.startsWith('video/') ? 'Preparing video…' : 'Preparing photo…';

  return (
    <>
      <span className="home-edit-trigger">
        <Button variant="primary" size="sm" onClick={start} aria-label={`${staffContent.edit} ${label}`} title={label}>
          <GalleryActionIcon action="edit" />
        </Button>
      </span>
      <GalleryEditorDialog open={open} label={label} onCancel={() => setOpen(false)}>
        <Card variant="white" shape="rect">
          <form className="gallery-editor" onSubmit={submit}>
            {withImage && (
              <FileUpload
                label="Photo"
                accept="image/*"
                multiple={false}
                size="sm"
                browseLabel="Choose photo"
                files={file ? [file] : []}
                onFilesChange={(files) => setFile(files[0] ?? null)}
                onReject={() => setError('Choose an image file.')}
                disabled={saving || !mediaReady}
              >
                Leave empty to keep the current photo.
              </FileUpload>
            )}
            {fields(draft, setDraft, saving, { file, setFile, ready: mediaReady })}
            {error && (
              <p className="bt-field__hint bt-field__hint--error" role="alert">
                {error}
              </p>
            )}
            <div className="gallery-editor-actions" aria-live="polite">
              <Button type="submit" size="sm" disabled={saving || (needsMedia && !mediaReady)}>
                {saving ? (progress !== null && progress < 100 ? `${preparingLabel} ${progress}%` : staffContent.saving) : staffContent.save}
              </Button>
              <Button variant="ghost" size="sm" onClick={() => { clearStoredDraft(key); if (needsMedia) void clearMedia(); setOpen(false); }} disabled={saving}>
                {staffContent.cancel}
              </Button>
            </div>
          </form>
        </Card>
      </GalleryEditorDialog>
    </>
  );
}

const multiline = 'Use | where the text should break onto a new line.';
const bodyHint = 'Use | for a line break. Use || between paragraphs.';
const toBar = (text: string) => text.replace(/\n/g, ' | ');
const fromBar = (text: string) => text.replace(/\s*\|\s*/g, '\n');
const bodyToBar = (text: string) =>
  text
    .split(/\n\n+/)
    .map((p) => p.replace(/\n/g, ' | '))
    .join(' || ');
const bodyFromBar = (text: string) =>
  text
    .split(/\s*\|\|\s*/)
    .map((p) => p.replace(/\s*\|\s*/g, '\n').trim())
    .filter(Boolean)
    .join('\n\n');
const storyToneLabel: Record<StoryTone, string> = {
  mustard: 'Mustard',
  cream: 'Cream',
};

const captionPositionLabel: Record<CaptionPosition, string> = {
  'top-left': 'Top left',
  'top-center': 'Top center',
  'top-right': 'Top right',
  'middle-left': 'Middle left',
  'middle-center': 'Middle center',
  'middle-right': 'Middle right',
  'bottom-left': 'Bottom left',
  'bottom-center': 'Bottom center',
  'bottom-right': 'Bottom right',
};

export function HeroEditor({ hero }: { hero: HeroContent }) {
  return (
    <EditShell
      label="Edit welcome banner"
      contentKey="hero"
      initial={hero}
      withImage
      validate={validateHero}
      toData={(d, media) => ({ ...d, imageUrl: media?.media_url ?? d.imageUrl })}
      fields={(d, set, disabled) => (
        <>
          <TextField label="Headline" value={d.headline} disabled={disabled} onChange={(e) => set({ ...d, headline: e.target.value })} />
          <TextField label="Photo description" value={d.imageAlt} disabled={disabled} onChange={(e) => set({ ...d, imageAlt: e.target.value })} />
          <Checkbox checked={d.showStamp} disabled={disabled} onChange={(e) => set({ ...d, showStamp: e.target.checked })}>
            Show stamp
          </Checkbox>
          {d.showStamp && <StampField value={d.stamp} disabled={disabled} onChange={(stamp) => set({ ...d, stamp })} />}
        </>
      )}
    />
  );
}

function StampField({ value, onChange, disabled }: { value: string; onChange: (v: string) => void; disabled: boolean }) {
  return (
    <TextField label="Stamp text" hint={multiline} value={toBar(value)} disabled={disabled} onChange={(e) => onChange(fromBar(e.target.value))} />
  );
}

export function RibbonEditor({ text }: { text: string }) {
  return (
    <EditShell
      label="Edit ribbon"
      contentKey="ribbon"
      initial={{ text }}
      validate={(d) => validateRibbon(d.text)}
      toData={(d) => ({ text: d.text.trim() })}
      fields={(d, set, disabled) => (
        <TextField label="Ribbon text" value={d.text} disabled={disabled} onChange={(e) => set({ text: e.target.value })} />
      )}
    />
  );
}

/** Staff switch About between video and image; uploads use the gallery media pipeline. */
export function StoryEditor({ story }: { story: StoryContent }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(story);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const queryClient = useQueryClient();
  const { show } = useSnackbar();
  const key = adminDraftKey('home:story');
  const { file, setFile, clearMedia, ready: mediaReady } = useMediaDraft(key, () => show({ message: staffContent.mediaDraftFailed, variant: 'danger' }), open);
  useAdminDraft(key, draft, story, () => {}, open);

  const start = () => {
    const saved = readDraft<StoryContent>(key);
    // Fill any new story fields missing from older drafts / D1 rows.
    const base: StoryContent = { ...defaultHomeContent.story, ...story };
    setDraft(saved && isDirty(saved, base) ? { ...base, ...saved } : base);
    setError(null);
    setOpen(true);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const next: StoryContent = { ...defaultHomeContent.story, ...draft };
    if (file) {
      next.mediaKind = file.type.startsWith('video/') ? 'video' : 'image';
    }
    const problem = validateStory(next) ?? (next.mediaKind === 'image' && !next.imageUrl && !file ? 'Add a photo.' : null);
    if (problem) {
      setError(problem);
      show({ message: problem, variant: 'danger' });
      return;
    }
    setSaving(true);
    setError(null);
    try {
      if (file) {
        const uploaded = await uploadStoryMedia(file, (f) => setProgress(Math.round(f * 100)));
        if (uploaded.media_type === 'video') {
          next.mediaKind = 'video';
          next.videoUrl = uploaded.media_url;
          next.posterUrl = uploaded.poster_url ?? next.posterUrl;
        } else {
          next.mediaKind = 'image';
          next.imageUrl = uploaded.media_url;
        }
      }
      await saveHomeContent('story', next);
      queryClient.setQueryData<HomeContent>(homeContentQueryOptions.queryKey, (prev) => ({
        ...(prev ?? defaultHomeContent),
        story: next,
      }));
      clearStoredDraft(key);
      await clearMedia();
      show({ message: staffContent.changesSaved, variant: 'success' });
      setOpen(false);
    } catch {
      setError(staffContent.failed);
      show({ message: staffContent.failed, variant: 'danger' });
    } finally {
      setSaving(false);
      setProgress(null);
    }
  };

  return (
    <>
      <span className="home-edit-trigger">
        <Button variant="primary" size="sm" onClick={start} aria-label={`${staffContent.edit} Edit about us`} title="Edit about us">
          <GalleryActionIcon action="edit" />
        </Button>
      </span>
      <GalleryEditorDialog open={open} label="Edit about us" onCancel={() => setOpen(false)}>
        <Card variant="white" shape="rect">
          <form className="gallery-editor" onSubmit={submit}>
            <fieldset className="home-edit-choices" disabled={saving}>
              <legend className="bt-field__label">Media</legend>
              <Radio name="story-kind" checked={draft.mediaKind === 'video'} onChange={() => setDraft({ ...draft, mediaKind: 'video' })}>
                Video
              </Radio>
              <Radio name="story-kind" checked={draft.mediaKind === 'image'} onChange={() => setDraft({ ...draft, mediaKind: 'image' })}>
                Photo
              </Radio>
            </fieldset>
            <FileUpload
              label={draft.mediaKind === 'video' ? 'Video' : 'Photo'}
              accept="image/*,video/*"
              multiple={false}
              size="sm"
              browseLabel="Choose file"
              files={file ? [file] : []}
              onFilesChange={(files) => {
                const next = files[0] ?? null;
                setFile(next);
                if (next?.type.startsWith('video/')) setDraft((d) => ({ ...d, mediaKind: 'video' }));
                else if (next?.type.startsWith('image/')) setDraft((d) => ({ ...d, mediaKind: 'image' }));
              }}
              onReject={() => setError('Choose an image or video file.')}
              disabled={saving || !mediaReady}
            >
              Leave empty to keep the current media. Choosing a file switches to that type.
            </FileUpload>
            {draft.mediaKind === 'image' && (
              <TextField
                label="Photo description"
                value={draft.imageAlt}
                disabled={saving}
                onChange={(e) => setDraft({ ...draft, imageAlt: e.target.value })}
              />
            )}
            <TextField
              label="Media label (optional)"
              hint="Pill on the photo or video. Leave empty to hide."
              value={draft.caption ?? ''}
              disabled={saving}
              onChange={(e) => setDraft({ ...draft, caption: e.target.value })}
            />
            <TextField
              label="Title"
              hint={multiline}
              value={toBar(draft.title ?? '')}
              disabled={saving}
              onChange={(e) => setDraft({ ...draft, title: fromBar(e.target.value) })}
            />
            <fieldset className="home-edit-choices" disabled={saving}>
              <legend className="bt-field__label">Title style</legend>
              {STORY_TITLE_STYLES.map((style) => (
                <Radio
                  key={style}
                  name="story-title-style"
                  checked={draft.titleStyle === style}
                  onChange={() => setDraft({ ...draft, titleStyle: style })}
                >
                  {style === 'display' ? 'Bold poster' : 'Elegant serif'}
                </Radio>
              ))}
            </fieldset>
            <fieldset className="home-edit-choices" disabled={saving}>
              <legend className="bt-field__label">Title color</legend>
              {STORY_TONES.map((tone) => (
                <Radio
                  key={tone}
                  name="story-title-tone"
                  checked={draft.titleTone === tone}
                  onChange={() => setDraft({ ...draft, titleTone: tone })}
                >
                  {storyToneLabel[tone]}
                </Radio>
              ))}
            </fieldset>
            <TextField
              label="Subtitle"
              hint={multiline}
              value={toBar(draft.subtitle ?? '')}
              disabled={saving}
              onChange={(e) => setDraft({ ...draft, subtitle: fromBar(e.target.value) })}
            />
            <fieldset className="home-edit-choices" disabled={saving}>
              <legend className="bt-field__label">Subtitle color</legend>
              {STORY_TONES.map((tone) => (
                <Radio
                  key={tone}
                  name="story-subtitle-tone"
                  checked={draft.subtitleTone === tone}
                  onChange={() => setDraft({ ...draft, subtitleTone: tone })}
                >
                  {storyToneLabel[tone]}
                </Radio>
              ))}
            </fieldset>
            <TextField
              label="Body"
              hint={bodyHint}
              value={bodyToBar(draft.body ?? '')}
              disabled={saving}
              onChange={(e) => setDraft({ ...draft, body: bodyFromBar(e.target.value) })}
            />
            <TextField
              label="Link label"
              value={draft.linkLabel ?? ''}
              disabled={saving}
              onChange={(e) => setDraft({ ...draft, linkLabel: e.target.value })}
            />
            <TextField
              label="Link URL"
              hint="e.g. #club, /menu, or https://…. mailto: is for emails only (mailto:name@example.com)."
              value={draft.linkHref ?? ''}
              disabled={saving}
              onChange={(e) => setDraft({ ...draft, linkHref: e.target.value })}
            />
            <fieldset className="home-edit-choices" disabled={saving}>
              <legend className="bt-field__label">Link color</legend>
              {STORY_TONES.map((tone) => (
                <Radio
                  key={tone}
                  name="story-link-tone"
                  checked={draft.linkTone === tone}
                  onChange={() => setDraft({ ...draft, linkTone: tone })}
                >
                  {storyToneLabel[tone]}
                </Radio>
              ))}
            </fieldset>
            {error && (
              <p className="bt-field__hint bt-field__hint--error" role="alert">
                {error}
              </p>
            )}
            <div className="gallery-editor-actions" aria-live="polite">
              <Button type="submit" size="sm" disabled={saving || !mediaReady}>
                {saving ? (progress !== null && progress < 100 ? `Preparing media… ${progress}%` : staffContent.saving) : staffContent.save}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  clearStoredDraft(key);
                  void clearMedia();
                  setOpen(false);
                }}
                disabled={saving}
              >
                {staffContent.cancel}
              </Button>
            </div>
          </form>
        </Card>
      </GalleryEditorDialog>
    </>
  );
}

const variantLabels: Record<(typeof CARD_VARIANTS)[number], string> = {
  cream: 'Cream',
  mustard: 'Mustard',
  cobalt: 'Cobalt',
  forest: 'Forest',
  white: 'White',
};

function isMenuHref(href: string) {
  try {
    const url = new URL(href.trim(), 'http://bottega.local');
    return url.pathname === '/menu';
  } catch {
    return href.trim() === '/menu' || href.trim().startsWith('/menu?') || href.trim().startsWith('/menu#');
  }
}

export function CardEditor({ index, card }: { index: number; card: OfferingCard }) {
  const n = index + 1;
  const { data: menuSections = fallbackMenu } = useQuery(menuQueryOptions);
  const diningSections = menuSections.filter((section) => !section.name.startsWith('Catering'));
  const initial: OfferingCard = {
    ...defaultHomeContent.cards[index],
    ...card,
    captionPosition: card.captionPosition ?? 'bottom-left',
  };

  return (
    <EditShell
      label={`Edit card ${n}`}
      contentKey={`card-${n}`}
      initial={initial}
      withMedia
      validate={validateCard}
      toData={(d, media) => {
        const next: OfferingCard = {
          ...d,
          linkHref: d.linkHref.trim(),
          badgeHref: d.badge.trim() ? (d.badgeHref ?? '').trim() : '',
          stampHref: d.stamp.trim() ? (d.stampHref ?? '').trim() : '',
        };
        if (!media) return next;
        if (media.media_type === 'video') {
          return {
            ...next,
            mediaKind: 'video' as const,
            videoUrl: media.media_url,
            posterUrl: media.poster_url ?? next.posterUrl,
          };
        }
        return {
          ...next,
          mediaKind: 'image' as const,
          imageUrl: media.media_url,
        };
      }}
      fields={(d, set, disabled, media) => {
        const menuLink = isMenuHref(d.linkHref);
        const selection = menuLink ? selectionFromMenuHref(d.linkHref, menuSections) : 'all';
        const hasBadge = Boolean(d.badge.trim());
        const badgeHref = (d.badgeHref ?? '').trim();
        const badgeMenuLink = hasBadge && isMenuHref(badgeHref);
        const badgeNone = hasBadge && !badgeHref;
        const badgeCustom = hasBadge && !badgeNone && !badgeMenuLink;
        const badgeSelection = badgeMenuLink ? selectionFromMenuHref(badgeHref, menuSections) : 'catering';
        const hasStamp = Boolean(d.stamp.trim());
        const stampHref = (d.stampHref ?? '').trim();
        const stampMenuLink = hasStamp && isMenuHref(stampHref);
        const stampNone = hasStamp && !stampHref;
        const stampCustom = hasStamp && !stampNone && !stampMenuLink;
        const stampSelection = stampMenuLink ? selectionFromMenuHref(stampHref, menuSections) : 'catering';
        return (
          <>
            <fieldset className="home-edit-choices" disabled={disabled}>
              <legend className="bt-field__label">Shape</legend>
              {CARD_SHAPES.map((shape) => (
                <Radio key={shape} name={`shape-${n}`} checked={d.shape === shape} onChange={() => set({ ...d, shape })}>
                  {shape === 'rect' ? 'Rectangle' : 'Arch'}
                </Radio>
              ))}
            </fieldset>
            <fieldset className="home-edit-choices" disabled={disabled}>
              <legend className="bt-field__label">Color</legend>
              {CARD_VARIANTS.map((variant) => (
                <Radio key={variant} name={`variant-${n}`} checked={d.variant === variant} onChange={() => set({ ...d, variant })}>
                  {variantLabels[variant]}
                </Radio>
              ))}
            </fieldset>
            <fieldset className="home-edit-choices" disabled={disabled}>
              <legend className="bt-field__label">Media</legend>
              <Radio name={`media-${n}`} checked={d.mediaKind === 'video'} onChange={() => set({ ...d, mediaKind: 'video' })}>
                Video
              </Radio>
              <Radio name={`media-${n}`} checked={d.mediaKind === 'image'} onChange={() => set({ ...d, mediaKind: 'image' })}>
                Photo
              </Radio>
            </fieldset>
            <FileUpload
              label={d.mediaKind === 'video' ? 'Video' : 'Photo'}
              accept="image/*,video/*"
              multiple={false}
              size="sm"
              browseLabel="Choose file"
              files={media.file ? [media.file] : []}
              onFilesChange={(files) => {
                const next = files[0] ?? null;
                media.setFile(next);
                if (next?.type.startsWith('video/')) set({ ...d, mediaKind: 'video' });
                else if (next?.type.startsWith('image/')) set({ ...d, mediaKind: 'image' });
              }}
              disabled={disabled || !media.ready}
            >
              Leave empty to keep the current media. The card face shows a caption pill (label, or title if the label is empty).
            </FileUpload>
            <fieldset className="home-edit-choices" disabled={disabled}>
              <legend className="bt-field__label">Title style</legend>
              <Radio name={`title-${n}`} checked={d.titleStyle === 'display'} onChange={() => set({ ...d, titleStyle: 'display' })}>
                Bold poster
              </Radio>
              <Radio name={`title-${n}`} checked={d.titleStyle === 'serif'} onChange={() => set({ ...d, titleStyle: 'serif' })}>
                Elegant serif
              </Radio>
            </fieldset>
            <TextField
              label="Title"
              hint="Shown as the caption pill when Label is empty."
              value={d.title}
              disabled={disabled}
              onChange={(e) => set({ ...d, title: e.target.value })}
            />
            <TextField
              label="Label (optional)"
              hint="Caption pill on the card. Leave empty to use the title."
              value={d.badge}
              disabled={disabled}
              onChange={(e) => {
                const badge = e.target.value;
                set({ ...d, badge, badgeHref: badge.trim() ? (d.badgeHref ?? '') : '' });
              }}
            />
            <fieldset className="home-edit-choices" disabled={disabled}>
              <legend className="bt-field__label">Caption position</legend>
              {CAPTION_POSITIONS.map((position) => (
                <Radio
                  key={position}
                  name={`caption-pos-${n}`}
                  checked={d.captionPosition === position}
                  onChange={() => set({ ...d, captionPosition: position })}
                >
                  {captionPositionLabel[position]}
                </Radio>
              ))}
            </fieldset>
            {hasBadge ? (
              <>
                <fieldset className="home-edit-choices" disabled={disabled}>
                  <legend className="bt-field__label">Label link (optional)</legend>
                  <Radio name={`badge-kind-${n}`} checked={badgeNone} onChange={() => set({ ...d, badgeHref: '' })}>
                    No link
                  </Radio>
                  <Radio
                    name={`badge-kind-${n}`}
                    checked={badgeMenuLink}
                    onChange={() => set({ ...d, badgeHref: menuHrefForSelection('catering', menuSections) })}
                  >
                    Menu section
                  </Radio>
                  <Radio
                    name={`badge-kind-${n}`}
                    checked={badgeCustom}
                    onChange={() =>
                      set({
                        ...d,
                        badgeHref: badgeHref.startsWith('/menu') ? '/order' : badgeHref || '/order',
                      })
                    }
                  >
                    Custom URL
                  </Radio>
                </fieldset>
                {badgeMenuLink ? (
                  <label className="bt-field">
                    <span className="bt-field__label">Label menu section</span>
                    <select
                      className="bt-field__control"
                      disabled={disabled}
                      value={badgeSelection === 'catering' ? 'catering' : badgeSelection === 'all' ? 'all' : badgeSelection}
                      onChange={(e) => set({ ...d, badgeHref: menuHrefForSelection(e.target.value, menuSections) })}
                    >
                      <option value="all">All dishes</option>
                      <option value="catering">Catering</option>
                      {diningSections.map((section) => (
                        <option key={section.id} value={section.id}>
                          {section.name.split(' (')[0]}
                        </option>
                      ))}
                    </select>
                  </label>
                ) : null}
                {badgeCustom ? (
                  <TextField
                    label="Label URL"
                    hint="e.g. /order or https://…. mailto: is for emails only (mailto:name@example.com)."
                    value={d.badgeHref ?? ''}
                    disabled={disabled}
                    onChange={(e) => set({ ...d, badgeHref: e.target.value })}
                  />
                ) : null}
              </>
            ) : null}
            <TextField label="Text" hint={multiline} value={toBar(d.subtitle)} disabled={disabled} onChange={(e) => set({ ...d, subtitle: fromBar(e.target.value) })} />
            <TextField label="Media description" value={d.imageAlt} disabled={disabled} onChange={(e) => set({ ...d, imageAlt: e.target.value })} />
            <TextField label="Link label" value={d.linkLabel} disabled={disabled} onChange={(e) => set({ ...d, linkLabel: e.target.value })} />
            <fieldset className="home-edit-choices" disabled={disabled}>
              <legend className="bt-field__label">Link destination</legend>
              <Radio
                name={`link-kind-${n}`}
                checked={menuLink}
                onChange={() => set({ ...d, linkHref: menuHrefForSelection('all', menuSections) })}
              >
                Menu section
              </Radio>
              <Radio
                name={`link-kind-${n}`}
                checked={!menuLink}
                onChange={() => set({ ...d, linkHref: d.linkHref.startsWith('/menu') ? `mailto:` : d.linkHref })}
              >
                Custom URL
              </Radio>
            </fieldset>
            {menuLink ? (
              <label className="bt-field">
                <span className="bt-field__label">Menu section</span>
                <select
                  className="bt-field__control"
                  disabled={disabled}
                  value={selection === 'catering' ? 'catering' : selection === 'all' ? 'all' : selection}
                  onChange={(e) => set({ ...d, linkHref: menuHrefForSelection(e.target.value, menuSections) })}
                >
                  <option value="all">All dishes</option>
                  <option value="catering">Catering</option>
                  {diningSections.map((section) => (
                    <option key={section.id} value={section.id}>
                      {section.name.split(' (')[0]}
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              <TextField
                label="Custom URL"
                hint="e.g. /order, /events, or https://…. mailto: is for emails only (mailto:name@example.com)."
                value={d.linkHref}
                disabled={disabled}
                onChange={(e) => set({ ...d, linkHref: e.target.value })}
              />
            )}
            <TextField
              label="Stamp (optional)"
              hint="Leave empty for no stamp. Use | for a line break."
              value={toBar(d.stamp)}
              disabled={disabled}
              onChange={(e) => {
                const stamp = fromBar(e.target.value);
                set({ ...d, stamp, stampHref: stamp.trim() ? (d.stampHref ?? '') : '' });
              }}
            />
            {hasStamp ? (
              <>
                <fieldset className="home-edit-choices" disabled={disabled}>
                  <legend className="bt-field__label">Stamp link (optional)</legend>
                  <Radio name={`stamp-kind-${n}`} checked={stampNone} onChange={() => set({ ...d, stampHref: '' })}>
                    No link
                  </Radio>
                  <Radio
                    name={`stamp-kind-${n}`}
                    checked={stampMenuLink}
                    onChange={() => set({ ...d, stampHref: menuHrefForSelection('catering', menuSections) })}
                  >
                    Menu section
                  </Radio>
                  <Radio
                    name={`stamp-kind-${n}`}
                    checked={stampCustom}
                    onChange={() =>
                      set({
                        ...d,
                        stampHref: stampHref.startsWith('/menu') ? '/order' : stampHref || '/order',
                      })
                    }
                  >
                    Custom URL
                  </Radio>
                </fieldset>
                {stampMenuLink ? (
                  <label className="bt-field">
                    <span className="bt-field__label">Stamp menu section</span>
                    <select
                      className="bt-field__control"
                      disabled={disabled}
                      value={stampSelection === 'catering' ? 'catering' : stampSelection === 'all' ? 'all' : stampSelection}
                      onChange={(e) => set({ ...d, stampHref: menuHrefForSelection(e.target.value, menuSections) })}
                    >
                      <option value="all">All dishes</option>
                      <option value="catering">Catering</option>
                      {diningSections.map((section) => (
                        <option key={section.id} value={section.id}>
                          {section.name.split(' (')[0]}
                        </option>
                      ))}
                    </select>
                  </label>
                ) : null}
                {stampCustom ? (
                  <TextField
                    label="Stamp URL"
                    hint="e.g. /menu?section=catering, /order, or https://…. mailto: is for emails only."
                    value={d.stampHref ?? ''}
                    disabled={disabled}
                    onChange={(e) => set({ ...d, stampHref: e.target.value })}
                  />
                ) : null}
              </>
            ) : null}
          </>
        );
      }}
    />
  );
}
