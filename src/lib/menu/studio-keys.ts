const MENU_IMAGE_PREFIX = 'menu-images';
const KEY_PATTERN = /^[a-zA-Z0-9/_.:-]+$/;

/** True when a key is a safe object under this dish's menu-images folder. */
export function isDishStudioKey(dishId: string, key: string) {
  if (!dishId || !key || key.includes('..') || key.startsWith('/')) return false;
  if (!KEY_PATTERN.test(key) || !KEY_PATTERN.test(dishId)) return false;
  return key.startsWith(`${MENU_IMAGE_PREFIX}/${dishId}/`);
}

/** Pull a menu-images object key out of a stored dish photo URL. */
export function menuImageKeyFromUrl(url: string): string | null {
  const value = url.trim();
  if (!value || value.length > 2000) return null;
  let path = value;
  if (!value.startsWith('/')) {
    try {
      path = new URL(value).pathname;
    } catch {
      return null;
    }
  }
  let decoded = path;
  try {
    decoded = decodeURIComponent(path);
  } catch {
    return null;
  }
  const marker = `${MENU_IMAGE_PREFIX}/`;
  const index = decoded.indexOf(marker);
  if (index < 0) return null;
  const key = decoded.slice(index).split('?')[0]?.replace(/\/+$/, '') ?? '';
  if (!key.startsWith(marker) || key.includes('..') || !KEY_PATTERN.test(key)) return null;
  return key;
}

/** Prefer the largest stored variant, then the row image URL. */
export function studioSourceUrl(
  imageUrl: string | null | undefined,
  variants?: readonly { key: string; url: string }[] | null,
) {
  const hq = variants?.find((variant) => variant.key === 'hq')?.url;
  const standard = variants?.find((variant) => variant.key === 'standard')?.url;
  return hq || standard || imageUrl || null;
}
