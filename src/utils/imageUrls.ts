import type { GalleryAlbumPhoto, MediaImageItem } from '../types';
import { isValidSafeUrl } from './validation';

export interface ImageUrlEntry {
  id: string;
  url: string;
  pathname?: string;
  title?: string;
  alt?: string;
  caption?: string;
  captionEn?: string;
  captionBn?: string;
  size?: number;
  contentType?: string;
}

export const MAX_IMAGE_URL_LENGTH = 2000;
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
      ...(typeof obj.pathname === 'string' && obj.pathname.trim() ? { pathname: obj.pathname.trim() } : {}),
      ...(typeof obj.title === 'string' && obj.title.trim() ? { title: obj.title } : {}),
      ...(typeof obj.alt === 'string' && obj.alt.trim() ? { alt: obj.alt } : {}),
      caption: typeof obj.caption === 'string' ? obj.caption : '',
      captionEn: typeof obj.captionEn === 'string' ? obj.captionEn : '',
      captionBn: typeof obj.captionBn === 'string' ? obj.captionBn : '',
      ...(typeof obj.size === 'number' && Number.isFinite(obj.size) ? { size: obj.size } : {}),
      ...(typeof obj.contentType === 'string' && obj.contentType.trim() ? { contentType: obj.contentType.trim() } : {}),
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
  patch: Partial<
    Pick<ImageUrlEntry, 'url' | 'pathname' | 'title' | 'alt' | 'caption' | 'captionEn' | 'captionBn' | 'size' | 'contentType'>
  >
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

export interface ImageUrlStabilityResult {
  stable: boolean;
  isTemporary: boolean;
  isBlobOrData: boolean;
  isViewerPage: boolean;
  provider: string;
  severity: 'ok' | 'warning' | 'error';
  reason?: string;
  suggestion?: string;
}

export const PERMANENT_IMAGE_HOST_GUIDES: Array<{
  name: string;
  url: string;
  note: string;
}> = [
  {
    name: 'Cloudinary (Free tier)',
    url: 'https://cloudinary.com',
    note: 'Permanent res.cloudinary.com links with fast global CDN and no expiry tokens.',
  },
  {
    name: 'Postimages (Free)',
    url: 'https://postimages.org',
    note: 'Upload and copy the "Direct link" starting with https://i.postimg.cc/...',
  },
  {
    name: 'ImgBB (Free)',
    url: 'https://imgbb.com',
    note: 'Upload and choose "Direct links" (https://i.ibb.co/...).',
  },
  {
    name: 'GitHub / jsDelivr (Free)',
    url: 'https://www.jsdelivr.com',
    note: 'Store images in a public repo and use raw.githubusercontent.com or cdn.jsdelivr.net.',
  },
];

const EXPIRING_HOST_RULES: Array<{
  test: (host: string, pathname: string) => boolean;
  provider: string;
  reason: string;
}> = [
  {
    test: (h) => h === 'cdn.discordapp.com' || h === 'media.discordapp.net' || h.endsWith('.discordapp.net') || (h.endsWith('discord.com') && true),
    provider: 'Discord CDN',
    reason: 'Discord attachment URLs include expiring signatures and break after 1–2 days.',
  },
  {
    test: (h) => h.endsWith('.fbcdn.net') || h === 'fbcdn.net',
    provider: 'Facebook / Meta CDN',
    reason: 'Facebook CDN URLs expire automatically and stop loading after a short time.',
  },
  {
    test: (h) => h.endsWith('.cdninstagram.com') || h === 'cdninstagram.com',
    provider: 'Instagram CDN',
    reason: 'Instagram image URLs use short-lived signed tokens that expire quickly.',
  },
  {
    test: (h) => h.endsWith('.whatsapp.net') || h === 'whatsapp.net',
    provider: 'WhatsApp Media CDN',
    reason: 'WhatsApp media links expire rapidly and cannot host permanent website images.',
  },
  {
    test: (h) =>
      h === 'tmpfiles.org' ||
      h.endsWith('.tmpfiles.org') ||
      h === 'litterbox.catbox.moe' ||
      h === '0x0.st' ||
      h === 'file.io' ||
      h === 'transfer.sh',
    provider: 'Temporary File Host',
    reason: 'This service deletes uploaded files automatically after a short retention window.',
  },
];

