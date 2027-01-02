import type { IncomingMessage, ServerResponse } from 'node:http';
import { handleUpload, type HandleUploadBody } from '@vercel/blob/client';
import { AuthError, verifyAdminRequest } from '../_lib/auth.js';
import {
  ALLOWED_IMAGE_MIME_TYPES,
  MAX_IMAGE_UPLOAD_BYTES,
  getBlobConfigStatus,
  getBlobToken,
  isValidBlobPathname,
  readJsonBody,
  sendJson,
} from '../_lib/blobConfig.js';

function logUploadDiagnostic(details: {
  stage: string;
  statusCode: number;
  code: string;
  tokenConfigured: boolean;
  tokenValidFormat: boolean;
}): void {
  // Never log tokens, Authorization headers, or user credentials.
  console.error('[api/blob/upload]', JSON.stringify(details));
}

export default async function handler(
  req: IncomingMessage & { body?: unknown },
  res: ServerResponse
): Promise<void> {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    sendJson(res, 405, { code: 'METHOD_NOT_ALLOWED', error: 'Method not allowed.' });
    return;
  }

  try {
    await verifyAdminRequest(req);
  } catch (err) {
    const statusCode = err instanceof AuthError ? err.statusCode : 401;
    const message =
      err instanceof AuthError ? err.message : 'Administrator sign-in is required.';
    const blobStatus = getBlobConfigStatus();
    logUploadDiagnostic({
      stage: 'auth',
      statusCode,
      code: statusCode === 403 ? 'FORBIDDEN' : statusCode === 503 ? 'AUTH_UNAVAILABLE' : 'UNAUTHORIZED',
      tokenConfigured: blobStatus.configured,
      tokenValidFormat: blobStatus.validFormat,
    });
    sendJson(res, statusCode, {
      code: statusCode === 403 ? 'FORBIDDEN' : statusCode === 503 ? 'AUTH_UNAVAILABLE' : 'UNAUTHORIZED',
      error: message,
    });
    return;
  }

  const blobStatus = getBlobConfigStatus();
  if (!blobStatus.configured) {
    logUploadDiagnostic({
      stage: 'config',
      statusCode: 503,
      code: 'BLOB_NOT_CONFIGURED',
      tokenConfigured: false,
      tokenValidFormat: false,
    });
    sendJson(res, 503, {
      code: 'BLOB_NOT_CONFIGURED',
      error:
        'Vercel Blob storage is not connected in this deployment. Add BLOB_READ_WRITE_TOKEN from your PUBLIC Vercel Blob store in Vercel Project Settings (Production) and redeploy.',
    });
    return;
  }

  if (!blobStatus.validFormat) {
    logUploadDiagnostic({
      stage: 'config',
      statusCode: 503,
      code: 'BLOB_TOKEN_INVALID_FORMAT',
      tokenConfigured: true,
      tokenValidFormat: false,
    });
    sendJson(res, 503, {
      code: 'BLOB_TOKEN_INVALID_FORMAT',
      error:
        'BLOB_READ_WRITE_TOKEN in this deployment is malformed. Copy the exact read-write token (starting with vercel_blob_rw_) from your Vercel Blob store without quotes or spaces, then redeploy.',
    });
    return;
  }

  let body: HandleUploadBody;
  try {
    body = (await readJsonBody(req)) as unknown as HandleUploadBody;
  } catch {
    sendJson(res, 400, { code: 'INVALID_JSON', error: 'Invalid upload request payload.' });
    return;
  }

  if (!body || typeof body !== 'object' || !('type' in body)) {
    sendJson(res, 400, {
      code: 'MISSING_EVENT_TYPE',
      error: 'Missing Vercel Blob upload event type.',
    });
    return;
  }

  if (body.type !== 'blob.generate-client-token') {
    sendJson(res, 400, {
      code: 'UNSUPPORTED_EVENT_TYPE',
      error: 'Unsupported upload event type.',
    });
    return;
  }

  const payloadObj =
    'payload' in body && body.payload && typeof body.payload === 'object'
      ? (body.payload as { pathname?: unknown; clientPayload?: unknown; multipart?: unknown })
      : null;

  const pathname = typeof payloadObj?.pathname === 'string' ? payloadObj.pathname.trim() : '';
  if (!pathname || !isValidBlobPathname(pathname)) {
    sendJson(res, 400, {
      code: 'INVALID_PATHNAME',
      error:
        'Invalid upload destination path or unsupported file extension. Allowed formats: JPG, JPEG, PNG, WebP.',
    });
    return;
  }

  const normalizedBody: HandleUploadBody = {
    type: 'blob.generate-client-token',
    payload: {
      pathname,
      clientPayload: null,
      multipart: Boolean(payloadObj?.multipart),
    },
  };

  try {
    // Deliberately omit onUploadCompleted so Vercel does not depend on a callback URL
    // (which can fail behind Deployment Protection). Metadata is persisted directly in Firestore
    // after the browser receives the permanent Blob URL and saves the record.
    const jsonResponse = await handleUpload({
      token: getBlobToken(),
      body: normalizedBody,
      request: req,
      onBeforeGenerateToken: async (requestedPathname) => {
        if (!isValidBlobPathname(requestedPathname)) {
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
        };
      },
    });

    const clientToken =
      jsonResponse &&
      typeof jsonResponse === 'object' &&
      'clientToken' in jsonResponse &&
      typeof jsonResponse.clientToken === 'string'
        ? jsonResponse.clientToken
        : '';

    if (!clientToken || !clientToken.startsWith('vercel_blob_client_')) {
      logUploadDiagnostic({
        stage: 'token_output',
        statusCode: 500,
        code: 'EMPTY_CLIENT_TOKEN',
        tokenConfigured: true,
        tokenValidFormat: true,
      });
      sendJson(res, 500, {
        code: 'EMPTY_CLIENT_TOKEN',
        error: 'Server could not generate a valid Vercel Blob client upload token.',
      });
      return;
    }

    sendJson(res, 200, {
      type: 'blob.generate-client-token',
      clientToken,
    });
  } catch (err) {
    if (err instanceof AuthError) {
      logUploadDiagnostic({
        stage: 'token_generation',
        statusCode: err.statusCode,
        code: 'AUTH_OR_VALIDATION_ERROR',
        tokenConfigured: true,
        tokenValidFormat: true,
      });
      sendJson(res, err.statusCode, { error: err.message });
      return;
    }

    const message = err instanceof Error ? err.message : 'Upload authorization failed.';
    const isTokenIssue = /invalid.*token|not found|unauthorized|read-write/i.test(message);
    logUploadDiagnostic({
      stage: 'token_generation',
      statusCode: isTokenIssue ? 500 : 400,
      code: isTokenIssue ? 'TOKEN_GENERATION_FAILED' : 'UPLOAD_REQUEST_REJECTED',
      tokenConfigured: true,
      tokenValidFormat: true,
    });
    sendJson(res, isTokenIssue ? 500 : 400, {
      code: isTokenIssue ? 'TOKEN_GENERATION_FAILED' : 'UPLOAD_REQUEST_REJECTED',
      error: isTokenIssue
        ? 'Upload token generation failed. Verify BLOB_READ_WRITE_TOKEN in Vercel Project Settings matches your active PUBLIC Blob store, then redeploy.'
        : message,
    });
  }
}
