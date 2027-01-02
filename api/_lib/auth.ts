import type { IncomingMessage } from 'node:http';
import { createRemoteJWKSet, jwtVerify } from 'jose';

const FIREBASE_PROJECT_ID = 'gen-lang-client-0288741588';
const FIRESTORE_DATABASE_ID = 'ai-studio-44ed3068-cb26-465c-9f14-0800282e0ba5';
const PRIMARY_ADMIN_EMAIL = 'avilashest2026@avilash-admin.local';

const FIREBASE_JWKS = createRemoteJWKSet(
  new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com')
);

export const FIRESTORE_REST_BASE = `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/${FIRESTORE_DATABASE_ID}/documents`;

export interface VerifiedAdmin {
  uid: string;
  email: string;
  idToken: string;
}

export class AuthError extends Error {
  statusCode: number;
  constructor(statusCode: number, message: string) {
    super(message);
    this.statusCode = statusCode;
  }
}

function getBearerToken(req: IncomingMessage): string {
  const authHeader = req.headers.authorization || req.headers.Authorization;
  const raw = Array.isArray(authHeader) ? authHeader[0] : authHeader;
  if (!raw || typeof raw !== 'string') return '';
  const match = raw.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : '';
}

/**
 * Cryptographically verifies a Firebase ID token using Google's public JWKS
 * and confirms the caller matches the primary admin or exists in Firestore `admins/{uid}`.
 * Requires no private service-account JSON secrets on Vercel.
 */
export async function verifyAdminRequest(req: IncomingMessage): Promise<VerifiedAdmin> {
  const idToken = getBearerToken(req);
  if (!idToken) {
    throw new AuthError(401, 'Administrator sign-in is required.');
  }

  let uid = '';
  let email = '';
  try {
    const { payload } = await jwtVerify(idToken, FIREBASE_JWKS, {
      algorithms: ['RS256'],
      issuer: `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`,
      audience: FIREBASE_PROJECT_ID,
    });
    uid = typeof payload.sub === 'string' ? payload.sub : '';
    email = typeof payload.email === 'string' ? payload.email : '';
    if (!uid) {
      throw new Error('Missing token subject');
    }
  } catch {
    throw new AuthError(401, 'Your session token is invalid or expired. Please sign in again.');
  }

  if (email.toLowerCase() === PRIMARY_ADMIN_EMAIL) {
    return { uid, email, idToken };
  }

  // Verify secondary admin document in Firestore using the caller's own verified ID token
  try {
    const adminDocRes = await fetch(`${FIRESTORE_REST_BASE}/admins/${encodeURIComponent(uid)}`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${idToken}`,
      },
    });
    if (adminDocRes.ok) {
      return { uid, email, idToken };
    }
  } catch {
    throw new AuthError(503, 'Could not verify administrator permissions right now.');
  }

  throw new AuthError(403, 'You do not have administrator permission for image storage operations.');
}
