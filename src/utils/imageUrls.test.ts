import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_IMAGE_URL_LENGTH,
  normalizeImageUrlEntries,
  addImageUrlEntry,
  updateImageUrlEntry,
  removeImageUrlEntry,
  moveImageUrlEntry,
  validateImageUrlValue,
  findInvalidImageUrlError,
  buildMediaImageListPayload,
  buildGalleryAlbumPhotosPayload,
  mergeDisplayImages,
  inspectImageUrlStability,
} from './imageUrls';

test('normalizeImageUrlEntries converts legacy string and object arrays safely', () => {
  assert.deepEqual(normalizeImageUrlEntries(null), []);
  const entries = normalizeImageUrlEntries([
    'https://example.com/1.jpg',
    { id: 'p-2', url: 'https://example.com/2.jpg', caption: 'Stage', captionEn: 'Stage EN', captionBn: 'মঞ্চ' },
    null,
  ]);
  assert.equal(entries.length, 3);
  assert.equal(entries[0].url, 'https://example.com/1.jpg');
  assert.equal(entries[1].id, 'p-2');
  assert.equal(entries[1].captionEn, 'Stage EN');
  assert.equal(entries[1].captionBn, 'মঞ্চ');
  assert.equal(entries[2].url, '');
});

test('add, update, remove, and moveImageUrlEntry handle list operations and bounds immutably', () => {
  let list = addImageUrlEntry([], 2, 'https://example.com/a.jpg');
  list = addImageUrlEntry(list, 2, 'https://example.com/b.jpg');
  // Respects maxImages cap
  const capped = addImageUrlEntry(list, 2, 'https://example.com/c.jpg');
  assert.equal(capped.length, 2);

  // Update inline
  const updated = updateImageUrlEntry(list, 0, { url: 'https://example.com/a-new.jpg', caption: 'Updated' });
  assert.equal(updated[0].url, 'https://example.com/a-new.jpg');
  assert.equal(updated[0].caption, 'Updated');
  assert.equal(list[0].url, 'https://example.com/a.jpg');

  // Move up/down and out-of-bounds no-ops
  const swapped = moveImageUrlEntry(updated, 0, 1);
  assert.equal(swapped[0].url, 'https://example.com/b.jpg');
  assert.equal(swapped[1].url, 'https://example.com/a-new.jpg');
  assert.deepEqual(moveImageUrlEntry(swapped, -1, 1), swapped);
  assert.deepEqual(moveImageUrlEntry(swapped, 0, 5), swapped);
  assert.deepEqual(moveImageUrlEntry(swapped, 1, 1), swapped);

  // Remove
  const removed = removeImageUrlEntry(swapped, 0);
  assert.equal(removed.length, 1);
  assert.equal(removed[0].url, 'https://example.com/a-new.jpg');
});

test('validateImageUrlValue and findInvalidImageUrlError allow safe URLs and reject unsafe/oversized URLs', () => {
  assert.equal(validateImageUrlValue('').valid, true);
  assert.equal(validateImageUrlValue('https://example.com/photo.jpg').valid, true);
  assert.equal(validateImageUrlValue('http://example.com/photo.png').valid, true);
  assert.equal(validateImageUrlValue('/assets/photo.jpg').valid, true);

  assert.equal(validateImageUrlValue('javascript:alert(1)').valid, false);
  assert.equal(validateImageUrlValue('//evil.example.com/img.jpg').valid, false);
  assert.equal(validateImageUrlValue(`https://example.com/${'a'.repeat(MAX_IMAGE_URL_LENGTH)}`).valid, false);

  const err = findInvalidImageUrlError(
    [
      { id: '1', url: 'https://example.com/ok.jpg' },
      { id: '2', url: 'javascript:bad()' },
    ],
    'Article Gallery'
  );
  assert.ok(err);
  assert.match(err, /Article Gallery — Image 2:/);
  assert.equal(findInvalidImageUrlError([{ id: '1', url: 'https://example.com/ok.jpg' }]), null);
});

test('buildMediaImageListPayload filters blanks and unsafe URLs and trims captions', () => {
  const payload = buildMediaImageListPayload([
    { id: '1', url: '  https://example.com/one.jpg  ', caption: '  Opening night  ' },
    { id: '2', url: '   ', caption: 'Should be skipped' },
    { id: '3', url: 'javascript:alert(1)', caption: 'Unsafe' },
    { id: '4', url: '/images/two.jpg', caption: 'x'.repeat(250) },
  ]);
  assert.equal(payload.length, 2);
  assert.equal(payload[0].url, 'https://example.com/one.jpg');
  assert.equal(payload[0].caption, 'Opening night');
  assert.equal(payload[1].caption?.length, 200);
});

test('buildGalleryAlbumPhotosPayload produces sequential orderIndex and clean bilingual captions', () => {
  const photos = buildGalleryAlbumPhotosPayload([
    { id: 'p1', url: 'https://example.com/1.jpg', captionEn: '  First  ', captionBn: ' প্রথম ' },
    { id: 'p2', url: '', captionEn: 'Blank skipped', captionBn: '' },
    { id: 'p3', url: '//evil.com/x.jpg', captionEn: 'Unsafe skipped', captionBn: '' },
    { id: 'p4', url: ' https://example.com/2.jpg ', captionEn: 'Second', captionBn: 'দ্বিতীয়' },
  ]);
  assert.equal(photos.length, 2);
  assert.equal(photos[0].orderIndex, 1);
  assert.equal(photos[0].captionEn, 'First');
  assert.equal(photos[0].captionBn, 'প্রথম');
  assert.equal(photos[1].orderIndex, 2);
  assert.equal(photos[1].url, 'https://example.com/2.jpg');
});

