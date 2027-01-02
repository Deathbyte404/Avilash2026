import type { IncomingMessage, ServerResponse } from 'node:http';
import { handleUpload, type HandleUploadBody } from '@vercel/blob/client';
import { AuthError, verifyAdminRequest } from '../_lib/auth.js';
import {
  ALLOWED_IMAGE_MIME_TYPES,
  MAX_IMAGE_UPLOAD_BYTES,
  isBlobConfigured,
  isValidBlobPathname,
  readJsonBody,
  sendJson,
} from '../_lib/blobConfig.js';

export default async function handler(
  req: IncomingMessage & { body?: unknown },
  res: ServerResponse
): Promise<void> {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    sendJson(res, 405, { error: 'Method not allowed.' });
    return;
  }

  if (!isBlobConfigured()) {
    sendJson(res, 503, {
      code: 'BLOB_NOT_CONFIGURED',
      error:
        'Vercel Blob storage is not connected yet. Create a PUBLIC Blob store in Vercel and connect it to this project so BLOB_READ_WRITE_TOKEN is available.',
    });
    return;
  }

  let body: HandleUploadBody;
  try {
    body = (await readJsonBody(req)) as unknown as HandleUploadBody;
  } catch {
    sendJson(res, 400, { error: 'Invalid upload request payload.' });
    return;
  }

  if (!body || typeof body !== 'object' || !('type' in body)) {
    sendJson(res, 400, { error: 'Missing Vercel Blob upload event type.' });
    return;
  }

  try {
    const jsonResponse = await handleUpload({
      body,
      request: req,
      onBeforeGenerateToken: async (pathname) => {
        // Admin auth is enforced here so Vercel's own signed upload-completed callback continues to work.
        const admin = await verifyAdminRequest(req);

        if (!isValidBlobPathname(pathname)) {
          throw new AuthError(
            400,
            'Invalid upload destination path or unsupported file extension. Allowed formats: JPG, JPEG, PNG, WebP.'
          );
        }

        return {
          allowedContentTypes: ALLOWED_IMAGE_MIME_TYPES,
          maximumSizeInBytes: MAX_IMAGE_UPLOAD_BYTES,
          addRandomSuffix: true,
          allowOverwrite: false,
          cacheControlMaxAge: 60 * 60 * 24 * 365,
          tokenPayload: JSON.stringify({
            uid: admin.uid,
            email: admin.email || '',
          }),
        };
      },
      onUploadCompleted: async () => {
        // Metadata is persisted in Firestore only after the client receives the permanent Blob URL and saves the record.
      },
    });

    sendJson(res, 200, jsonResponse as unknown as Record<string, unknown>);
  } catch (err) {
    if (err instanceof AuthError) {
      sendJson(res, err.statusCode, { error: err.message });
      return;
    }
    const message = err instanceof Error ? err.message : 'Upload authorization failed.';
    if (/not found|token|unauthorized/i.test(message)) {
      sendJson(res, 403, { error: 'Upload token generation was rejected. Verify your Blob store connection and admin session.' });
      return;
    }
    sendJson(res, 400, { error: message });
  }
}
