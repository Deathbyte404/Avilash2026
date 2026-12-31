import {
  INITIAL_SAMPLE_ACHIEVEMENTS,
  INITIAL_SAMPLE_ARTICLES,
  INITIAL_SAMPLE_EVENTS,
  INITIAL_SAMPLE_GALLERY,
  INITIAL_SAMPLE_GALLERY_ALBUMS,
  INITIAL_SAMPLE_NOTICES,
  INITIAL_TEAM_PLACEHOLDERS,
} from '../data/seedData';

export const DELETABLE_DEMO_SECTIONS = [
  'articles',
  'events',
  'galleryAlbums',
  'gallery',
  'notices',
  'team',
  'achievements',
] as const;

export type DemoSectionKey = (typeof DELETABLE_DEMO_SECTIONS)[number];

export const PROTECTED_COLLECTION = 'departments' as const;

export const DEMO_SECTION_LABELS: Record<DemoSectionKey, string> = {
  articles: 'Articles',
  events: 'Events',
  galleryAlbums: 'Gallery Albums',
  gallery: 'Single Photos',
  notices: 'Notices',
  team: 'Team Members',
  achievements: 'Achievements',
};

const SEEDED_ID_PATTERNS: Record<DemoSectionKey, RegExp> = {
  events: /^sample-event-\d+$/i,
  articles: /^sample-article-\d+$/i,
  gallery: /^sample-gallery-\d+$/i,
  galleryAlbums: /^sample-album-\d+$/i,
  notices: /^sample-notice-\d+$/i,
  team: /^placeholder-team-\d+$/i,
  achievements: /^sample-achievement-\d+$/i,
};

function norm(value: unknown): string {
  return typeof value === 'string' ? value.trim().toLowerCase() : '';
}

const KNOWN_SEED_TITLES: Record<DemoSectionKey, Set<string>> = {
  events: new Set(INITIAL_SAMPLE_EVENTS.map((e) => norm(e.titleEn)).filter(Boolean)),
  articles: new Set(INITIAL_SAMPLE_ARTICLES.map((a) => norm(a.titleEn)).filter(Boolean)),
  gallery: new Set(INITIAL_SAMPLE_GALLERY.map((g) => norm(g.titleEn)).filter(Boolean)),
  galleryAlbums: new Set(
    INITIAL_SAMPLE_GALLERY_ALBUMS.map((alb) => norm(alb.titleEn)).filter(Boolean)
  ),
  notices: new Set(INITIAL_SAMPLE_NOTICES.map((n) => norm(n.titleEn)).filter(Boolean)),
  team: new Set(INITIAL_TEAM_PLACEHOLDERS.map((t) => norm(t.nameEn)).filter(Boolean)),
  achievements: new Set(INITIAL_SAMPLE_ACHIEVEMENTS.map((a) => norm(a.titleEn)).filter(Boolean)),
};

export type DemoConfidence = 'explicit' | 'seeded-id' | 'seeded-title' | 'none';

export interface DemoClassification {
  isDemo: boolean;
  protected: boolean;
  confidence: DemoConfidence;
  reason: string;
}

export interface DemoEntryItem {
  key: string; // `${collection}:${id}`
  collection: DemoSectionKey;
  sectionLabel: string;
  id: string;
  titleEn: string;
  titleBn: string;
  published: boolean;
  thumbnailUrl: string;
  meta: string;
  confidence: Exclude<DemoConfidence, 'none'>;
  reason: string;
}

export function isDeletableDemoSection(collection: string): collection is DemoSectionKey {
  return (DELETABLE_DEMO_SECTIONS as readonly string[]).includes(collection);
}

/**
 * Conservatively determines whether a Firestore record is auto-generated demo/placeholder content.
 * - `departments` is ALWAYS protected and never marked deletable.
 * - Only explicit flags (`isSample`, `isPlaceholder`), exact known seed IDs, or exact known
 *   seed titles trigger a match. Uncertain records are treated as genuine and left untouched.
 */
