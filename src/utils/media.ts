import type { MediaImageItem, MediaVideoItem } from '../types';

export const HERO_CACHE_STORAGE_KEY = 'avilash_hero_cache_v1';
export const DEFAULT_HERO_SLIDE_DURATION_SEC = 3;
export const DEFAULT_MAX_MULTI_VIDEOS = 15;
export const MAX_VIDEO_URL_LENGTH = 1000;

export interface VideoUrlEntry {
  id: string;
  url: string;
  titleEn: string;
  titleBn: string;
  descriptionEn: string;
  descriptionBn: string;
  thumbnailUrl: string;
  published: boolean;
}

export interface HeroCachePayload {
  heroImageUrl: string;
  heroImages: MediaImageItem[];
  heroSlideshowEnabled: boolean;
  heroSlideDurationSec: number;
}

export type ParsedMediaSource =
  | { kind: 'youtube'; src: string; embedUrl: string; videoId: string }
  | { kind: 'vimeo'; src: string; embedUrl: string; videoId: string }
  | { kind: 'drive'; src: string; embedUrl: string; fileId: string }
  | { kind: 'video'; src: string }
  | { kind: 'audio'; src: string }
  | { kind: 'external'; src: string }
  | { kind: 'invalid'; src: '' };

/**
 * Returns true only for safe http/https URLs (blocks javascript:, data:, vbscript:).
 */
export function isSafeHttpUrl(raw: string | undefined | null): boolean {
  const trimmed = (raw || '').trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Returns true for safe absolute http(s) URLs or root-relative local asset paths.
 */
export function isSafeDisplayImageUrl(raw: string | undefined | null): boolean {
  const trimmed = (raw || '').trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return true;
  return isSafeHttpUrl(trimmed);
}

/**
 * Extracts a YouTube 11-char video ID from standard watch, share, embed, shorts, or live URLs.
 */
export function extractYouTubeVideoId(raw: string): string | null {
  if (!isSafeHttpUrl(raw)) return null;
  try {
    const u = new URL(raw.trim());
    const host = u.hostname.replace(/^www\./, '').toLowerCase();
    let candidate = '';

    if (host === 'youtu.be') {
      candidate = u.pathname.replace(/^\/+/, '').split('/')[0] || '';
    } else if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
      if (u.pathname === '/watch') {
        candidate = u.searchParams.get('v') || '';
      } else if (
        u.pathname.startsWith('/embed/') ||
        u.pathname.startsWith('/shorts/') ||
        u.pathname.startsWith('/live/')
      ) {
        candidate = u.pathname.split('/')[2] || '';
      }
    }

    return /^[a-zA-Z0-9_-]{11}$/.test(candidate) ? candidate : null;
  } catch {
    return null;
  }
}

/**
 * Extracts a Vimeo numeric video ID.
 */
