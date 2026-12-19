/** Worker-safe Gemini image edit. The API key stays on the server. */

export const GEMINI_IMAGE_MODEL = 'gemini-nano-banana-2.1';
export const GEMINI_IMAGE_ASPECT = '1:1';
export const GEMINI_IMAGE_SIZE = '2K';

export type GeminiImageInput = {
  readonly bytes: Uint8Array;
  readonly mimeType: string;
};

export type GeminiImageResult = {
  readonly bytes: Uint8Array;
  readonly mimeType: string;
};

type GeminiPart = {
  text?: string;
  inlineData?: { data?: string; mimeType?: string };
  inline_data?: { data?: string; mime_type?: string };
};

type GeminiPayload = {
  error?: { message?: string };
  candidates?: Array<{
    finishReason?: string;
    content?: { parts?: GeminiPart[] };
  }>;
};

export function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunk = 0x2000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

export function base64ToBytes(data: string): Uint8Array {
  const binary = atob(data);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) out[i] = binary.charCodeAt(i);
  return out;
}

/** Pull the first image part out of a generateContent JSON body. */
export function parseGeminiImageResponse(payload: GeminiPayload, httpOk: boolean, status: number): GeminiImageResult {
  if (!httpOk) {
    const detail = payload.error?.message?.trim();
    throw new Error(detail ? `Gemini HTTP ${status}: ${detail}` : `Gemini HTTP ${status}`);
  }
  const candidate = payload.candidates?.[0];
  const parts = candidate?.content?.parts ?? [];
  for (const part of parts) {
    const data = part.inlineData?.data ?? part.inline_data?.data;
    if (!data) continue;
    const mimeType = part.inlineData?.mimeType ?? part.inline_data?.mime_type ?? 'image/png';
    return { bytes: base64ToBytes(data), mimeType };
  }
  const reason = candidate?.finishReason ? ` (finishReason=${candidate.finishReason})` : '';
  throw new Error(`Gemini response had no image${reason}`);
}

export async function editImageWithGemini(options: {
  apiKey: string;
  prompt: string;
  images: readonly GeminiImageInput[];
  model?: string;
  aspect?: string;
  size?: string;
}): Promise<GeminiImageResult> {
  const model = options.model ?? GEMINI_IMAGE_MODEL;
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': options.apiKey,
    },
    body: JSON.stringify({
      contents: [
        {
          role: 'user',
          parts: [
            { text: options.prompt },
            ...options.images.map((img) => ({
              inline_data: {
                mime_type: img.mimeType,
                data: bytesToBase64(img.bytes),
              },
            })),
          ],
        },
      ],
      generationConfig: {
        responseModalities: ['TEXT', 'IMAGE'],
        imageConfig: {
          aspectRatio: options.aspect ?? GEMINI_IMAGE_ASPECT,
          imageSize: options.size ?? GEMINI_IMAGE_SIZE,
        },
      },
    }),
  });

  const payload = (await response.json()) as GeminiPayload;
  return parseGeminiImageResponse(payload, response.ok, response.status);
}
