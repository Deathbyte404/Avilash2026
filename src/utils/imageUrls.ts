import type { GalleryAlbumPhoto, MediaImageItem } from '../types';
import { isValidSafeUrl } from './validation';

export interface ImageUrlEntry {
  id: string;
  url: string;
  caption?: string;
  captionEn?: string;
  captionBn?: string;
}

export const MAX_IMAGE_URL_LENGTH = 1000;
export const DEFAULT_MAX_MULTI_IMAGES = 30;
export const MAX_ALBUM_IMAGES = 60;

export function createEmptyImageUrlEntry(idPrefix = 'img'): ImageUrlEntry {
  const rand = Math.random().toString(36).slice(2, 8);
  return {
    id: `${idPrefix}-${Date.now()}-${rand}`,
    url: '',
    caption: '',
    captionEn: '',
    captionBn: '',
  };
}

export function normalizeImageUrlEntries(raw: unknown): ImageUrlEntry[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((item, idx) => {
    if (typeof item === 'string') {
      return {
        id: `img-${idx}`,
        url: item,
        caption: '',
        captionEn: '',
        captionBn: '',
      };
    }
    const obj = typeof item === 'object' && item !== null ? (item as Record<string, unknown>) : {};
    return {
      id: typeof obj.id === 'string' && obj.id.trim() ? obj.id : `img-${idx}`,
      url: typeof obj.url === 'string' ? obj.url : '',
      caption: typeof obj.caption === 'string' ? obj.caption : '',
      captionEn: typeof obj.captionEn === 'string' ? obj.captionEn : '',
      captionBn: typeof obj.captionBn === 'string' ? obj.captionBn : '',
    };
  });
}

export function addImageUrlEntry(
  items: ImageUrlEntry[],
  maxImages = DEFAULT_MAX_MULTI_IMAGES,
  initialUrl = ''
): ImageUrlEntry[] {
  if (items.length >= maxImages) return items;
  return [
    ...items,
    {
      ...createEmptyImageUrlEntry('img'),
      url: initialUrl,
    },
  ];
}

export function updateImageUrlEntry(
  items: ImageUrlEntry[],
  index: number,
  patch: Partial<Pick<ImageUrlEntry, 'url' | 'caption' | 'captionEn' | 'captionBn'>>
): ImageUrlEntry[] {
  return items.map((item, idx) => (idx === index ? { ...item, ...patch } : item));
}

export function removeImageUrlEntry(items: ImageUrlEntry[], index: number): ImageUrlEntry[] {
  return items.filter((_, idx) => idx !== index);
}

export function moveImageUrlEntry(
  items: ImageUrlEntry[],
  fromIndex: number,
  toIndex: number
): ImageUrlEntry[] {
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= items.length ||
    toIndex >= items.length ||
    fromIndex === toIndex
  ) {
    return items;
  }
  const next = [...items];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}

export function validateImageUrlValue(url: string): { valid: boolean; error?: string } {
  const trimmed = (url || '').trim();
  if (!trimmed) return { valid: true };
  if (trimmed.length > MAX_IMAGE_URL_LENGTH) {
    return {
      valid: false,
      error: `URL is too long (maximum ${MAX_IMAGE_URL_LENGTH} characters).`,
    };
  }
  if (!isValidSafeUrl(trimmed)) {
    return {
      valid: false,
      error: 'Enter a valid image URL starting with https://, http://, or /',
    };
  }
  return { valid: true };
}

export function findInvalidImageUrlError(
  items: ImageUrlEntry[],
  fieldLabel = 'Images'
): string | null {
  for (let i = 0; i < items.length; i++) {
    const check = validateImageUrlValue(items[i].url);
    if (!check.valid) {
      return `${fieldLabel} — Image ${i + 1}: ${check.error}`;
    }
  }
  return null;
}

export function buildMediaImageListPayload(
  items: ImageUrlEntry[],
  maxImages = DEFAULT_MAX_MULTI_IMAGES
): MediaImageItem[] {
  return items
    .map((item) => ({
      url: (item.url || '').trim(),
      caption: (item.caption || '').trim().slice(0, 200),
    }))
    .filter((item) => item.url.length > 0 && isValidSafeUrl(item.url) && item.url.length <= MAX_IMAGE_URL_LENGTH)
    .slice(0, maxImages);
}

export function buildGalleryAlbumPhotosPayload(
  items: ImageUrlEntry[],
  maxImages = MAX_ALBUM_IMAGES
): GalleryAlbumPhoto[] {
  return items
    .filter((item) => {
      const u = (item.url || '').trim();
      return u.length > 0 && isValidSafeUrl(u) && u.length <= MAX_IMAGE_URL_LENGTH;
    })
    .slice(0, maxImages)
    .map((item, idx) => ({
      id: item.id || `photo-${Date.now()}-${idx}`,
      url: item.url.trim(),
      captionEn: (item.captionEn || '').trim().slice(0, 200),
      captionBn: (item.captionBn || '').trim().slice(0, 240),
      orderIndex: idx + 1,
    }));
}

/**
 * Combines a legacy primary single image URL with an optional extra images array,
 * skipping exact URL duplicates while preserving order.
 */
export function mergeDisplayImages(
  primaryUrl?: string,
  extraImages?: MediaImageItem[]
): MediaImageItem[] {
  const seen = new Set<string>();
  const result: MediaImageItem[] = [];
  const push = (url: string, caption?: string) => {
    const trimmed = (url || '').trim();
    if (!trimmed || seen.has(trimmed)) return;
    seen.add(trimmed);
    result.push({ url: trimmed, ...(caption ? { caption } : {}) });
  };
  if (primaryUrl) push(primaryUrl);
  if (Array.isArray(extraImages)) {
    extraImages.forEach((img) => {
      if (img && typeof img.url === 'string') push(img.url, img.caption);
    });
  }
  return result;
}
