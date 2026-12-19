import { describe, expect, it } from 'vitest';
import { parseGeminiImageResponse } from './edit-image';

describe('parseGeminiImageResponse', () => {
  it('reads a camelCase image part', () => {
    const result = parseGeminiImageResponse(
      {
        candidates: [{ content: { parts: [{ inlineData: { data: 'AQID', mimeType: 'image/jpeg' } }] } }],
      },
      true,
      200,
    );
    expect(result.mimeType).toBe('image/jpeg');
    expect([...result.bytes]).toEqual([1, 2, 3]);
  });

  it('reads a snake_case image part', () => {
    const result = parseGeminiImageResponse(
      {
        candidates: [{ content: { parts: [{ inline_data: { data: 'AQID', mime_type: 'image/png' } }] } }],
      },
      true,
      200,
    );
    expect(result.mimeType).toBe('image/png');
  });

  it('throws the API error message', () => {
    expect(() => parseGeminiImageResponse({ error: { message: 'quota' } }, false, 429)).toThrow(
      'Gemini HTTP 429: quota',
    );
  });

  it('throws when the candidate has no image', () => {
    expect(() =>
      parseGeminiImageResponse(
        { candidates: [{ finishReason: 'SAFETY', content: { parts: [{ text: 'no' }] } }] },
        true,
        200,
      ),
    ).toThrow(/no image/);
  });
});
