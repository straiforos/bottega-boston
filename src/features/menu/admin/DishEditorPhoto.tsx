import { useNavigate } from '@tanstack/react-router';
import { Button, FileUpload } from '@/design-system/bottega-f5161c';
import { EditorIcon } from '@/components/EditorIcon';
import { staffContent } from '@/content/en/staff';
import { uploadSizeError } from '@/lib/media/process-image';

/** Current photo, file picker, and sparkle entry into the full-page studio. */
export function DishEditorPhoto({
  photo,
  currentImageUrl,
  dishId,
  studioEnabled,
  disabled,
  onPhoto,
  onReject,
}: {
  photo: File | null;
  currentImageUrl?: string | null;
  dishId?: string;
  studioEnabled: boolean;
  disabled: boolean;
  onPhoto: (file: File | null) => void;
  onReject: () => void;
}) {
  const navigate = useNavigate();
  const t = staffContent.fields;
  const canPolish = Boolean(studioEnabled && dishId && (photo || currentImageUrl));

  return (
    <>
      {!photo && currentImageUrl && (
        <figure className="dish-editor-current">
          <img src={currentImageUrl} alt="" />
          <figcaption>{t.currentPhoto}</figcaption>
        </figure>
      )}
      <FileUpload
        label={t.photo}
        accept="image/*"
        multiple={false}
        size="sm"
        browseLabel={t.browse}
        files={photo ? [photo] : []}
        disabled={disabled}
        onFilesChange={(files) => onPhoto(files[0] ?? null)}
        onReject={onReject}
        error={photo ? (uploadSizeError(photo.size) ?? undefined) : undefined}
      >
        {t.photoHint}
      </FileUpload>
      {studioEnabled && dishId && (
        <div className="dish-editor-studio">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled || !canPolish}
            aria-label={staffContent.studio.polish}
            onClick={() => void navigate({ to: '/admin/menu/$dishId', params: { dishId } })}
          >
            <EditorIcon kind="sparkle" />
            {staffContent.studio.polish}
          </Button>
        </div>
      )}
    </>
  );
}