const PERMANENT_HOST_LABELS: Array<{ match: (h: string) => boolean; name: string }> = [
  { match: (h) => h.endsWith('.public.blob.vercel-storage.com'), name: 'Vercel Blob' },
  { match: (h) => h === 'res.cloudinary.com', name: 'Cloudinary' },
  { match: (h) => h === 'i.postimg.cc', name: 'Postimages' },
  { match: (h) => h === 'i.ibb.co' || h === 'i.ibb.co.com', name: 'ImgBB' },
  { match: (h) => h === 'raw.githubusercontent.com' || h === 'cdn.jsdelivr.net', name: 'GitHub / jsDelivr' },
  { match: (h) => h === 'i.imgur.com', name: 'Imgur Direct' },
  { match: (h) => h === 'images.ctfassets.net', name: 'Contentful' },
  { match: (h) => h === 'upload.wikimedia.org', name: 'Wikimedia' },
];

/**
 * Inspects an image URL to determine whether it is permanent, temporary/expiring,
 * session-bound (blob/data), or a non-direct HTML viewer page.
 */
export function inspectImageUrlStability(url: string | undefined | null): ImageUrlStabilityResult {
  const trimmed = (url || '').trim();
  if (!trimmed) {
    return {
      stable: true,
      isTemporary: false,
      isBlobOrData: false,
      isViewerPage: false,
      provider: '',
      severity: 'ok',
    };
  }

  const lower = trimmed.toLowerCase();
  if (/^(blob:|data:|file:|filesystem:)/.test(lower)) {
    return {
      stable: false,
      isTemporary: true,
      isBlobOrData: true,
      isViewerPage: false,
      provider: 'Local Browser Memory',
      severity: 'error',
      reason: 'Temporary browser blob/data/local file links cannot be stored permanently for visitors.',
      suggestion: 'Upload the image to a permanent host (Cloudinary, Postimages, or ImgBB) and paste its https:// direct URL.',
    };
  }

  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return {
      stable: true,
      isTemporary: false,
      isBlobOrData: false,
      isViewerPage: false,
      provider: 'Built-in Site Asset',
      severity: 'ok',
    };
  }

  if (trimmed.length > MAX_IMAGE_URL_LENGTH) {
    return {
      stable: false,
      isTemporary: false,
      isBlobOrData: false,
      isViewerPage: false,
      provider: 'Invalid',
      severity: 'error',
      reason: `URL is too long (maximum ${MAX_IMAGE_URL_LENGTH} characters).`,
    };
  }

  if (!isValidSafeUrl(trimmed)) {
    return {
      stable: false,
      isTemporary: false,
      isBlobOrData: false,
      isViewerPage: false,
      provider: 'Invalid',
      severity: 'error',
      reason: 'Enter a valid image URL starting with https://, http://, or /',
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      stable: false,
      isTemporary: false,
      isBlobOrData: false,
      isViewerPage: false,
      provider: 'Invalid',
      severity: 'error',
      reason: 'URL could not be parsed.',
    };
  }

  const host = parsed.hostname.toLowerCase();
  const pathname = parsed.pathname.toLowerCase();
  const params = parsed.searchParams;

  if (host === 'localhost' || host === '127.0.0.1' || host === '0.0.0.0') {
    return {
      stable: false,
      isTemporary: true,
      isBlobOrData: false,
      isViewerPage: false,
      provider: 'Localhost',
      severity: 'error',
      reason: 'Localhost URLs only work on your own computer and break for public visitors.',
    };
  }

  for (const rule of EXPIRING_HOST_RULES) {
    if (rule.test(host, pathname)) {
      if (host.endsWith('discord.com') && !pathname.startsWith('/attachments/')) {
        continue;
      }
      return {
        stable: false,
        isTemporary: true,
        isBlobOrData: false,
        isViewerPage: false,
        provider: rule.provider,
        severity: 'error',
        reason: rule.reason,
        suggestion: 'Save the image to Cloudinary, Postimages (i.postimg.cc), or ImgBB (i.ibb.co) for a permanent link that never expires.',
      };
    }
  }

  // Detect common expiring signed URL query signatures across cloud providers
  const hasDiscordSig = params.has('ex') && params.has('is') && params.has('hm');
  const hasMetaSig = params.has('oe') && params.has('oh');
  const hasAwsOrGcsSig =
    params.has('X-Amz-Signature') ||
    params.has('x-amz-signature') ||
    params.has('X-Amz-Expires') ||
    params.has('X-Goog-Signature') ||
    params.has('X-Goog-Expires') ||
    (params.has('Signature') && params.has('Expires')) ||
    (params.has('se') && params.has('sig'));

  if (hasDiscordSig || hasMetaSig || hasAwsOrGcsSig) {
    return {
      stable: false,
      isTemporary: true,
      isBlobOrData: false,
      isViewerPage: false,
      provider: 'Signed / Expiring URL',
      severity: 'error',
      reason: 'This URL contains temporary expiration tokens and will stop loading after a short period.',
      suggestion: 'Use a permanent public direct URL without expiration parameters (e.g., Cloudinary, Postimages, ImgBB).',
    };
  }

  // Detect common non-direct HTML viewer pages
  if (host === 'postimg.cc' && pathname.length > 1) {
    return {
      stable: false,
      isTemporary: false,
      isBlobOrData: false,
      isViewerPage: true,
      provider: 'Postimages Viewer Page',
      severity: 'error',
      reason: 'This is a Postimages webpage link, not the direct image file.',
      suggestion: 'Copy the "Direct link" from Postimages that starts with https://i.postimg.cc/...',
    };
  }
  if (host === 'ibb.co' && pathname.length > 1) {
    return {
      stable: false,
      isTemporary: false,
      isBlobOrData: false,
      isViewerPage: true,
      provider: 'ImgBB Viewer Page',
      severity: 'error',
      reason: 'This is an ImgBB webpage link, not the direct image file.',
      suggestion: 'Copy the "Direct link" from ImgBB that starts with https://i.ibb.co/...',
    };
  }
  if ((host === 'imgur.com' || host === 'www.imgur.com') && pathname.length > 1) {
    return {
      stable: false,
      isTemporary: false,
      isBlobOrData: false,
      isViewerPage: true,
      provider: 'Imgur Viewer Page',
      severity: 'error',
      reason: 'This is an Imgur webpage link, not a direct image file.',
      suggestion: 'Use the direct image URL starting with https://i.imgur.com/... ending in .jpg/.png/.webp.',
    };
  }
  if (host === 'drive.google.com' && pathname.includes('/file/d/')) {
    return {
      stable: false,
      isTemporary: false,
      isBlobOrData: false,
      isViewerPage: true,
      provider: 'Google Drive Viewer',
      severity: 'error',
      reason: 'Google Drive share links are HTML viewer pages and are unreliable for direct website images.',
      suggestion: 'Upload to Cloudinary, Postimages (i.postimg.cc), or ImgBB (i.ibb.co) instead.',
    };
  }
  if (host === 'github.com' && pathname.includes('/blob/')) {
    const rawSuggestion = trimmed
      .replace(/^https?:\/\/github\.com\//i, 'https://raw.githubusercontent.com/')
      .replace('/blob/', '/');
    return {
      stable: false,
      isTemporary: false,
      isBlobOrData: false,
      isViewerPage: true,
      provider: 'GitHub File Page',
      severity: 'error',
      reason: 'This GitHub link opens a webpage instead of the raw image file.',
      suggestion: `Use the raw image link instead: ${rawSuggestion}`,
    };
  }

  const knownPermanent = PERMANENT_HOST_LABELS.find((p) => p.match(host));
  return {
    stable: true,
    isTemporary: false,
    isBlobOrData: false,
    isViewerPage: false,
    provider: knownPermanent ? knownPermanent.name : host,
    severity: 'ok',
  };
}

