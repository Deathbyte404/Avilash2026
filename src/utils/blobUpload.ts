export const ALLOWED_BLOB_FOLDERS = [
  'images/home',
  'images/about',
  'images/team',
  'images/departments',
  'images/gallery',
  'images/articles',
  'images/events',
  'images/achievements',
  'images/notices',
  'images/official-things',
  'images/videos',
] as const;

export type BlobUploadFolder = (typeof ALLOWED_BLOB_FOLDERS)[number];

export const ALLOWED_IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
] as const;

export const ALLOWED_IMAGE_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp'] as const;

export const MAX_IMAGE_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB per image

export const VERCEL_HOBBY_LIMITS = {
  storageBytes: 1 * 1024 * 1024 * 1024, // 1 GB Blob storage
  fastOriginTransferBytes: 10 * 1024 * 1024 * 1024, // 10 GB Fast Origin Transfer (separate from CDN)
  fastDataTransferBytes: 100 * 1024 * 1024 * 1024, // 100 GB Fast Data Transfer
} as const;

export function normalizeImageMimeType(rawMime: string | undefined | null, fileName?: string): string {
  const mime = (rawMime || '').trim().toLowerCase();
  if (mime === 'image/jpg' || mime === 'image/pjpeg') return 'image/jpeg';
  if (ALLOWED_IMAGE_MIME_TYPES.includes(mime as (typeof ALLOWED_IMAGE_MIME_TYPES)[number])) {
    return mime;
  }
  const lowerName = (fileName || '').trim().toLowerCase();
  if (lowerName.endsWith('.jpg') || lowerName.endsWith('.jpeg')) return 'image/jpeg';
  if (lowerName.endsWith('.png')) return 'image/png';
  if (lowerName.endsWith('.webp')) return 'image/webp';
  return mime;
}

export function getExtensionForMime(mimeType: string): string {
  switch (mimeType) {
    case 'image/png':
      return '.png';
    case 'image/webp':
      return '.webp';
    case 'image/jpeg':
    default:
      return '.jpg';
  }
}

export function isAllowedBlobFolder(folder: string): folder is BlobUploadFolder {
  return (ALLOWED_BLOB_FOLDERS as readonly string[]).includes(folder);
}

export interface FileValidationResult {
  valid: boolean;
  error?: string;
  normalizedMime?: string;
}

export function validateImageFileForUpload(file: {
  name: string;
  type: string;
  size: number;
}): FileValidationResult {
  if (!file || typeof file.name !== 'string') {
    return { valid: false, error: 'Invalid file selected.' };
  }
  const normalizedMime = normalizeImageMimeType(file.type, file.name);
  if (
    !ALLOWED_IMAGE_MIME_TYPES.includes(
      normalizedMime as (typeof ALLOWED_IMAGE_MIME_TYPES)[number]
    )
  ) {
    return {
      valid: false,
      error: `"${file.name}" is not a supported image format. Upload JPG, JPEG, PNG, or WebP files only.`,
    };
  }
  const lowerName = file.name.toLowerCase();
  const hasAllowedExt = ALLOWED_IMAGE_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
  if (file.name.includes('.') && !hasAllowedExt) {
    return {
      valid: false,
      error: `"${file.name}" has an unsupported file extension. Use .jpg, .jpeg, .png, or .webp.`,
    };
  }
  if (!Number.isFinite(file.size) || file.size <= 0) {
    return { valid: false, error: `"${file.name}" appears to be empty.` };
  }
  if (file.size > MAX_IMAGE_UPLOAD_BYTES) {
    return {
      valid: false,
      error: `"${file.name}" is ${formatBytes(file.size)}. Maximum allowed size is ${formatBytes(MAX_IMAGE_UPLOAD_BYTES)} per image.`,
    };
  }
  return { valid: true, normalizedMime };
}

export function sanitizeBlobFilename(rawName: string, mimeType = 'image/jpeg'): string {
  const baseName = rawName.split(/[\\/]/).pop() || 'image';
  const dotIdx = baseName.lastIndexOf('.');
  const stemRaw = dotIdx > 0 ? baseName.slice(0, dotIdx) : baseName;
  const extRaw = dotIdx > 0 ? baseName.slice(dotIdx).toLowerCase() : '';

  const cleanStem = stemRaw
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60) || 'avilash-image';

  const safeExt = (ALLOWED_IMAGE_EXTENSIONS as readonly string[]).includes(extRaw)
    ? extRaw === '.jpeg'
      ? '.jpg'
      : extRaw
    : getExtensionForMime(mimeType);

  return `${cleanStem}${safeExt}`;
}

export function buildBlobPathname(
  folder: BlobUploadFolder,
  originalFileName: string,
  mimeType = 'image/jpeg',
  uniqueTag?: string
): string {
  if (!isAllowedBlobFolder(folder)) {
    throw new Error(`Unsupported upload folder: ${folder}`);
  }
  const safeName = sanitizeBlobFilename(originalFileName, mimeType);
  const dotIdx = safeName.lastIndexOf('.');
  const stem = dotIdx > 0 ? safeName.slice(0, dotIdx) : safeName;
  const ext = dotIdx > 0 ? safeName.slice(dotIdx) : getExtensionForMime(mimeType);
  const tag = (uniqueTag || `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`)
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '');
  return `${folder}/${stem}-${tag}${ext}`;
}

