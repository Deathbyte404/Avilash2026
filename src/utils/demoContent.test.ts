import test from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyDemoRecord,
  collectDemoEntries,
  filterDeletableDemoRefs,
} from './demoContent';

test('classifyDemoRecord strictly protects departments even if flagged as sample', () => {
  const res = classifyDemoRecord('departments', {
    id: 'acting-theatre',
    nameEn: 'Acting & Theatre Department',
    isSample: true,
  });
  assert.equal(res.isDemo, false);
  assert.equal(res.protected, true);
});

test('classifyDemoRecord detects explicit flags, seeded IDs, and seeded titles without flagging genuine records', () => {
  // Explicit flag
  assert.equal(
    classifyDemoRecord('articles', { id: 'art-real-1', titleEn: 'Custom Post', isSample: true }).isDemo,
    true
  );
  assert.equal(
    classifyDemoRecord('team', { id: 'tea-1', nameEn: 'Placeholder Slot', isPlaceholder: true }).isDemo,
    true
  );
  // Seeded ID
  assert.equal(
    classifyDemoRecord('events', { id: 'sample-event-1', titleEn: 'Renamed Event' }).confidence,
    'seeded-id'
  );
  assert.equal(
    classifyDemoRecord('notices', { id: 'sample-notice-2', titleEn: 'Anything' }).isDemo,
    true
  );
  // Seeded title
  assert.equal(
    classifyDemoRecord('galleryAlbums', {
      id: 'custom-id-99',
      titleEn: 'Cultural Stage & Disciplines (Demo Album)',
    }).confidence,
    'seeded-title'
  );
  // Genuine records MUST NOT be flagged
  assert.equal(
    classifyDemoRecord('articles', {
      id: 'art-1798712665977-ptnf89xt',
      titleEn: 'The Beginning of a Cultural Legacy',
      isSample: false,
    }).isDemo,
    false
  );
  assert.equal(
    classifyDemoRecord('team', {
      id: 'tea-1798710369726-ari8frem',
      nameEn: 'Shopnil Khan',
      isPlaceholder: false,
    }).isDemo,
    false
  );
  assert.equal(
    classifyDemoRecord('gallery', {
      id: 'gal-1798712366389-ni77t6x2',
      titleEn: 'The Beginning of a Cultural Legacy',
      isSample: false,
    }).isDemo,
    false
  );
});

test('collectDemoEntries returns only demo records across allowed sections', () => {
  const entries = collectDemoEntries({
    articles: [
      { id: 'art-real', titleEn: 'Real Article', isSample: false, published: true },
      { id: 'sample-article-1', titleEn: 'Sample: One', isSample: true, published: false },
    ],
    team: [
      { id: 'tea-real', nameEn: 'Shopnil Khan', isPlaceholder: false, published: true },
      { id: 'placeholder-team-1', nameEn: '[Editable Placeholder — Official Name]', isPlaceholder: true, published: true },
    ],
  });
  assert.equal(entries.length, 2);
  assert.deepEqual(
    entries.map((e) => e.key),
    ['articles:sample-article-1', 'team:placeholder-team-1']
  );
});

test('filterDeletableDemoRefs blocks departments, applications, members, and duplicates', () => {
  const { allowed, skippedProtected } = filterDeletableDemoRefs([
    { collection: 'departments', id: 'acting-theatre' },
    { collection: 'applications', id: 'app-1' },
    { collection: 'members', id: 'mbr-1' },
    { collection: 'events', id: 'sample-event-1' },
    { collection: 'events', id: 'sample-event-1' },
    { collection: 'articles', id: 'sample-article-1' },
  ]);
  assert.equal(skippedProtected, 3);
  assert.deepEqual(allowed, [
    { collection: 'events', id: 'sample-event-1' },
    { collection: 'articles', id: 'sample-article-1' },
  ]);
});