/**
 * Validates an image URL for Admin saving.
 * When `legacyUnchangedUrl` matches the trimmed URL, existing legacy links remain editable
 * alongside text updates (while still surfaced as warnings in Image Health).
 */
export function validateImageUrlValue(
  url: string,
  options?: { allowLegacyUnchanged?: string }
): { valid: boolean; error?: string; stability?: ImageUrlStabilityResult } {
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
  const stability = inspectImageUrlStability(trimmed);
  if (!stability.stable) {
    const legacy = (options?.allowLegacyUnchanged || '').trim();
    if (legacy && legacy === trimmed && !stability.isBlobOrData && !stability.isViewerPage) {
      return { valid: true, stability };
    }
    const hint = stability.suggestion ? ` ${stability.suggestion}` : '';
    return {
      valid: false,
      error: `${stability.reason || 'Temporary or unsupported image URL.'}${hint}`,
      stability,
    };
  }
  return { valid: true, stability };
}

/**
 * Verifies in the browser whether an image URL actually loads as an image without failing.
 * Uses Image() probe (works cross-origin even when fetch() is blocked by CORS).
 */
export function verifyImageUrlReachable(
  url: string,
  timeoutMs = 8000
): Promise<{ reachable: boolean; width?: number; height?: number; error?: string }> {
  const trimmed = (url || '').trim();
  if (!trimmed) return Promise.resolve({ reachable: false, error: 'Empty URL' });
  if (typeof Image === 'undefined') return Promise.resolve({ reachable: true });

  return new Promise((resolve) => {
    const img = new Image();
    let settled = false;
    const finish = (result: { reachable: boolean; width?: number; height?: number; error?: string }) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      img.onload = null;
      img.onerror = null;
      resolve(result);
    };
    const timer = window.setTimeout(() => {
      finish({ reachable: false, error: 'Timed out while loading image.' });
    }, timeoutMs);
    img.referrerPolicy = 'no-referrer';
    img.onload = () => finish({ reachable: true, width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => finish({ reachable: false, error: 'Image failed to load (404, expired, or blocked).' });
    img.src = trimmed;
  });
}

export function findInvalidImageUrlError(
  items: ImageUrlEntry[],
  fieldLabel = 'Images',
  legacyAllowedUrls?: Set<string>
): string | null {
  for (let i = 0; i < items.length; i++) {
    const trimmed = (items[i].url || '').trim();
    const allowLegacy = legacyAllowedUrls && legacyAllowedUrls.has(trimmed) ? trimmed : undefined;
    const check = validateImageUrlValue(items[i].url, { allowLegacyUnchanged: allowLegacy });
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
    .map((item): MediaImageItem => {
      const out: MediaImageItem = {
        url: (item.url || '').trim(),
        caption: (item.caption || '').trim().slice(0, 200),
      };
      if (typeof item.pathname === 'string' && item.pathname.trim()) {
        out.pathname = item.pathname.trim().slice(0, 300);
      }
      if (typeof item.title === 'string' && item.title.trim()) {
        out.title = item.title.trim().slice(0, 120);
      }
      if (typeof item.alt === 'string' && item.alt.trim()) {
        out.alt = item.alt.trim().slice(0, 180);
      }
      if (typeof item.size === 'number' && Number.isFinite(item.size) && item.size > 0) {
        out.size = Math.round(item.size);
      }
      if (typeof item.contentType === 'string' && item.contentType.trim()) {
        out.contentType = item.contentType.trim().slice(0, 60);
      }
      return out;
    })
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
    .map((item, idx): GalleryAlbumPhoto => {
      const photo: GalleryAlbumPhoto = {
        id: item.id || `photo-${Date.now()}-${idx}`,
        url: item.url.trim(),
        captionEn: (item.captionEn || '').trim().slice(0, 200),
        captionBn: (item.captionBn || '').trim().slice(0, 240),
        orderIndex: idx + 1,
      };
      if (typeof item.pathname === 'string' && item.pathname.trim()) {
        photo.pathname = item.pathname.trim().slice(0, 300);
      }
      if (typeof item.title === 'string' && item.title.trim()) {
        photo.title = item.title.trim().slice(0, 120);
      }
      if (typeof item.alt === 'string' && item.alt.trim()) {
        photo.alt = item.alt.trim().slice(0, 180);
      }
      if (typeof item.size === 'number' && Number.isFinite(item.size) && item.size > 0) {
        photo.size = Math.round(item.size);
      }
      if (typeof item.contentType === 'string' && item.contentType.trim()) {
        photo.contentType = item.contentType.trim().slice(0, 60);
      }
      return photo;
    });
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
