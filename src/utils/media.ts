import type { MediaImageItem } from '../types';

export const HERO_CACHE_STORAGE_KEY = 'avilash_hero_cache_v1';
export const DEFAULT_HERO_SLIDE_DURATION_SEC = 3;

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
