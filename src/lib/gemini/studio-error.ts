export type StudioFailureKind = 'quota' | 'safety' | 'generic';

function errorText(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === 'string') return error;
  return '';
}

/** Map a Gemini/studio failure to a staff-facing category. */
export function studioFailureKind(error: unknown): StudioFailureKind {
  const text = errorText(error);
  if (
    /\b429\b|\b402\b|quota|resource[_\s-]?exhausted|billing|insufficient|out of credit|credits? (are )?depleted|payment required|exceeded your current/i.test(
      text,
    )
  ) {
    return 'quota';
  }
  if (/IMAGE_SAFETY|finishReason=SAFETY|\bSAFETY\b|blocked by safety/i.test(text)) {
    return 'safety';
  }
  return 'generic';
}
