import test from 'node:test';
import assert from 'node:assert/strict';
import { sanitizeSiteContentPayload, stripUndefinedFields } from './siteContent';

test('stripUndefinedFields removes undefined keys while keeping falsy valid values', () => {
  const input = {
    a: 'hello',
    b: undefined,
    c: '',
    d: false,
    e: 0,
    f: null,
  };
  const result = stripUndefinedFields(input);
  assert.deepEqual(result, {
    a: 'hello',
    c: '',
    d: false,
    e: 0,
    f: null,
  });
  assert.equal('b' in result, false);
});

test('sanitizeSiteContentPayload removes undefined/null/reserved fields and trims URLs', () => {
  const payload = sanitizeSiteContentPayload(
    {
      heroTitleEn: 'AVILASH',
      heroTitleBn: 'অভিলাষ',
      heroImageUrl: '  https://example.com/stage.jpg  ',
      aboutPreviewImageUrl: undefined,
      facebookUrl: ' https://facebook.com/avilash ',
      showFeaturedEvents: true,
      showFeaturedArticles: false,
      heroImages: [
        { url: '  https://example.com/1.jpg  ', caption: ' Main Stage ' },
        { url: '   ', caption: 'Empty ignored' },
        { url: 'https://example.com/2.jpg' },
      ],
      aboutImages: null as unknown as undefined,
      updatedAt: 'stale' as unknown as string,
      createdAt: 'stale' as unknown as string,
      updatedBy: 'old-uid',
    } as Record<string, unknown>,
    'admin-uid-123'
  );

  assert.equal(payload.heroTitleEn, 'AVILASH');
  assert.equal(payload.heroImageUrl, 'https://example.com/stage.jpg');
  assert.equal(payload.facebookUrl, 'https://facebook.com/avilash');
  assert.equal(payload.showFeaturedEvents, true);
  assert.equal(payload.showFeaturedArticles, false);
  assert.equal('aboutPreviewImageUrl' in payload, false);
  assert.equal('aboutImages' in payload, false);
  assert.equal('updatedAt' in payload, false);
  assert.equal('createdAt' in payload, false);
  assert.equal(payload.updatedBy, 'admin-uid-123');
  assert.deepEqual(payload.heroImages, [
    { url: 'https://example.com/1.jpg', caption: 'Main Stage' },
    { url: 'https://example.com/2.jpg' },
  ]);
});

test('sanitizeSiteContentPayload caps image lists at 20 items', () => {
  const many = Array.from({ length: 25 }, (_, i) => ({
    url: `https://example.com/${i}.jpg`,
  }));
  const payload = sanitizeSiteContentPayload({ heroImages: many }, 'uid-1');
  assert.equal((payload.heroImages as unknown[]).length, 20);
});

test('sanitizeSiteContentPayload sanitizes homeVideos and aboutVideos lists', () => {
  const payload = sanitizeSiteContentPayload(
    {
      homeVideos: [
        { url: ' https://youtu.be/dQw4w9WgXcQ ', titleEn: 'Intro', published: true },
        { url: 'javascript:alert(1)', titleEn: 'Unsafe', published: true },
      ],
      aboutVideos: [
        { url: 'https://vimeo.com/123456789', titleEn: 'Story', published: false },
      ],
    },
    'uid-2'
  );
  assert.deepEqual(payload.homeVideos, [
    { url: 'https://youtu.be/dQw4w9WgXcQ', titleEn: 'Intro', published: true },
  ]);
  assert.deepEqual(payload.aboutVideos, [
    { url: 'https://vimeo.com/123456789', titleEn: 'Story', published: false },
  ]);
});