export function classifyDemoRecord(
  collection: string,
  record: { id: string } & Record<string, unknown>
): DemoClassification {
  if (collection === PROTECTED_COLLECTION) {
    return {
      isDemo: false,
      protected: true,
      confidence: 'none',
      reason: 'Protected Departments entry (always kept).',
    };
  }

  if (!isDeletableDemoSection(collection)) {
    return {
      isDemo: false,
      protected: true,
      confidence: 'none',
      reason: 'Non-demo collection (protected).',
    };
  }

  if (record.isSample === true) {
    return {
      isDemo: true,
      protected: false,
      confidence: 'explicit',
      reason: 'Marked as Sample / Demo',
    };
  }

  if (record.isPlaceholder === true) {
    return {
      isDemo: true,
      protected: false,
      confidence: 'explicit',
      reason: 'Marked as Placeholder',
    };
  }

  const id = String(record.id || '').trim();
  if (SEEDED_ID_PATTERNS[collection].test(id)) {
    return {
      isDemo: true,
      protected: false,
      confidence: 'seeded-id',
      reason: 'Auto-generated seed ID',
    };
  }

  const titleNorm = norm(record.titleEn ?? record.nameEn);
  if (titleNorm && KNOWN_SEED_TITLES[collection].has(titleNorm)) {
    return {
      isDemo: true,
      protected: false,
      confidence: 'seeded-title',
      reason: 'Matches seeded demo title',
    };
  }

  return {
    isDemo: false,
    protected: false,
    confidence: 'none',
    reason: 'Genuine record',
  };
}

function extractThumb(record: Record<string, unknown>): string {
  const candidates = [record.imageUrl, record.coverImageUrl, record.mediaUrl, record.photoUrl];
  for (const c of candidates) {
    if (typeof c === 'string' && c.trim()) return c.trim();
  }
  if (Array.isArray(record.photos) && record.photos.length > 0) {
    const first = record.photos[0] as { url?: unknown };
    if (first && typeof first.url === 'string' && first.url.trim()) return first.url.trim();
  }
  return '';
}

export function collectDemoEntries(
  collections: Partial<Record<DemoSectionKey, ({ id: string } & Record<string, unknown>)[]>>
): DemoEntryItem[] {
  const result: DemoEntryItem[] = [];

  for (const section of DELETABLE_DEMO_SECTIONS) {
    const docs = collections[section] || [];
    for (const doc of docs) {
      const cls = classifyDemoRecord(section, doc);
      if (!cls.isDemo || cls.protected || cls.confidence === 'none') continue;
      const titleEn = String(doc.titleEn || doc.nameEn || doc.id);
      const titleBn = String(doc.titleBn || doc.nameBn || '');
      const meta = [doc.category || doc.group || doc.status, doc.dateLabel, doc.author]
        .filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
        .join(' · ');
      result.push({
        key: `${section}:${doc.id}`,
        collection: section,
        sectionLabel: DEMO_SECTION_LABELS[section],
        id: doc.id,
        titleEn,
        titleBn,
        published: Boolean(doc.published),
        thumbnailUrl: extractThumb(doc),
        meta,
        confidence: cls.confidence,
        reason: cls.reason,
      });
    }
  }

  return result;
}

/**
 * Hard safety guard ensuring bulk deletions never target `departments` or unknown collections.
 */
export function filterDeletableDemoRefs<T extends { collection: string; id: string }>(
  items: T[]
): { allowed: T[]; skippedProtected: number } {
  const seen = new Set<string>();
  const allowed: T[] = [];
  let skippedProtected = 0;

  for (const item of items) {
    if (!isDeletableDemoSection(item.collection) || !item.id || !item.id.trim()) {
      skippedProtected += 1;
      continue;
    }
    const key = `${item.collection}:${item.id}`;
    if (seen.has(key)) continue;
    seen.add(key);
    allowed.push(item);
  }

  return { allowed, skippedProtected };
}
