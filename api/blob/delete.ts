import type { IncomingMessage, ServerResponse } from 'node:http';
import { del } from '@vercel/blob';
import { AuthError, FIRESTORE_REST_BASE, verifyAdminRequest } from '../_lib/auth.js';
import {
  extractPathnameFromBlobUrl,
  getBlobConfigStatus,
  getBlobToken,
  isAllowedBlobUrl,
  isValidBlobPathname,
  readJsonBody,
  sendJson,
} from '../_lib/blobConfig.js';

const REFERENCED_COLLECTIONS = [
  'siteContent',
  'departments',
  'articles',
  'events',
  'galleryAlbums',
  'gallery',
  'notices',
  'team',
  'achievements',
  'officialThings',
  'videos',
];

function collectReferencedStringsFromFirestoreJson(raw: unknown, set: Set<string>): void {
  if (!raw || typeof raw !== 'object') return;
  if (Array.isArray(raw)) {
    raw.forEach((item) => collectReferencedStringsFromFirestoreJson(item, set));
    return;
  }
  const obj = raw as Record<string, unknown>;
  if (typeof obj.stringValue === 'string') {
    const val = obj.stringValue.trim();
    if (val && (isAllowedBlobUrl(val) || isValidBlobPathname(val))) {
      set.add(val);
    }
    return;
  }
  Object.values(obj).forEach((v) => collectReferencedStringsFromFirestoreJson(v, set));
}

async function fetchAllReferencedBlobStrings(idToken: string): Promise<Set<string>> {
  const referenced = new Set<string>();
  const results = await Promise.all(
    REFERENCED_COLLECTIONS.map(async (col) => {
      let pageToken = '';
      for (let page = 0; page < 10; page++) {
        const qs = new URLSearchParams({ pageSize: '300' });
        if (pageToken) qs.set('pageToken', pageToken);
        const res = await fetch(`${FIRESTORE_REST_BASE}/${col}?${qs.toString()}`, {
          method: 'GET',
          headers: { Authorization: `Bearer ${idToken}` },
        });
        if (!res.ok) {
          throw new Error(`Reference check failed for ${col} (${res.status}).`);
        }
        const json = (await res.json()) as { documents?: unknown[]; nextPageToken?: string };
        if (Array.isArray(json.documents)) {
          json.documents.forEach((doc) => collectReferencedStringsFromFirestoreJson(doc, referenced));
        }
        if (!json.nextPageToken) break;
        pageToken = json.nextPageToken;
      }
    })
  );
  void results;
  return referenced;
}

export default async function handler(
  req: IncomingMessage & { body?: unknown },
  res: ServerResponse
): Promise<void> {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    sendJson(res, 405, { error: 'Method not allowed.' });
    return;
  }

  let admin;
  try {
    admin = await verifyAdminRequest(req);
  } catch (err) {
    if (err instanceof AuthError) {
      sendJson(res, err.statusCode, { error: err.message });
      return;
    }
    sendJson(res, 401, { error: 'Unauthorized.' });
    return;
  }

  const blobStatus = getBlobConfigStatus();
  if (!blobStatus.configured || !blobStatus.validFormat) {
    sendJson(res, 503, {
      code: !blobStatus.configured ? 'BLOB_NOT_CONFIGURED' : 'BLOB_TOKEN_INVALID_FORMAT',
      error: !blobStatus.configured
        ? 'Vercel Blob storage is not configured yet.'
        : 'BLOB_READ_WRITE_TOKEN is malformed. Update it in Vercel Project Settings and redeploy.',
    });
    return;
  }

  let body: Record<string, unknown>;
  try {
    body = await readJsonBody(req);
  } catch {
    sendJson(res, 400, { error: 'Invalid JSON payload.' });
    return;
  }

  const rawItems: Array<{ url: string; pathname?: string }> = [];
  if (Array.isArray(body.items)) {
    for (const item of body.items.slice(0, 25)) {
      if (item && typeof item === 'object') {
        const rec = item as Record<string, unknown>;
        if (typeof rec.url === 'string') {
          rawItems.push({
            url: rec.url.trim(),
            pathname: typeof rec.pathname === 'string' ? rec.pathname.trim() : undefined,
          });
        }
      }
    }
  } else if (typeof body.url === 'string') {
    rawItems.push({
      url: body.url.trim(),
      pathname: typeof body.pathname === 'string' ? body.pathname.trim() : undefined,
    });
  }

  if (rawItems.length === 0) {
    sendJson(res, 400, { error: 'Provide at least one Vercel Blob URL to delete.' });
    return;
  }

  const validated: Array<{ url: string; pathname: string }> = [];
  for (const item of rawItems) {
    if (!isAllowedBlobUrl(item.url)) {
      sendJson(res, 400, { error: 'Only public Vercel Blob URLs may be deleted through this endpoint.' });
      return;
    }
    const pathname = item.pathname || extractPathnameFromBlobUrl(item.url);
    if (!pathname || !isValidBlobPathname(pathname)) {
      sendJson(res, 400, { error: 'Invalid Blob pathname.' });
      return;
    }
    validated.push({ url: item.url, pathname });
  }

  try {
    const referenced = await fetchAllReferencedBlobStrings(admin.idToken);
    const toDelete: string[] = [];
    const skippedInUse: string[] = [];

    for (const target of validated) {
      if (referenced.has(target.url) || referenced.has(target.pathname)) {
        skippedInUse.push(target.url);
      } else {
        toDelete.push(target.url);
      }
    }

    if (toDelete.length > 0) {
      await del(toDelete, { token: getBlobToken() });
    }

    sendJson(res, 200, {
      deleted: toDelete,
      skippedInUse,
    });
  } catch (err) {
    console.error('[api/blob/delete]', JSON.stringify({ stage: 'delete', ok: false }));
    const msg = err instanceof Error ? err.message : 'Failed to safely delete Blob image(s).';
    sendJson(res, 500, { error: msg });
  }
}
