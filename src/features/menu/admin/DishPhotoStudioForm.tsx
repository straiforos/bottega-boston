import { useId } from 'react';
import { Button, Serif, TextField } from '@/design-system/bottega-f5161c';
import { StickyActionBar } from '@/components/StickyActionBar';
import { staffContent } from '@/content/en/staff';
import { isCateringSection } from '@/lib/menu/studio-prompt';
import type { MenuItem } from '@/lib/menu/types';
import { DishPhotoStudioCompare } from './DishPhotoStudioCompare';
import { useDishStudioSession } from './useDishStudioSession';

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
  const session = useDishStudioSession({ item, sectionName, onSaved });
  const promptId = useId();

  return (
    <div className="dish-studio-form">
      <Serif as="p" size="md" tone="forest">
        {item.name}
        {' · '}
        {isCateringSection(sectionName) ? t.catering : t.dining}
      </Serif>
      <DishPhotoStudioCompare
        sourcePreview={session.sourcePreview}
        resultUrl={session.resultUrl}
        busy={session.busy === 'prepare' || session.busy === 'generate'}
      />
      <div className="bt-field">
        <label className="bt-field__label" htmlFor={promptId}>
          {t.prompt}
        </label>
        <textarea
          id={promptId}
          className="bt-input"
          rows={8}
          value={session.prompt}
          disabled={session.waiting}
          onChange={(event) => session.setPrompt(event.target.value)}
        />
        <p className="bt-field__hint">{t.promptHint}</p>
      </div>
      <TextField
        label={t.steering}
        hint={t.steeringHint}
        value={session.steering}
        disabled={session.waiting}
        onChange={(event) => session.setSteering(event.target.value)}
      />
      {session.error && (
        <p className="bt-field__hint bt-field__hint--error" role="alert">
          {session.error}
        </p>
      )}
      <StickyActionBar label={t.actions} status={session.status} busy={session.waiting && session.busy !== null}>
        <Button
          size="sm"
          disabled={session.waiting || !session.sourcePreview || !session.prompt.trim()}
          onClick={() => void session.generate()}
        >
          {session.resultUrl ? t.retry : t.generate}
        </Button>
        <Button
          size="sm"
          variant="primary"
          disabled={session.waiting || !session.resultKey}
          onClick={() => void session.save()}
        >
          {t.save}
        </Button>
        <Button size="sm" variant="ghost" disabled={session.waiting} onClick={onClose}>
          {t.discard}
        </Button>
      </StickyActionBar>
    </div>
  );
}
