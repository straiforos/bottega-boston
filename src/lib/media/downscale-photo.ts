import { fitWithin } from './process-image';

export const GEMINI_SOURCE_MAX_EDGE = 2048;
export const GEMINI_SOURCE_MAX_BYTES = 8 * 1024 * 1024;

/** Shrink a staff photo so the Worker can send it to Gemini without a huge payload. */
export async function downscalePhotoForGemini(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  try {
    let { width, height } = fitWithin(bitmap.width, bitmap.height, GEMINI_SOURCE_MAX_EDGE);
    let quality = 0.9;
    for (let attempt = 0; attempt < 6; attempt += 1) {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('canvas unavailable');
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(bitmap, 0, 0, width, height);
      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob((jpeg) => (jpeg ? resolve(jpeg) : reject(new Error('encode failed'))), 'image/jpeg', quality);
      });
      if (blob.size <= GEMINI_SOURCE_MAX_BYTES) return blob;
      if (quality > 0.7) quality -= 0.08;
      else ({ width, height } = fitWithin(width, height, Math.round(Math.max(width, height) * 0.8)));
    }
    throw new Error('Could not shrink photo enough');
  } finally {
    bitmap.close();
  }
}
