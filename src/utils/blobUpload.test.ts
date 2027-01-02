import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_IMAGE_UPLOAD_BYTES,
  VERCEL_HOBBY_LIMITS,
  buildBlobPathname,
  collectImageReferenceCounts,
  extractBlobPathnameFromUrl,
  findUnusedRemovedBlobRefs,
  formatBytes,
  getStorageQuotaState,
  isAllowedBlobFolder,
  isValidBlobPathname,
  isVercelBlobUrl,
  mapCollectionToBlobFolder,
  sanitizeBlobFilename,
  validateImageFileForUpload,
} from './blobUpload';

test('validateImageFileForUpload accepts valid JPG/PNG/WebP and rejects invalid types or oversized files', () => {
  assert.equal(
    validateImageFileForUpload({ name: 'photo.jpg', type: 'image/jpeg', size: 250_000 }).valid,
    true
  );
  assert.equal(
    validateImageFileForUpload({ name: 'photo.JPG', type: 'image/jpg', size: 250_000 }).normalizedMime,
    'image/jpeg'
  );
  assert.equal(
    validateImageFileForUpload({ name: 'stage.png', type: 'image/png', size: 1_500_000 }).valid,
    true
  );
  assert.equal(
    validateImageFileForUpload({ name: 'banner.webp', type: 'image/webp', size: 500_000 }).valid,
    true
  );

  // Rejects unsupported formats and sneaky extensions
  assert.equal(
    validateImageFileForUpload({ name: 'vector.svg', type: 'image/svg+xml', size: 1200 }).valid,
    false
  );
  assert.equal(
    validateImageFileForUpload({ name: 'anim.gif', type: 'image/gif', size: 1200 }).valid,
    false
  );
  assert.equal(
    validateImageFileForUpload({ name: 'script.html', type: 'image/png', size: 1200 }).valid,
    false
  );
  assert.equal(
    validateImageFileForUpload({ name: 'empty.jpg', type: 'image/jpeg', size: 0 }).valid,
    false
  );
  assert.equal(
    validateImageFileForUpload({
      name: 'huge.png',
      type: 'image/png',
      size: MAX_IMAGE_UPLOAD_BYTES + 1,
    }).valid,
    false
  );
});

test('sanitizeBlobFilename and buildBlobPathname prevent traversal and organize into allowed folders', () => {
  assert.equal(sanitizeBlobFilename('../../Evil Photo (Final)!.JPEG', 'image/jpeg'), 'evil-photo-final.jpg');
  assert.equal(sanitizeBlobFilename('অভিলাষ.png', 'image/png'), 'avilash-image.png');

  const path = buildBlobPathname('images/gallery', 'Stage Show 2026.webp', 'image/webp', 'abc123');
  assert.equal(path, 'images/gallery/stage-show-2026-abc123.webp');
  assert.equal(isValidBlobPathname(path), true);

  assert.equal(isValidBlobPathname('images/gallery/../home/test.jpg'), false);
  assert.equal(isValidBlobPathname('images/unknown/test.jpg'), false);
  assert.equal(isValidBlobPathname('/images/home/test.jpg'), false);
  assert.equal(isValidBlobPathname('images/home/shell.php'), false);
  assert.equal(isAllowedBlobFolder('images/team'), true);
  assert.equal(isAllowedBlobFolder('private/secrets'), false);
  assert.equal(mapCollectionToBlobFolder('galleryAlbums'), 'images/gallery');
  assert.equal(mapCollectionToBlobFolder('officialThings'), 'images/official-things');
});

test('isVercelBlobUrl and extractBlobPathnameFromUrl strictly match public Vercel Blob hostnames', () => {
  const validUrl = 'https://abc123def.public.blob.vercel-storage.com/images/home/hero-xyz.jpg';
  assert.equal(isVercelBlobUrl(validUrl), true);
  assert.equal(extractBlobPathnameFromUrl(validUrl), 'images/home/hero-xyz.jpg');

  assert.equal(isVercelBlobUrl('http://abc123def.public.blob.vercel-storage.com/images/home/hero.jpg'), false);
  assert.equal(isVercelBlobUrl('https://evil.example.com/public.blob.vercel-storage.com/images/home/a.jpg'), false);
  assert.equal(isVercelBlobUrl('https://media.discordapp.net/attachments/1/2/photo.png'), false);
  assert.equal(extractBlobPathnameFromUrl('https://res.cloudinary.com/demo/image.jpg'), '');
});

test('getStorageQuotaState accurately calculates Hobby plan warning thresholds', () => {
  assert.equal(formatBytes(0), '0 B');
  assert.equal(formatBytes(1024 * 1024), '1.00 MB');

  assert.equal(getStorageQuotaState(100 * 1024 * 1024).severity, 'healthy');
  assert.equal(getStorageQuotaState(Math.floor(VERCEL_HOBBY_LIMITS.storageBytes * 0.78)).severity, 'warning');
  assert.equal(getStorageQuotaState(Math.floor(VERCEL_HOBBY_LIMITS.storageBytes * 0.92)).severity, 'critical');
  assert.equal(getStorageQuotaState(VERCEL_HOBBY_LIMITS.storageBytes).severity, 'exceeded');
});

test('findUnusedRemovedBlobRefs protects shared blob references from accidental deletion', () => {
  const sharedUrl = 'https://store.public.blob.vercel-storage.com/images/home/shared-111.jpg';
  const unusedUrl = 'https://store.public.blob.vercel-storage.com/images/home/old-222.jpg';
  const externalUrl = 'https://res.cloudinary.com/demo/old.jpg';

  const currentDocs = [
    { heroImageUrl: sharedUrl },
    { images: [{ url: sharedUrl, pathname: 'images/home/shared-111.jpg' }] },
  ];

  const counts = collectImageReferenceCounts(currentDocs);
  assert.equal(counts.get(sharedUrl), 2);

  const unused = findUnusedRemovedBlobRefs(
    [
      { url: sharedUrl },
      { url: unusedUrl },
      { url: externalUrl },
    ],
    currentDocs
  );
  assert.deepEqual(unused, [
    { url: unusedUrl, pathname: 'images/home/old-222.jpg' },
  ]);
});
