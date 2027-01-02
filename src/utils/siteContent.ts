import type { MediaImageItem, SiteContent } from '../types';
import { buildMediaVideoListPayload, DEFAULT_MAX_MULTI_VIDEOS } from './media';

const SITE_CONTENT_IMAGE_LIST_KEYS = [
  'heroImages',
  'aboutPreviewImages',
  'aboutImages',
] as const;

const SITE_CONTENT_VIDEO_LIST_KEYS = [
  'homeVideos',
  'aboutVideos',
] as const;

const SITE_CONTENT_BOOLEAN_KEYS = [
  'showFeaturedEvents',
  'showFeaturedArticles',
  'showFeaturedDepartments',
  'heroSlideshowEnabled',
  'showTeamPreview',
  'showOfficialThingsPreview',
  'showVideosPreview',
] as const;

const RESERVED_KEYS = new Set(['updatedAt', 'updatedBy', 'createdAt']);

/**
 * Removes keys whose value is `undefined` from a plain payload object so
 * Firestore `updateDoc` / `setDoc` never rejects an edit with an invalid value error.
 */
export function stripUndefinedFields<T extends Record<string, unknown>>(obj: T): Partial<T> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value !== undefined) {
      out[key] = value;
    }
  }
  return out as Partial<T>;
}

/**
 * Normalizes a SiteContent object before writing to `siteContent/main`:
 * - Removes `undefined` and `null` keys (avoiding Firestore SDK errors & rule type failures)
 * - Strips reserved timestamp/owner metadata so callers can stamp fresh values
 * - Ensures image list arrays contain clean `{ url, caption }` objects without undefined values
 * - Ensures boolean toggles remain booleans and string fields remain trimmed strings
 */
export function sanitizeSiteContentPayload(
  content: Partial<SiteContent>,
  uid: string
): Record<string, unknown> {
  const payload: Record<string, unknown> = {};
  const listKeySet = new Set<string>(SITE_CONTENT_IMAGE_LIST_KEYS);
  const videoListKeySet = new Set<string>(SITE_CONTENT_VIDEO_LIST_KEYS);
  const boolKeySet = new Set<string>(SITE_CONTENT_BOOLEAN_KEYS);

  for (const [key, value] of Object.entries(content)) {
    if (RESERVED_KEYS.has(key) || value === undefined || value === null) {
      continue;
    }

    if (videoListKeySet.has(key)) {
      payload[key] = buildMediaVideoListPayload(value, DEFAULT_MAX_MULTI_VIDEOS);
      continue;
    }

    if (listKeySet.has(key)) {
      const cleaned: MediaImageItem[] = Array.isArray(value)
        ? value
            .filter((item): item is MediaImageItem => {
              return Boolean(
                item &&
                  typeof item === 'object' &&
                  typeof (item as MediaImageItem).url === 'string' &&
                  (item as MediaImageItem).url.trim().length > 0
              );
            })
            .slice(0, 20)
            .map((item) => {
              const entry: MediaImageItem = { url: item.url.trim() };
              if (typeof item.pathname === 'string' && item.pathname.trim()) {
                entry.pathname = item.pathname.trim().slice(0, 300);
              }
              if (typeof item.title === 'string' && item.title.trim()) {
                entry.title = item.title.trim().slice(0, 120);
              }
              if (typeof item.alt === 'string' && item.alt.trim()) {
                entry.alt = item.alt.trim().slice(0, 180);
              }
              if (typeof item.caption === 'string' && item.caption.trim()) {
                entry.caption = item.caption.trim().slice(0, 200);
              }
              if (typeof item.size === 'number' && Number.isFinite(item.size) && item.size > 0) {
                entry.size = Math.round(item.size);
              }
              if (typeof item.contentType === 'string' && item.contentType.trim()) {
                entry.contentType = item.contentType.trim().slice(0, 60);
              }
              return entry;
            })
        : [];
      payload[key] = cleaned;
      continue;
    }

    if (boolKeySet.has(key)) {
      payload[key] = Boolean(value);
      continue;
    }

    if (typeof value === 'string') {
      payload[key] = key.toLowerCase().includes('url') ? value.trim() : value;
      continue;
    }

    payload[key] = value;
  }

  payload.updatedBy = uid;
  return payload;
}
