import { describe, expect, it } from 'vitest';
import { studioFailureKind } from './studio-error';

describe('studioFailureKind', () => {
  it('detects billing and quota failures', () => {
    expect(studioFailureKind(new Error('You exceeded your current quota'))).toBe('quota');
    expect(studioFailureKind(new Error('Gemini HTTP 429'))).toBe('quota');
    expect(studioFailureKind(new Error('RESOURCE_EXHAUSTED: prepayment credits are depleted'))).toBe('quota');
  });

  it('detects image safety blocks', () => {
    expect(studioFailureKind(new Error('Gemini response had no image (finishReason=IMAGE_SAFETY)'))).toBe('safety');
  });

  it('falls back to generic', () => {
    expect(studioFailureKind(new Error('Photo source was not found'))).toBe('generic');
    expect(studioFailureKind('nope')).toBe('generic');
  });
});
