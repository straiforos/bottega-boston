import { env } from 'cloudflare:workers';
import { publicMediaUrl } from '@/lib/r2/presign';
import type { GalleryFeedStill } from './gallery-feed.port';

const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const MAX_VIDEO_BYTES = 50 * 1024 * 1024;

export type RehostedGalleryMedia = {
  kind: 'image' | 'video';
  mediaUrl: string;
  posterUrl: string | null;
};

/** Download a Feedframer asset and store it on R2 under gallery/ig/. */
export async function rehostFeedItem(item: GalleryFeedStill): Promise<RehostedGalleryMedia> {
  const downloaded = await download(item.mediaUrl, item.externalId);
  if (item.kind === 'video' && isVideoContent(downloaded.contentType)) {
    const mediaUrl = await putObject(
      `gallery/ig/${item.externalId}.${videoExt(downloaded.contentType)}`,
      downloaded,
      MAX_VIDEO_BYTES,
      item.externalId,
    );
    const posterUrl = item.posterUrl ? await rehostPoster(item.externalId, item.posterUrl) : null;
    return { kind: 'video', mediaUrl, posterUrl };
  }
  if (!downloaded.contentType.startsWith('image/')) {
    throw new Error(`Unsupported content for ${item.externalId}`);
  }
  const mediaUrl = await putObject(
    `gallery/ig/${item.externalId}.${imageExt(downloaded.contentType)}`,
    downloaded,
    MAX_IMAGE_BYTES,
    item.externalId,
  );
  return { kind: 'image', mediaUrl, posterUrl: null };
}

async function rehostPoster(externalId: string, posterUrl: string): Promise<string | null> {
  try {
    const downloaded = await download(posterUrl, `${externalId}-poster`);
    if (!downloaded.contentType.startsWith('image/')) return null;
    return await putObject(
      `gallery/ig/${externalId}-poster.${imageExt(downloaded.contentType)}`,
      downloaded,
      MAX_IMAGE_BYTES,
      `${externalId}-poster`,
    );
  } catch {
    return null;
  }
}

type Downloaded = {
  contentType: string;
  buffer: ArrayBuffer;
};

async function download(url: string, label: string): Promise<Downloaded> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Download failed for ${label} (${res.status})`);
  const contentType = (res.headers.get('content-type') ?? '').split(';')[0]?.trim().toLowerCase() ?? '';
  const declared = Number(res.headers.get('content-length') ?? '');
  if (Number.isFinite(declared) && declared > MAX_VIDEO_BYTES) {
    throw new Error(`Media too large for ${label}`);
  }
  const buffer = await res.arrayBuffer();
  return { contentType, buffer };
}

async function putObject(key: string, downloaded: Downloaded, maxBytes: number, label: string): Promise<string> {
  if (downloaded.buffer.byteLength > maxBytes) throw new Error(`Media too large for ${label}`);
  await env.MEDIA.put(key, downloaded.buffer, {
    httpMetadata: { contentType: downloaded.contentType || 'application/octet-stream' },
  });
  return publicMediaUrl(key);
}

function isVideoContent(contentType: string): boolean {
  return contentType.startsWith('video/') || contentType === '' || contentType === 'application/octet-stream';
}

function imageExt(contentType: string): string {
  if (contentType.includes('png')) return 'png';
  if (contentType.includes('webp')) return 'webp';
  if (contentType.includes('gif')) return 'gif';
  return 'jpg';
}

function videoExt(contentType: string): string {
  if (contentType.includes('webm')) return 'webm';
  if (contentType.includes('quicktime')) return 'mov';
  return 'mp4';
}
