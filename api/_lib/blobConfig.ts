import type { IncomingMessage, ServerResponse } from 'node:http';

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

export const ALLOWED_IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const ALLOWED_IMAGE_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp'];
export const MAX_IMAGE_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

export const VERCEL_HOBBY_LIMITS = {
  storageBytes: 1 * 1024 * 1024 * 1024, // 1 GB Blob storage
  fastOriginTransferBytes: 10 * 1024 * 1024 * 1024, // 10 GB Fast Origin Transfer
  fastDataTransferBytes: 100 * 1024 * 1024 * 1024, // 100 GB Fast Data Transfer
};

export function isValidBlobPathname(pathname: string | undefined | null): boolean {
  const trimmed = (pathname || '').trim();
  if (!trimmed || trimmed.includes('..') || trimmed.includes('\\') || trimmed.startsWith('/')) {
    return false;
  }
  const slashIdx = trimmed.lastIndexOf('/');
  if (slashIdx <= 0) return false;
  const folder = trimmed.slice(0, slashIdx);
  const filename = trimmed.slice(slashIdx + 1);
  if (!(ALLOWED_BLOB_FOLDERS as readonly string[]).includes(folder)) return false;
  if (!/^[a-zA-Z0-9._-]+$/.test(filename)) return false;
  const lower = filename.toLowerCase();
  return ALLOWED_IMAGE_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

export function isAllowedBlobUrl(rawUrl: string | undefined | null): boolean {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return (
      parsed.protocol === 'https:' &&
      parsed.hostname.toLowerCase().endsWith('.public.blob.vercel-storage.com')
    );
  } catch {
    return false;
  }
}

export function extractPathnameFromBlobUrl(rawUrl: string): string {
  if (!isAllowedBlobUrl(rawUrl)) return '';
  try {
    const parsed = new URL(rawUrl.trim());
    const cleaned = decodeURIComponent(parsed.pathname).replace(/^\/+/, '');
    return isValidBlobPathname(cleaned) ? cleaned : '';
  } catch {
    return '';
  }
}

export interface BlobConfigStatus {
  configured: boolean;
  validFormat: boolean;
}

export function getBlobToken(): string {
  const raw = process.env.BLOB_READ_WRITE_TOKEN;
  return typeof raw === 'string' ? raw.trim() : '';
}

export function getBlobConfigStatus(): BlobConfigStatus {
  const token = getBlobToken();
  if (!token) {
    return { configured: false, validFormat: false };
  }
  const parts = token.split('_');
  const validFormat =
    parts.length >= 5 &&
    parts[0] === 'vercel' &&
    parts[1] === 'blob' &&
    parts[2] === 'rw' &&
    parts[3].length > 0 &&
    parts.slice(4).join('_').length > 0 &&
    !/\s/.test(token);
  return { configured: true, validFormat };
}

export function isBlobConfigured(): boolean {
  const status = getBlobConfigStatus();
  return status.configured && status.validFormat;
}

export function sendJson(res: ServerResponse, statusCode: number, payload: Record<string, unknown>): void {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.end(JSON.stringify(payload));
}

export async function readJsonBody(
  req: IncomingMessage & { body?: unknown },
  maxBytes = 256 * 1024
): Promise<Record<string, unknown>> {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
    return req.body as Record<string, unknown>;
  }
  if (typeof req.body === 'string') {
    if (!req.body.trim()) return {};
    return JSON.parse(req.body) as Record<string, unknown>;
  }
  const chunks: Buffer[] = [];
  let total = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    total += buf.length;
    if (total > maxBytes) {
      throw new Error('Request payload exceeds maximum allowed size.');
    }
    chunks.push(buf);
  }
  const text = Buffer.concat(chunks).toString('utf8').trim();
  if (!text) return {};
  return JSON.parse(text) as Record<string, unknown>;
}
