import type { IncomingMessage, ServerResponse } from 'node:http';
import { list } from '@vercel/blob';
import { AuthError, verifyAdminRequest } from '../_lib/auth.js';
import {
  VERCEL_HOBBY_LIMITS,
  isBlobConfigured,
  sendJson,
} from '../_lib/blobConfig.js';

export default async function handler(
  req: IncomingMessage,
  res: ServerResponse
): Promise<void> {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    sendJson(res, 405, { error: 'Method not allowed.' });
    return;
  }

  try {
    await verifyAdminRequest(req);
  } catch (err) {
    if (err instanceof AuthError) {
      sendJson(res, err.statusCode, { error: err.message });
      return;
    }
    sendJson(res, 401, { error: 'Unauthorized.' });
    return;
  }

  if (!isBlobConfigured()) {
    sendJson(res, 200, {
      configured: false,
      totalBytes: 0,
      blobCount: 0,
      folders: {},
      truncated: false,
      limits: VERCEL_HOBBY_LIMITS,
      message:
        'BLOB_READ_WRITE_TOKEN is not configured in this environment. Connect a PUBLIC Vercel Blob store in your Vercel project settings to enable uploads and live storage usage.',
      fetchedAt: new Date().toISOString(),
    });
    return;
  }

  try {
    let cursor: string | undefined;
    let totalBytes = 0;
    let blobCount = 0;
    let truncated = false;
    const folders: Record<string, { count: number; bytes: number }> = {};

    for (let page = 0; page < 10; page++) {
      const result = await list({
        prefix: 'images/',
        limit: 1000,
        cursor,
      });

      for (const blob of result.blobs) {
        totalBytes += blob.size;
        blobCount += 1;
        const slashParts = blob.pathname.split('/');
        const folderKey = slashParts.length >= 2 ? `${slashParts[0]}/${slashParts[1]}` : 'images/other';
        if (!folders[folderKey]) {
          folders[folderKey] = { count: 0, bytes: 0 };
        }
        folders[folderKey].count += 1;
        folders[folderKey].bytes += blob.size;
      }

      if (!result.hasMore || !result.cursor) {
        truncated = false;
        break;
      }
      cursor = result.cursor;
      if (page === 9) truncated = true;
    }

    sendJson(res, 200, {
      configured: true,
      totalBytes,
      blobCount,
      folders,
      truncated,
      limits: VERCEL_HOBBY_LIMITS,
      fetchedAt: new Date().toISOString(),
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unable to fetch Vercel Blob usage.';
    sendJson(res, 500, { error: msg });
  }
}
