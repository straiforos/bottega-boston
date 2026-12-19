import { queryOptions } from '@tanstack/react-query';
import { downscalePhotoForGemini } from '@/lib/media/downscale-photo';
import { uploadBlob } from '@/lib/r2/upload-client';
import { MENU_IMAGE_PREFIX, saveDish, uploadDishImage } from './menu-api';
import { geminiStudioStatus, polishDishPhoto } from './studio.functions';
import { menuImageKeyFromUrl, studioSourceUrl } from './studio-keys';
import type { MenuItem } from './types';

export const geminiStudioQueryOptions = queryOptions({
  queryKey: ['gemini-studio'],
  queryFn: () => geminiStudioStatus(),
});

/** Upload a downscaled source JPEG and return its R2 key. */
export async function uploadStudioSource(dishId: string, file: File): Promise<string> {
  const blob = await downscalePhotoForGemini(file);
  const key = `${MENU_IMAGE_PREFIX}/${dishId}/source-${Date.now()}.jpg`;
  await uploadBlob(key, blob);
  return key;
}

export async function resolveStudioSourceKey(dishId: string, item: MenuItem, draftFile: File | null) {
  if (draftFile) return uploadStudioSource(dishId, draftFile);
  const url = studioSourceUrl(item.imageUrl, item.imageVariants);
  const key = url ? menuImageKeyFromUrl(url) : null;
  if (!key) throw new Error('This dish photo cannot be polished.');
  return key;
}

export async function runDishPolish(dishId: string, sourceKey: string, prompt: string) {
  return polishDishPhoto({ data: { dishId, sourceKey, prompt } });
}

/** Fetch the polish result, run the normal dish variants, and publish the photo only. */
export async function publishStudioPhoto(item: MenuItem, resultUrl: string) {
  const response = await fetch(resultUrl);
  if (!response.ok) throw new Error('Could not read the polished photo');
  const blob = await response.blob();
  const file = new File([blob], `${item.id}-studio.jpg`, { type: blob.type || 'image/jpeg' });
  const image = await uploadDishImage(item.id, file);
  await saveDish(
    item.id,
    { name: item.name, price: item.price, description: item.description, tags: item.tags },
    image,
  );
}
