import { createServerFn } from '@tanstack/react-start';
import { env } from 'cloudflare:workers';
import { z } from 'zod';
import { requireStaffSession } from '@/integrations/auth/session-middleware';
import { editImageWithGemini } from '@/lib/gemini/edit-image';
import { publicMediaUrl } from '@/lib/r2/presign';
import { isDishStudioKey } from './studio-keys';

const MAX_SOURCE_BYTES = 8 * 1024 * 1024;
const MAX_PROMPT_CHARS = 8000;

const dishIdSchema = z
  .string()
  .min(1)
  .max(80)
  .regex(/^[a-zA-Z0-9/_.:-]+$/);

function mimeFromKey(key: string, fallback: string | undefined) {
  if (fallback?.startsWith('image/')) return fallback;
  if (key.endsWith('.png')) return 'image/png';
  if (key.endsWith('.webp')) return 'image/webp';
  if (key.endsWith('.gif')) return 'image/gif';
  return 'image/jpeg';
}

function geminiApiKey() {
  return env.GEMINI_API_KEY?.trim() ?? '';
}

/** Staff-only: whether the Worker can call Gemini for menu polish. */
export const geminiStudioStatus = createServerFn({ method: 'GET' })
  .middleware([requireStaffSession])
  .handler(async () => ({ configured: Boolean(geminiApiKey()) }));

/** Staff-only: polish a dish photo already stored under menu-images/{dishId}/. */
export const polishDishPhoto = createServerFn({ method: 'POST' })
  .middleware([requireStaffSession])
  .inputValidator((input: unknown) =>
    z
      .object({
        dishId: dishIdSchema,
        sourceKey: z.string().min(1).max(500),
        prompt: z.string().min(1).max(MAX_PROMPT_CHARS),
      })
      .parse(input),
  )
  .handler(async ({ data }) => {
    const apiKey = geminiApiKey();
    if (!apiKey) throw new Error('Gemini is not configured');
    if (!isDishStudioKey(data.dishId, data.sourceKey)) {
      throw new Error('Photo source must be under this dish');
    }

    const object = await env.MEDIA.get(data.sourceKey);
    if (!object) throw new Error('Photo source was not found');
    const bytes = new Uint8Array(await object.arrayBuffer());
    if (bytes.byteLength === 0 || bytes.byteLength > MAX_SOURCE_BYTES) {
      throw new Error('Photo source is too large to polish');
    }

    const edited = await editImageWithGemini({
      apiKey,
      prompt: data.prompt.trim(),
      images: [{ bytes, mimeType: mimeFromKey(data.sourceKey, object.httpMetadata?.contentType) }],
    });

    const ext = edited.mimeType.includes('png') ? 'png' : 'jpg';
    const resultKey = `menu-images/${data.dishId}/polish-${Date.now()}.${ext}`;
    await env.MEDIA.put(resultKey, edited.bytes, {
      httpMetadata: { contentType: edited.mimeType.includes('png') ? 'image/png' : 'image/jpeg' },
    });
    return { url: publicMediaUrl(resultKey), key: resultKey };
  });