export function isValidBlobPathname(pathname: string | undefined | null): boolean {
  const trimmed = (pathname || '').trim();
  if (!trimmed || trimmed.includes('..') || trimmed.includes('\\') || trimmed.startsWith('/')) {
    return false;
  }
  const slashIdx = trimmed.lastIndexOf('/');
  if (slashIdx <= 0) return false;
  const folder = trimmed.slice(0, slashIdx);
  const filename = trimmed.slice(slashIdx + 1);
  if (!isAllowedBlobFolder(folder)) return false;
  if (!/^[a-zA-Z0-9._-]+$/.test(filename)) return false;
  const lower = filename.toLowerCase();
  return ALLOWED_IMAGE_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

export function isVercelBlobUrl(url: string | undefined | null): boolean {
  const trimmed = (url || '').trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    return host.endsWith('.public.blob.vercel-storage.com');
  } catch {
    return false;
  }
}

export function extractBlobPathnameFromUrl(url: string | undefined | null): string {
  if (!isVercelBlobUrl(url)) return '';
  try {
    const parsed = new URL((url || '').trim());
    const cleaned = decodeURIComponent(parsed.pathname).replace(/^\/+/, '');
    return isValidBlobPathname(cleaned) ? cleaned : '';
  } catch {
    return '';
  }
}

export function mapCollectionToBlobFolder(collectionName: string): BlobUploadFolder {
  switch (collectionName) {
    case 'home':
      return 'images/home';
    case 'about':
      return 'images/about';
    case 'team':
      return 'images/team';
    case 'departments':
      return 'images/departments';
    case 'gallery':
    case 'galleryAlbums':
      return 'images/gallery';
    case 'articles':
      return 'images/articles';
    case 'events':
      return 'images/events';
    case 'achievements':
      return 'images/achievements';
    case 'notices':
      return 'images/notices';
    case 'officialThings':
      return 'images/official-things';
    case 'videos':
      return 'images/videos';
    default:
      return 'images/home';
  }
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const idx = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  const val = bytes / Math.pow(1024, idx);
  return `${val >= 100 || idx === 0 ? val.toFixed(0) : val.toFixed(val >= 10 ? 1 : 2)} ${units[idx]}`;
}

export type QuotaSeverity = 'healthy' | 'warning' | 'critical' | 'exceeded';

export interface StorageQuotaState {
  usedBytes: number;
  limitBytes: number;
  percentUsed: number;
  remainingBytes: number;
  severity: QuotaSeverity;
  message?: string;
}

export function getStorageQuotaState(
  usedBytes: number,
  limitBytes = VERCEL_HOBBY_LIMITS.storageBytes
): StorageQuotaState {
  const safeUsed = Math.max(0, Number.isFinite(usedBytes) ? usedBytes : 0);
  const safeLimit = Math.max(1, limitBytes);
  const percentUsed = Math.min(100, (safeUsed / safeLimit) * 100);
  const remainingBytes = Math.max(0, safeLimit - safeUsed);

  if (safeUsed >= safeLimit) {
    return {
      usedBytes: safeUsed,
      limitBytes: safeLimit,
      percentUsed: 100,
      remainingBytes: 0,
      severity: 'exceeded',
      message:
        'Vercel Blob Hobby storage limit (1 GB) is full. Delete unused images or upgrade your Vercel plan before uploading more.',
    };
  }
  if (percentUsed >= 90) {
    return {
      usedBytes: safeUsed,
      limitBytes: safeLimit,
      percentUsed,
      remainingBytes,
      severity: 'critical',
      message: `Storage is ${percentUsed.toFixed(1)}% full (${formatBytes(remainingBytes)} remaining). Consider removing unused images.`,
    };
  }
  if (percentUsed >= 75) {
    return {
      usedBytes: safeUsed,
      limitBytes: safeLimit,
      percentUsed,
      remainingBytes,
      severity: 'warning',
      message: `Storage has passed 75% of the Hobby allowance (${formatBytes(remainingBytes)} remaining).`,
    };
  }
  return {
    usedBytes: safeUsed,
    limitBytes: safeLimit,
    percentUsed,
    remainingBytes,
    severity: 'healthy',
  };
}

/**
 * Counts how many times a URL or pathname appears across arbitrary Firestore records.
 * Used before deleting a Blob asset so shared images are never broken accidentally.
 */
export function collectImageReferenceCounts(documents: unknown[]): Map<string, number> {
  const counts = new Map<string, number>();
  const addRef = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return;
    counts.set(trimmed, (counts.get(trimmed) || 0) + 1);
  };

  const visit = (node: unknown) => {
    if (!node) return;
    if (typeof node === 'string') {
      if (isVercelBlobUrl(node) || isValidBlobPathname(node)) {
        addRef(node);
      }
      return;
    }
    if (Array.isArray(node)) {
      node.forEach(visit);
      return;
    }
    if (typeof node === 'object') {
      Object.values(node as Record<string, unknown>).forEach(visit);
    }
  };

  documents.forEach(visit);
  return counts;
}

export function findUnusedRemovedBlobRefs(
  previousCandidates: Array<{ url?: string; pathname?: string }>,
  allCurrentDocuments: unknown[]
): Array<{ url: string; pathname?: string }> {
  const refCounts = collectImageReferenceCounts(allCurrentDocuments);
  const seen = new Set<string>();
  const unused: Array<{ url: string; pathname?: string }> = [];

  for (const cand of previousCandidates) {
    const url = (cand.url || '').trim();
    const pathname = (cand.pathname || '').trim() || extractBlobPathnameFromUrl(url);
    if (!isVercelBlobUrl(url)) continue;
    const dedupeKey = pathname || url;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);

    const urlCount = refCounts.get(url) || 0;
    const pathCount = pathname ? refCounts.get(pathname) || 0 : 0;
    if (urlCount === 0 && pathCount === 0) {
      unused.push({ url, ...(pathname ? { pathname } : {}) });
    }
  }
  return unused;
}