export function extractVimeoVideoId(raw: string): string | null {
  if (!isSafeHttpUrl(raw)) return null;
  try {
    const u = new URL(raw.trim());
    const host = u.hostname.replace(/^www\./, '').toLowerCase();
    if (host === 'vimeo.com') {
      const m = u.pathname.match(/^\/([0-9]{5,12})/);
      return m ? m[1] : null;
    }
    if (host === 'player.vimeo.com') {
      const m = u.pathname.match(/^\/video\/([0-9]{5,12})/);
      return m ? m[1] : null;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Extracts a Google Drive file ID from common share links for optional embed preview.
 */
export function extractGoogleDriveFileId(raw: string): string | null {
  if (!isSafeHttpUrl(raw)) return null;
  try {
    const u = new URL(raw.trim());
    const host = u.hostname.replace(/^www\./, '').toLowerCase();
    if (host !== 'drive.google.com') return null;
    const matchPath = u.pathname.match(/\/file\/d\/([a-zA-Z0-9_-]{10,})/);
    if (matchPath) return matchPath[1];
    const idParam = u.searchParams.get('id');
    return idParam && /^[a-zA-Z0-9_-]{10,}$/.test(idParam) ? idParam : null;
  } catch {
    return null;
  }
}

/**
 * Resolves a video URL into a safe player representation without allowing unsafe schemes.
 * Embeds never autoplay with sound.
 */
export function parseVideoSource(raw: string | undefined | null): ParsedMediaSource {
  const trimmed = (raw || '').trim();
  if (!trimmed || !isSafeHttpUrl(trimmed)) {
    return { kind: 'invalid', src: '' };
  }

  const ytId = extractYouTubeVideoId(trimmed);
  if (ytId) {
    return {
      kind: 'youtube',
      src: trimmed,
      embedUrl: `https://www.youtube-nocookie.com/embed/${ytId}?rel=0&modestbranding=1`,
      videoId: ytId,
    };
  }

  const vimeoId = extractVimeoVideoId(trimmed);
  if (vimeoId) {
    return {
      kind: 'vimeo',
      src: trimmed,
      embedUrl: `https://player.vimeo.com/video/${vimeoId}`,
      videoId: vimeoId,
    };
  }

  const driveId = extractGoogleDriveFileId(trimmed);
  if (driveId) {
    return {
      kind: 'drive',
      src: trimmed,
      embedUrl: `https://drive.google.com/file/d/${driveId}/preview`,
      fileId: driveId,
    };
  }

  const pathOnly = trimmed.split('?')[0].split('#')[0].toLowerCase();
  if (/\.(mp4|webm|ogg|mov|m4v)$/.test(pathOnly)) {
    return { kind: 'video', src: trimmed };
  }

  return { kind: 'external', src: trimmed };
}

/**
 * Resolves an audio URL for Official Things (direct MP3/WAV/OGG/M4A or YouTube/Drive/external).
 */
export function parseAudioSource(raw: string | undefined | null): ParsedMediaSource {
  const trimmed = (raw || '').trim();
  if (!trimmed || !isSafeHttpUrl(trimmed)) {
    return { kind: 'invalid', src: '' };
  }

  const pathOnly = trimmed.split('?')[0].split('#')[0].toLowerCase();
  if (/\.(mp3|wav|ogg|m4a|aac|flac|opus)$/.test(pathOnly)) {
    return { kind: 'audio', src: trimmed };
  }

  const ytId = extractYouTubeVideoId(trimmed);
  if (ytId) {
    return {
      kind: 'youtube',
      src: trimmed,
      embedUrl: `https://www.youtube-nocookie.com/embed/${ytId}?rel=0&modestbranding=1`,
      videoId: ytId,
    };
  }

  const driveId = extractGoogleDriveFileId(trimmed);
  if (driveId) {
    return {
      kind: 'drive',
      src: trimmed,
      embedUrl: `https://drive.google.com/file/d/${driveId}/preview`,
      fileId: driveId,
    };
  }

  return { kind: 'external', src: trimmed };
}

/**
 * Returns a YouTube thumbnail URL for a valid YouTube link, or empty string otherwise.
 */
export function getYouTubeThumbnailUrl(raw: string | undefined | null): string {
  const id = extractYouTubeVideoId(raw || '');
  return id ? `https://img.youtube.com/vi/${id}/hqdefault.jpg` : '';
}

/**
 * Clamps hero slideshow duration safely between 2 and 15 seconds (defaults to 3 seconds).
 */
export function clampHeroSlideDuration(value: unknown): number {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return DEFAULT_HERO_SLIDE_DURATION_SEC;
  return Math.min(15, Math.max(2, Math.round(n * 10) / 10));
}

/**
 * Builds the deduplicated ordered list of hero background slides from admin-configured URLs.
 * Never injects an AI-generated default image.
 */
export function buildHeroSlides(
  primaryUrl: string | undefined | null,
  extraImages: MediaImageItem[] | undefined | null
): Array<{ url: string; caption?: string }> {
  const result: Array<{ url: string; caption?: string }> = [];
  const seen = new Set<string>();

  const pushSlide = (url: string | undefined, caption?: string) => {
    const clean = (url || '').trim();
    if (!clean || !isSafeDisplayImageUrl(clean) || seen.has(clean)) return;
    seen.add(clean);
    result.push({ url: clean, caption: caption?.trim() || undefined });
  };

  pushSlide(primaryUrl || '');
  if (Array.isArray(extraImages)) {
    for (const item of extraImages) {
      if (item && typeof item.url === 'string') {
        pushSlide(item.url, item.caption);
      }
    }
  }

  return result;
}

/**
 * Reads cached admin hero metadata from localStorage to prevent initial image flash on repeat loads.
 */
export function readHeroCache(): HeroCachePayload | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(HERO_CACHE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<HeroCachePayload>;
    if (!parsed || typeof parsed !== 'object') return null;

    const heroImageUrl =
      typeof parsed.heroImageUrl === 'string' && isSafeDisplayImageUrl(parsed.heroImageUrl)
        ? parsed.heroImageUrl.trim()
        : '';

    const heroImages: MediaImageItem[] = Array.isArray(parsed.heroImages)
      ? parsed.heroImages
          .filter(
            (it): it is MediaImageItem =>
              Boolean(it && typeof it.url === 'string' && isSafeDisplayImageUrl(it.url))
          )
          .slice(0, 20)
          .map((it) => ({
            url: it.url.trim(),
            ...(typeof it.caption === 'string' && it.caption.trim()
              ? { caption: it.caption.trim() }
              : {}),
          }))
      : [];

    if (!heroImageUrl && heroImages.length === 0) return null;

    return {
      heroImageUrl,
      heroImages,
      heroSlideshowEnabled: parsed.heroSlideshowEnabled !== false,
      heroSlideDurationSec: clampHeroSlideDuration(parsed.heroSlideDurationSec),
    };
  } catch {
    return null;
  }
}

/**
 * Stores only published admin hero background metadata (no PII, no secrets).
 */
export function writeHeroCache(payload: Partial<HeroCachePayload>): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    const heroImageUrl = (payload.heroImageUrl || '').trim();
    const heroImages = Array.isArray(payload.heroImages)
      ? payload.heroImages
          .filter((it) => it && typeof it.url === 'string' && isSafeDisplayImageUrl(it.url))
          .slice(0, 20)
      : [];

    if (!heroImageUrl && heroImages.length === 0) {
      window.localStorage.removeItem(HERO_CACHE_STORAGE_KEY);
      return;
    }

    const safePayload: HeroCachePayload = {
      heroImageUrl: isSafeDisplayImageUrl(heroImageUrl) ? heroImageUrl : '',
      heroImages,
      heroSlideshowEnabled: payload.heroSlideshowEnabled !== false,
      heroSlideDurationSec: clampHeroSlideDuration(payload.heroSlideDurationSec),
    };
    window.localStorage.setItem(HERO_CACHE_STORAGE_KEY, JSON.stringify(safePayload));
  } catch {
    // ignore storage quota errors
  }
}