test('mergeDisplayImages preserves legacy single image and deduplicates exact URLs', () => {
  const merged = mergeDisplayImages('https://example.com/cover.jpg', [
    { url: 'https://example.com/cover.jpg', caption: 'Duplicate' },
    { url: 'https://example.com/extra1.jpg', caption: 'Extra 1' },
    { url: '  ', caption: 'Blank' },
    { url: 'https://example.com/extra2.jpg' },
  ]);
  assert.equal(merged.length, 3);
  assert.equal(merged[0].url, 'https://example.com/cover.jpg');
  assert.equal(merged[1].url, 'https://example.com/extra1.jpg');
  assert.equal(merged[1].caption, 'Extra 1');
  assert.equal(merged[2].url, 'https://example.com/extra2.jpg');
});

test('inspectImageUrlStability blocks temporary, expiring, blob, data, localhost, and viewer page URLs', () => {
  // Blocked temporary/expiring CDNs
  const discord = inspectImageUrlStability('https://media.discordapp.net/attachments/1/2/photo.png?ex=abc&is=def&hm=ghi');
  assert.equal(discord.stable, false);
  assert.equal(discord.isTemporary, true);

  const fb = inspectImageUrlStability('https://scontent.fdac1-1.fna.fbcdn.net/v/t39.30808-6/img.jpg?oe=12345&oh=abcde');
  assert.equal(fb.stable, false);
  assert.equal(fb.isTemporary, true);

  assert.equal(inspectImageUrlStability('https://scontent.cdninstagram.com/v/img.jpg').stable, false);
  assert.equal(inspectImageUrlStability('https://mmg.whatsapp.net/v/img.jpg').stable, false);
  assert.equal(inspectImageUrlStability('https://tmpfiles.org/1234/a.jpg').stable, false);
  assert.equal(inspectImageUrlStability('https://litterbox.catbox.moe/abc.png').stable, false);

  // Blocked signed S3/GCS links
  assert.equal(
    inspectImageUrlStability('https://bucket.s3.amazonaws.com/pic.jpg?X-Amz-Signature=deadbeef&X-Amz-Expires=3600').stable,
    false
  );
  assert.equal(
    inspectImageUrlStability('https://storage.googleapis.com/bucket/pic.jpg?X-Goog-Signature=abc').stable,
    false
  );

  // Blocked blob / data / localhost
  assert.equal(inspectImageUrlStability('blob:https://avilash.vercel.app/1234').stable, false);
  assert.equal(inspectImageUrlStability('data:image/png;base64,iVBORw0KGgo=').stable, false);
  assert.equal(inspectImageUrlStability('http://localhost:3000/test.jpg').stable, false);

  // Blocked viewer pages instead of direct image URLs
  assert.equal(inspectImageUrlStability('https://postimg.cc/AbCdEfG').isViewerPage, true);
  assert.equal(inspectImageUrlStability('https://ibb.co/AbCdEfG').isViewerPage, true);
  assert.equal(inspectImageUrlStability('https://imgur.com/AbCdEfG').isViewerPage, true);
  assert.equal(inspectImageUrlStability('https://drive.google.com/file/d/1abc123/view').isViewerPage, true);
  assert.equal(inspectImageUrlStability('https://github.com/user/repo/blob/main/a.jpg').isViewerPage, true);

  // Allowed permanent hosts & bundled assets
  assert.equal(inspectImageUrlStability('https://res.cloudinary.com/demo/image/upload/v1/sample.jpg').stable, true);
  assert.equal(inspectImageUrlStability('https://i.postimg.cc/xyz/photo.jpg').stable, true);
  assert.equal(inspectImageUrlStability('https://i.ibb.co/xyz/photo.png').stable, true);
  assert.equal(inspectImageUrlStability('https://raw.githubusercontent.com/org/repo/main/img.jpg').stable, true);
  assert.equal(inspectImageUrlStability('/src/assets/images/dept_music.jpg').stable, true);
});

test('validateImageUrlValue blocks new expiring links while allowing unchanged legacy links on text edits', () => {
  const legacyDiscord = 'https://media.discordapp.net/attachments/1/2/old.png?ex=111&is=222&hm=333';
  assert.equal(validateImageUrlValue(legacyDiscord).valid, false);
  assert.equal(validateImageUrlValue(legacyDiscord, { allowLegacyUnchanged: legacyDiscord }).valid, true);

  const legacySet = new Set([legacyDiscord]);
  assert.equal(
    findInvalidImageUrlError([{ id: '1', url: legacyDiscord }], 'Gallery', legacySet),
    null
  );
  assert.ok(
    findInvalidImageUrlError(
      [{ id: '1', url: 'https://media.discordapp.net/attachments/9/9/new.png?ex=9&is=9&hm=9' }],
      'Gallery',
      legacySet
    )
  );
});
