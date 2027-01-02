import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildHeroSlides,
  buildMediaVideoListPayload,
  clampHeroSlideDuration,
  extractGoogleDriveFileId,
  extractVimeoVideoId,
  extractYouTubeVideoId,
  filterPublishedVideos,
  findInvalidVideoUrlError,
  getYouTubeThumbnailUrl,
  isSafeHttpUrl,
  normalizeVideoEntries,
  parseAudioSource,
  parseVideoSource,
} from './media.ts';

test('isSafeHttpUrl allows http/https and blocks unsafe schemes', () => {
  assert.equal(isSafeHttpUrl('https://example.com/song.mp3'), true);
  assert.equal(isSafeHttpUrl('http://example.com/video.mp4'), true);
  assert.equal(isSafeHttpUrl('javascript:alert(1)'), false);
  assert.equal(isSafeHttpUrl('data:text/html,<script>alert(1)</script>'), false);
  assert.equal(isSafeHttpUrl(''), false);
});

test('extractYouTubeVideoId parses watch, youtu.be, shorts, live, and embed URLs', () => {
  assert.equal(extractYouTubeVideoId('https://www.youtube.com/watch?v=dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
  assert.equal(extractYouTubeVideoId('https://youtu.be/dQw4w9WgXcQ?t=42'), 'dQw4w9WgXcQ');
  assert.equal(extractYouTubeVideoId('https://youtube.com/shorts/dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
  assert.equal(extractYouTubeVideoId('https://www.youtube.com/embed/dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
  assert.equal(extractYouTubeVideoId('https://www.youtube.com/live/dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
  assert.equal(extractYouTubeVideoId('https://example.com/not-yt'), null);
});

test('extractVimeoVideoId and extractGoogleDriveFileId parse standard URLs', () => {
  assert.equal(extractVimeoVideoId('https://vimeo.com/123456789'), '123456789');
  assert.equal(extractVimeoVideoId('https://player.vimeo.com/video/987654321'), '987654321');
  assert.equal(
    extractGoogleDriveFileId('https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQr/view?usp=sharing'),
    '1AbCdEfGhIjKlMnOpQr'
  );
  assert.equal(getYouTubeThumbnailUrl('https://youtu.be/dQw4w9WgXcQ'), 'https://img.youtube.com/vi/dQw4w9WgXcQ/hqdefault.jpg');
});

test('parseVideoSource detects YouTube, Vimeo, Drive, direct MP4, external, and invalid URLs', () => {
  const yt = parseVideoSource('https://www.youtube.com/watch?v=dQw4w9WgXcQ');
  assert.equal(yt.kind, 'youtube');
  if (yt.kind === 'youtube') {
    assert.ok(yt.embedUrl.includes('youtube-nocookie.com/embed/dQw4w9WgXcQ'));
    assert.ok(!yt.embedUrl.includes('autoplay=1'));
  }

  const mp4 = parseVideoSource('https://cdn.example.com/performance.mp4?token=123');
  assert.equal(mp4.kind, 'video');

  const ext = parseVideoSource('https://www.facebook.com/watch/?v=1234');
  assert.equal(ext.kind, 'external');

  const bad = parseVideoSource('javascript:alert(1)');
  assert.equal(bad.kind, 'invalid');
});

test('parseAudioSource detects direct audio files and embeds cleanly', () => {
  assert.equal(parseAudioSource('https://cdn.example.com/avilash-song.mp3').kind, 'audio');
  assert.equal(parseAudioSource('https://cdn.example.com/track.m4a?v=1').kind, 'audio');
  assert.equal(parseAudioSource('https://youtu.be/dQw4w9WgXcQ').kind, 'youtube');
  assert.equal(parseAudioSource('data:audio/mp3;base64,AAAA').kind, 'invalid');
});

test('clampHeroSlideDuration enforces 2-15s range and defaults to 3s', () => {
  assert.equal(clampHeroSlideDuration(undefined), 3);
  assert.equal(clampHeroSlideDuration(0), 3);
  assert.equal(clampHeroSlideDuration(1), 2);
  assert.equal(clampHeroSlideDuration(2.5), 2.5);
  assert.equal(clampHeroSlideDuration(30), 15);
});

test('buildHeroSlides orders primary first, deduplicates, and filters unsafe URLs', () => {
  const slides = buildHeroSlides('https://example.com/1.jpg', [
    { url: 'https://example.com/1.jpg', caption: 'dup' },
    { url: 'https://example.com/2.jpg', caption: 'Stage 2' },
    { url: 'javascript:alert(1)' },
    { url: '' },
    { url: 'https://example.com/3.jpg' },
  ]);
  assert.deepEqual(slides, [
    { url: 'https://example.com/1.jpg', caption: undefined },
    { url: 'https://example.com/2.jpg', caption: 'Stage 2' },
    { url: 'https://example.com/3.jpg', caption: undefined },
  ]);
});

test('normalizeVideoEntries and buildMediaVideoListPayload sanitize optional videos cleanly', () => {
  const entries = normalizeVideoEntries([
    {
      url: '  https://youtu.be/dQw4w9WgXcQ  ',
      titleEn: '  Stage Recital ',
      titleBn: 'মঞ্চ পরিবেশনা',
      descriptionEn: 'Annual program clip',
      thumbnailUrl: 'https://example.com/thumb.jpg',
      published: true,
    },
    {
      url: 'javascript:alert(1)',
      titleEn: 'Unsafe',
      published: true,
    },
    {
      url: '   ',
      titleEn: 'Empty',
      published: true,
    },
  ]);

  assert.equal(entries.length, 3);
  const built = buildMediaVideoListPayload(entries);
  assert.deepEqual(built, [
    {
      url: 'https://youtu.be/dQw4w9WgXcQ',
      titleEn: 'Stage Recital',
      titleBn: 'মঞ্চ পরিবেশনা',
      descriptionEn: 'Annual program clip',
      thumbnailUrl: 'https://example.com/thumb.jpg',
      published: true,
    },
  ]);
});

test('findInvalidVideoUrlError catches unsafe URLs, bad thumbs, and missing titles', () => {
  assert.equal(findInvalidVideoUrlError([], 'Events'), null);
  assert.ok(
    findInvalidVideoUrlError(
      normalizeVideoEntries([{ url: 'ftp://bad.example/v.mp4', titleEn: 'Bad' }]),
      'Events'
    )
  );
  assert.ok(
    findInvalidVideoUrlError(
      normalizeVideoEntries([
        { url: 'https://youtu.be/dQw4w9WgXcQ', titleEn: 'Ok', thumbnailUrl: 'javascript:x' },
      ]),
      'Events'
    )
  );
  assert.ok(
    findInvalidVideoUrlError(
      normalizeVideoEntries([{ url: 'https://youtu.be/dQw4w9WgXcQ', titleEn: '', titleBn: '' }]),
      'Events'
    )
  );
  assert.equal(
    findInvalidVideoUrlError(
      normalizeVideoEntries([{ url: 'https://youtu.be/dQw4w9WgXcQ', titleEn: 'Valid Video' }]),
      'Events'
    ),
    null
  );
});

test('filterPublishedVideos omits unpublished and invalid entries', () => {
  const list = filterPublishedVideos([
    { url: 'https://youtu.be/dQw4w9WgXcQ', titleEn: 'Live', published: true },
    { url: 'https://youtu.be/dQw4w9WgXcQ', titleEn: 'Hidden', published: false },
    { url: 'javascript:alert(1)', titleEn: 'Unsafe', published: true },
  ]);
  assert.equal(list.length, 1);
  assert.equal(list[0].titleEn, 'Live');
});