/**
 * Clears any stale cached hero metadata from localStorage.
 */
export function clearHeroCache(): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.removeItem(HERO_CACHE_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

/**
 * Maintains a single dynamic `<link rel="preload" as="image">` tag in document.head
 * for the primary hero image without leaving stale preload tags behind.
 */
export function syncHeroPreloadLink(url: string | undefined | null): void {
  if (typeof document === 'undefined' || !document.head) return;
  const clean = (url || '').trim();
  const existing = document.head.querySelector('link[data-avilash-hero-preload="true"]');
  if (!clean || !isSafeDisplayImageUrl(clean)) {
    existing?.remove();
    return;
  }
  if (existing && existing.getAttribute('href') === clean) return;
  existing?.remove();
  const link = document.createElement('link');
  link.rel = 'preload';
  link.as = 'image';
  link.href = clean;
  link.setAttribute('data-avilash-hero-preload', 'true');
  link.setAttribute('fetchpriority', 'high');
  document.head.appendChild(link);
}

/**
 * Creates a blank VideoUrlEntry with a stable local key for the Admin multi-video editor.
 */
export function createEmptyVideoEntry(seed?: number): VideoUrlEntry {
  const uniq = `${Date.now()}-${seed ?? Math.random().toString(36).slice(2, 8)}`;
  return {
    id: `vid-${uniq}`,
    url: '',
    titleEn: '',
    titleBn: '',
    descriptionEn: '',
    descriptionBn: '',
    thumbnailUrl: '',
    published: true,
  };
}

/**
 * Normalizes raw Firestore `videos` list items into editable form entries.
 */
export function normalizeVideoEntries(raw: unknown): VideoUrlEntry[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .slice(0, DEFAULT_MAX_MULTI_VIDEOS)
    .map((item, idx) => ({
      id: typeof item.id === 'string' && item.id.trim() ? item.id.trim() : `vid-init-${idx}`,
      url: typeof item.url === 'string' ? item.url : '',
      titleEn: typeof item.titleEn === 'string' ? item.titleEn : '',
      titleBn: typeof item.titleBn === 'string' ? item.titleBn : '',
      descriptionEn: typeof item.descriptionEn === 'string' ? item.descriptionEn : '',
      descriptionBn: typeof item.descriptionBn === 'string' ? item.descriptionBn : '',
      thumbnailUrl: typeof item.thumbnailUrl === 'string' ? item.thumbnailUrl : '',
      published: item.published !== false,
    }));
}

/**
 * Validates optional video entries before saving to Firestore.
 * Returns a user-facing error message or null when all entered entries are valid.
 */
export function findInvalidVideoUrlError(entries: VideoUrlEntry[], sectionLabel: string): string | null {
  for (let i = 0; i < entries.length; i++) {
    const entry = entries[i];
    const url = (entry.url || '').trim();
    const thumb = (entry.thumbnailUrl || '').trim();
    if (!url) continue;
    if (url.length > MAX_VIDEO_URL_LENGTH) {
      return `${sectionLabel}: Video ${i + 1} URL is too long (max ${MAX_VIDEO_URL_LENGTH} characters).`;
    }
    if (!isSafeHttpUrl(url)) {
      return `${sectionLabel}: Video ${i + 1} must be a valid http:// or https:// URL.`;
    }
    if (thumb && (thumb.length > 2000 || !isSafeDisplayImageUrl(thumb))) {
      return `${sectionLabel}: Video ${i + 1} thumbnail must be a valid image URL.`;
    }
    if (!entry.titleEn.trim() && !entry.titleBn.trim()) {
      return `${sectionLabel}: Please add a title for Video ${i + 1}.`;
    }
  }
  return null;
}

/**
 * Builds a clean Firestore-safe array of MediaVideoItem objects (no undefined values).
 */
export function buildMediaVideoListPayload(
  entries: unknown,
  maxItems: number = DEFAULT_MAX_MULTI_VIDEOS
): MediaVideoItem[] {
  if (!Array.isArray(entries)) return [];
  const out: MediaVideoItem[] = [];
  for (const raw of entries) {
    if (!raw || typeof raw !== 'object') continue;
    const item = raw as Partial<MediaVideoItem>;
    const url = typeof item.url === 'string' ? item.url.trim() : '';
    if (!url || url.length > MAX_VIDEO_URL_LENGTH || !isSafeHttpUrl(url)) continue;

    const titleEn = (typeof item.titleEn === 'string' ? item.titleEn.trim() : '').slice(0, 180);
    const titleBn = (typeof item.titleBn === 'string' ? item.titleBn.trim() : '').slice(0, 200);
    const descriptionEn = (typeof item.descriptionEn === 'string' ? item.descriptionEn.trim() : '').slice(0, 1000);
    const descriptionBn = (typeof item.descriptionBn === 'string' ? item.descriptionBn.trim() : '').slice(0, 1000);
    const rawThumb = typeof item.thumbnailUrl === 'string' ? item.thumbnailUrl.trim() : '';
    const thumbnailUrl = rawThumb && rawThumb.length <= 2000 && isSafeDisplayImageUrl(rawThumb) ? rawThumb : '';

    const clean: MediaVideoItem = {
      url,
      titleEn: titleEn || titleBn || 'Video',
      published: item.published !== false,
    };
    if (titleBn) clean.titleBn = titleBn;
    if (descriptionEn) clean.descriptionEn = descriptionEn;
    if (descriptionBn) clean.descriptionBn = descriptionBn;
    if (thumbnailUrl) clean.thumbnailUrl = thumbnailUrl;

    out.push(clean);
    if (out.length >= maxItems) break;
  }
  return out;
}

/**
 * Returns only published, safe, playable/linkable videos from an optional list.
 */
export function filterPublishedVideos(
  list: MediaVideoItem[] | undefined | null
): MediaVideoItem[] {
  if (!Array.isArray(list)) return [];
  return list.filter(
    (item) =>
      Boolean(item) &&
      item.published !== false &&
      typeof item.url === 'string' &&
      parseVideoSource(item.url).kind !== 'invalid'
  );
}

