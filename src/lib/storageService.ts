import {
  deleteObject,
  getDownloadURL,
  ref,
  uploadBytesResumable,
} from 'firebase/storage';
import { storage } from './firebase';
import {
  formatErrorForUser,
  sanitizeStorageFilename,
  validateUploadFile,
} from '../utils/validation';

export type StorageFolder =
  | 'gallery'
  | 'articles'
  | 'team'
  | 'departments'
  | 'events'
  | 'notices'
  | 'achievements'
  | 'homepage'
  | 'about';

export interface UploadedFileResult {
  url: string;
  storagePath: string;
  fileName: string;
  contentType: string;
  size: number;
}

export function buildStoragePath(folder: StorageFolder, originalName: string): string {
  const safeName = sanitizeStorageFilename(originalName);
  const rand = Math.random().toString(36).slice(2, 8);
  return `${folder}/${Date.now()}-${rand}-${safeName}`;
}

export async function uploadFileToStorage(
  file: File,
  folder: StorageFolder,
  options?: {
    allowPdf?: boolean;
    onProgress?: (percent: number) => void;
  }
): Promise<UploadedFileResult> {
  const check = validateUploadFile(
    { name: file.name, type: file.type, size: file.size },
    Boolean(options?.allowPdf)
  );
  if (!check.valid) {
    throw new Error(check.error || 'Invalid file.');
  }

  const storagePath = buildStoragePath(folder, file.name);
  const storageRef = ref(storage, storagePath);

  return new Promise<UploadedFileResult>((resolve, reject) => {
    const task = uploadBytesResumable(storageRef, file, {
      contentType: file.type || 'application/octet-stream',
      cacheControl: 'public,max-age=86400',
    });

    task.on(
      'state_changed',
      (snapshot) => {
        if (snapshot.totalBytes > 0) {
          const pct = Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100);
          options?.onProgress?.(pct);
        }
      },
      (error) => {
        reject(new Error(formatErrorForUser(error)));
      },
      async () => {
        try {
          const url = await getDownloadURL(task.snapshot.ref);
          options?.onProgress?.(100);
          resolve({
            url,
            storagePath,
            fileName: file.name,
            contentType: file.type,
            size: file.size,
          });
        } catch (err) {
          reject(new Error(formatErrorForUser(err)));
        }
      }
    );
  });
}

export async function deleteFileFromStorage(storagePath?: string): Promise<void> {
  if (!storagePath) return;
  try {
    await deleteObject(ref(storage, storagePath));
  } catch (err) {
    // Ignore missing object errors so removing stale metadata still succeeds.
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code || '')
        : '';
    if (code !== 'storage/object-not-found') {
      console.warn('Could not delete file from Firebase Storage:', err);
    }
  }
}
