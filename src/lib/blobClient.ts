import { put } from '@vercel/blob/client';
import { auth } from './firebase';
import {
  VERCEL_HOBBY_LIMITS,
  buildBlobPathname,
  isVercelBlobUrl,
  validateImageFileForUpload,
  type BlobUploadFolder,
} from '../utils/blobUpload';

export interface UploadedBlobResult {
  url: string;
  pathname: string;
  contentType: string;
  size: number;
}

export interface BlobUsageResponse {
  configured: boolean;
  totalBytes: number;
  blobCount: number;
  folders: Record<string, { count: number; bytes: number }>;
  truncated: boolean;
  limits: {
    storageBytes: number;
    fastOriginTransferBytes: number;
    fastDataTransferBytes: number;
  };
  message?: string;
  fetchedAt: string;
}

class BlobUploadApiError extends Error {
  status?: number;
  code?: string;
  constructor(message: string, status?: number, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

let sessionFailedUploads = 0;
const failureListeners = new Set<(count: number) => void>();

function recordFailedUpload() {
  sessionFailedUploads += 1;
  failureListeners.forEach((fn) => fn(sessionFailedUploads));
}

export function getSessionFailedUploadCount(): number {
  return sessionFailedUploads;
}

export function subscribeSessionFailedUploads(listener: (count: number) => void): () => void {
  failureListeners.add(listener);
  return () => {
    failureListeners.delete(listener);
  };
}

async function getAdminIdToken(): Promise<string> {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('Please sign in as an administrator before uploading images.');
  }
  try {
    return await currentUser.getIdToken();
  } catch {
    throw new Error('Could not verify your administrator session. Please sign out and sign in again.');
  }
}

export function mapBlobUploadError(err: unknown): string {
  if (err instanceof DOMException && err.name === 'AbortError') {
    return 'Upload cancelled.';
  }
  const code = err instanceof BlobUploadApiError ? err.code : undefined;
  const status = err instanceof BlobUploadApiError ? err.status : undefined;
  const raw = err instanceof Error ? err.message : String(err);

  if (/abort|cancel/i.test(raw)) return 'Upload cancelled.';
  if (code === 'BLOB_NOT_CONFIGURED' || /BLOB_NOT_CONFIGURED|not connected/i.test(raw)) {
    return 'Vercel Blob is not connected in this deployment. Add BLOB_READ_WRITE_TOKEN from your PUBLIC Vercel Blob store in Vercel Project Settings (Production) and redeploy.';
  }
  if (code === 'BLOB_TOKEN_INVALID_FORMAT' || /BLOB_TOKEN_INVALID_FORMAT|malformed/i.test(raw)) {
    return 'BLOB_READ_WRITE_TOKEN in Vercel appears malformed. Copy the exact vercel_blob_rw_... token without quotes or spaces, save it for Production, and redeploy.';
  }
  if (code === 'ENDPOINT_UNAVAILABLE' || /unexpected token|not valid json/i.test(raw)) {
    return 'Upload API endpoint (/api/blob/upload) is unavailable in this environment. Deploy to Vercel (or run via vercel dev) to enable live uploads.';
  }
  if (status === 401 || code === 'UNAUTHORIZED' || /sign-in|session.*expired|invalid.*session/i.test(raw)) {
    return raw || 'Your administrator session expired. Sign in again to upload images.';
  }
  if (status === 403 || code === 'FORBIDDEN' || /do not have.*permission/i.test(raw)) {
    return raw || 'You do not have permission to upload images.';
  }
  if (code === 'TOKEN_GENERATION_FAILED' || code === 'EMPTY_CLIENT_TOKEN') {
    return raw;
  }
  if (/413|too large|maximum allowed size|maximumSizeInBytes/i.test(raw)) {
    return 'This image exceeds the 10 MB maximum upload limit. Please compress or resize it first.';
  }
  if (/quota|storage limit|limit exceeded|suspended/i.test(raw)) {
    return 'Vercel Blob storage limit reached. Delete unused images or upgrade your Vercel plan.';
  }
  if (/content.?type|not allowed|unsupported/i.test(raw)) {
    return 'Unsupported image format. Upload JPG, JPEG, PNG, or WebP images only.';
  }
  return raw || 'Image upload failed. Please try again.';
}

async function requestBlobClientToken(params: {
  pathname: string;
  idToken: string;
  abortSignal?: AbortSignal;
}): Promise<string> {
  const { pathname, idToken, abortSignal } = params;

  const res = await fetch('/api/blob/upload', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify({
      type: 'blob.generate-client-token',
      payload: {
        pathname,
        clientPayload: null,
        multipart: false,
      },
    }),
    signal: abortSignal,
  });

  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new BlobUploadApiError(
      'Upload API endpoint (/api/blob/upload) is unavailable in this environment. Deploy to Vercel (or run via vercel dev) to enable live uploads.',
      res.status,
      'ENDPOINT_UNAVAILABLE'
    );
  }

  let data: { clientToken?: unknown; error?: unknown; code?: unknown } = {};
  try {
    data = (await res.json()) as { clientToken?: unknown; error?: unknown; code?: unknown };
  } catch {
    throw new BlobUploadApiError(
      'Upload API returned an unreadable response. Check your Vercel function logs for /api/blob/upload.',
      res.status,
      'INVALID_API_RESPONSE'
    );
  }

  if (!res.ok) {
    const serverMessage =
      typeof data.error === 'string' && data.error.trim()
        ? data.error.trim()
        : `Upload authorization failed (HTTP ${res.status}).`;
    const serverCode = typeof data.code === 'string' ? data.code : undefined;
    throw new BlobUploadApiError(serverMessage, res.status, serverCode);
  }

  const clientToken = typeof data.clientToken === 'string' ? data.clientToken.trim() : '';
  if (!clientToken || !clientToken.startsWith('vercel_blob_client_')) {
    throw new BlobUploadApiError(
      'Server returned an invalid Vercel Blob client upload token. Check BLOB_READ_WRITE_TOKEN in Vercel Project Settings and redeploy.',
      500,
      'EMPTY_CLIENT_TOKEN'
    );
  }

  return clientToken;
}

/**
 * Uploads an image directly from the browser to a PUBLIC Vercel Blob store
 * using an admin-authenticated client token from `/api/blob/upload`.
 * Uses direct token fetch + official `@vercel/blob/client` `put()` so exact server
 * errors (503/401/403/400) are preserved instead of masked by a generic error string.
 * Never persists local `blob:` URLs — only resolves when Vercel returns the permanent URL + pathname.
 */
export async function uploadImageToVercelBlob(params: {
  file: File;
  folder: BlobUploadFolder;
  onProgress?: (percentage: number) => void;
  abortSignal?: AbortSignal;
}): Promise<UploadedBlobResult> {
  const { file, folder, onProgress, abortSignal } = params;

  const validation = validateImageFileForUpload(file);
  if (!validation.valid || !validation.normalizedMime) {
    recordFailedUpload();
    throw new Error(validation.error || 'Invalid image file.');
  }

  let idToken: string;
  try {
    idToken = await getAdminIdToken();
  } catch (err) {
    recordFailedUpload();
    throw err;
  }

  const pathname = buildBlobPathname(folder, file.name, validation.normalizedMime);

  try {
    const clientToken = await requestBlobClientToken({
      pathname,
      idToken,
      abortSignal,
    });

    const result = await put(pathname, file, {
      access: 'public',
      token: clientToken,
      contentType: validation.normalizedMime,
      multipart: false,
      abortSignal,
      onUploadProgress: (progress) => {
        if (onProgress && Number.isFinite(progress.percentage)) {
          onProgress(Math.max(0, Math.min(100, Math.round(progress.percentage))));
        }
      },
    });

    if (!result?.url || !isVercelBlobUrl(result.url) || !result.pathname) {
      throw new Error('Upload completed without a valid permanent Vercel Blob URL.');
    }

    return {
      url: result.url,
      pathname: result.pathname,
      contentType: result.contentType || validation.normalizedMime,
      size: file.size,
    };
  } catch (err) {
    const mapped = mapBlobUploadError(err);
    if (mapped !== 'Upload cancelled.') {
      recordFailedUpload();
    }
    throw new Error(mapped);
  }
}

/**
 * Safely deletes orphaned Vercel Blob files AFTER the Firestore update/delete has already succeeded.
 * The server independently re-checks all Firestore collections to prevent breaking any shared image.
 */
export async function safelyDeleteUnusedBlobs(
  items: Array<{ url?: string; pathname?: string }>
): Promise<{ deleted: string[]; skippedInUse: string[]; warning?: string }> {
  const candidates = items
    .map((item) => ({
      url: (item.url || '').trim(),
      ...(item.pathname?.trim() ? { pathname: item.pathname.trim() } : {}),
    }))
    .filter((item) => isVercelBlobUrl(item.url));

  if (candidates.length === 0) {
    return { deleted: [], skippedInUse: [] };
  }

  try {
    const idToken = await getAdminIdToken();
    const res = await fetch('/api/blob/delete', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({ items: candidates.slice(0, 25) }),
    });

    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return {
        deleted: [],
        skippedInUse: [],
        warning: 'Old Blob cleanup endpoint is unavailable in this environment.',
      };
    }
    const data = (await res.json()) as {
      deleted?: string[];
      skippedInUse?: string[];
      error?: string;
    };
    if (!res.ok) {
      return {
        deleted: [],
        skippedInUse: [],
        warning: data.error || 'Could not clean up previous image file.',
      };
    }
    return {
      deleted: Array.isArray(data.deleted) ? data.deleted : [],
      skippedInUse: Array.isArray(data.skippedInUse) ? data.skippedInUse : [],
    };
  } catch (err) {
    return {
      deleted: [],
      skippedInUse: [],
      warning: err instanceof Error ? err.message : 'Old image cleanup skipped.',
    };
  }
}

export async function fetchBlobStorageUsage(): Promise<BlobUsageResponse> {
  const fallback: BlobUsageResponse = {
    configured: false,
    totalBytes: 0,
    blobCount: 0,
    folders: {},
    truncated: false,
    limits: {
      storageBytes: VERCEL_HOBBY_LIMITS.storageBytes,
      fastOriginTransferBytes: VERCEL_HOBBY_LIMITS.fastOriginTransferBytes,
      fastDataTransferBytes: VERCEL_HOBBY_LIMITS.fastDataTransferBytes,
    },
    fetchedAt: new Date().toISOString(),
  };

  const idToken = await getAdminIdToken();
  const res = await fetch('/api/blob/usage', {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${idToken}`,
    },
  });

  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    return {
      ...fallback,
      message:
        'Live Vercel Blob API (/api/blob/usage) is only active when deployed on Vercel (or run via vercel dev). Existing images remain safe and visible.',
    };
  }

  const data = (await res.json()) as Partial<BlobUsageResponse> & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || 'Could not load Vercel Blob storage usage.');
  }

  return {
    configured: Boolean(data.configured),
    totalBytes: Number(data.totalBytes) || 0,
    blobCount: Number(data.blobCount) || 0,
    folders: data.folders || {},
    truncated: Boolean(data.truncated),
    limits: data.limits || fallback.limits,
    message: data.message,
    fetchedAt: data.fetchedAt || new Date().toISOString(),
  };
}
