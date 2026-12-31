import type { ClubMember, MemberRegistryStatus } from '../types';

export interface MemberRegistryRecord {
  studentKey: string;
  displayName: string;
  membershipId: string;
  status: MemberRegistryStatus;
  allowReapply: boolean;
  latestApplicationId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

const BENGALI_DIGITS: Record<string, string> = {
  '০': '0',
  '১': '1',
  '২': '2',
  '৩': '3',
  '৪': '4',
  '৫': '5',
  '৬': '6',
  '৭': '7',
  '৮': '8',
  '৯': '9',
};

function convertBengaliDigits(input: string): string {
  return input.replace(/[০-৯]/g, (ch) => BENGALI_DIGITS[ch] || ch);
}

function fnv1aHex(input: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

/**
 * Normalizes a single student identity segment (class, section, or roll/ID)
 * into a deterministic, Firestore-document-ID-safe lowercase ASCII token.
 * - Converts Bengali numerals (০-৯) to ASCII digits.
 * - Collapses whitespace and punctuation.
 * - Strips leading zeros from purely numeric roll values ("05" -> "5").
 * - Appends a short deterministic hash if non-ASCII characters are present.
 */
export function normalizeIdentitySegment(raw: string): string {
  const lowered = convertBengaliDigits(String(raw ?? ''))
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
  if (!lowered) return 'unknown';

  const hasNonAscii = /[^\x20-\x7E]/.test(lowered);
  if (/^\d+$/.test(lowered)) {
    const stripped = lowered.replace(/^0+/, '');
    return stripped || '0';
  }

  let slug = lowered
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 28);

  if (hasNonAscii || !slug) {
    const hash = fnv1aHex(lowered);
    slug = slug ? `${slug}-${hash}` : `u${hash}`;
  }
  return slug;
}

/**
 * Builds a deterministic, collision-resistant student identity key using
 * Class + Section + Student ID/Roll (never relying solely on the person's name).
 */
export function computeStudentKey(
  studentClass: string,
  section: string,
  studentId: string
): string {
  const cls = normalizeIdentitySegment(studentClass);
  const sec = normalizeIdentitySegment(section);
  const roll = normalizeIdentitySegment(studentId);
  const combined = `${cls}__${sec}__${roll}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120);
  return combined.length >= 3 ? combined : `stu_${fnv1aHex(`${studentClass}|${section}|${studentId}`)}`;
}

export function isValidStudentKey(key: string): boolean {
  return typeof key === 'string' && key.length >= 3 && key.length <= 128 && /^[a-zA-Z0-9_-]+$/.test(key);
}

/**
 * Generates an official unique internal Avilash Membership ID.
 * Format: AVL-MBR-YYYY-XXXXXX
 */
export function generateMembershipId(year = new Date().getFullYear(), seed?: string): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  if (seed && seed.length >= 6) {
    suffix = seed.replace(/[^A-Z0-9]/gi, '').toUpperCase().slice(0, 6);
    while (suffix.length < 6) {
      suffix += chars[suffix.length % chars.length];
    }
  } else {
    const arr = new Uint8Array(6);
    if (typeof globalThis.crypto !== 'undefined' && globalThis.crypto.getRandomValues) {
      globalThis.crypto.getRandomValues(arr);
    } else {
      for (let i = 0; i < 6; i++) {
        arr[i] = Math.floor(Math.random() * 256);
      }
    }
    for (let i = 0; i < 6; i++) {
      suffix += chars[arr[i] % chars.length];
    }
  }
  return `AVL-MBR-${year}-${suffix}`;
}

export function isValidMembershipId(id: string): boolean {
  const trimmed = (id || '').trim();
  return /^AVL-MBR-[0-9]{4}-[A-Z0-9]{4,10}$/.test(trimmed);
}

export function deriveDefaultDisplayName(fullName: string): string {
  const clean = (fullName || '').trim().replace(/\s+/g, ' ');
  return clean.slice(0, 80);
}

export interface RegistrationCheckResult {
  blocked: boolean;
  reason: 'none' | 'already_member' | 'already_pending' | 'blocked_rejected' | 'blocked_removed';
  messageEn: string;
  messageBn: string;
}

export const ALREADY_MEMBER_MESSAGE_EN = 'You are already a member of Avilash.';
export const ALREADY_MEMBER_MESSAGE_BN = 'আপনি ইতিমধ্যেই অভিলাষের একজন সদস্য।';

export function evaluateRegistrationBlock(
  record: Pick<MemberRegistryRecord, 'status' | 'allowReapply'> | null
): RegistrationCheckResult {
  if (!record) {
    return { blocked: false, reason: 'none', messageEn: '', messageBn: '' };
  }
  if (record.status === 'approved') {
    return {
      blocked: true,
      reason: 'already_member',
      messageEn: ALREADY_MEMBER_MESSAGE_EN,
      messageBn: ALREADY_MEMBER_MESSAGE_BN,
    };
  }
  if (record.status === 'pending') {
    return {
      blocked: true,
      reason: 'already_pending',
      messageEn:
        'An application for this Class, Section, and Roll / Student ID is already pending administrative review.',
      messageBn:
        'এই শ্রেণি, শাখা এবং রোল / শিক্ষার্থী আইডির জন্য একটি আবেদন ইতিমধ্যেই পর্যালোচনার অপেক্ষায় রয়েছে।',
    };
  }
  if (record.status === 'rejected' && !record.allowReapply) {
    return {
      blocked: true,
      reason: 'blocked_rejected',
      messageEn:
        'A previous application for this student ID is closed. Please contact Avilash administrators if you need to re-apply.',
      messageBn:
        'এই শিক্ষার্থী আইডির পূর্ববর্তী আবেদনটি বন্ধ রয়েছে। পুনরায় আবেদন করতে চাইলে অভিলাষ কর্তৃপক্ষের সাথে যোগাযোগ করুন।',
    };
  }
  if (record.status === 'removed' && !record.allowReapply) {
    return {
      blocked: true,
      reason: 'blocked_removed',
      messageEn:
        'This membership record is currently inactive or removed. Please contact Avilash administrators for reactivation or re-application permission.',
      messageBn:
        'এই সদস্যপদ রেকর্ডটি বর্তমানে নিষ্ক্রিয় বা অপসারিত রয়েছে। পুনরায় সক্রিয় বা আবেদন করার অনুমতির জন্য অভিলাষ কর্তৃপক্ষের সাথে যোগাযোগ করুন।',
    };
  }
  return { blocked: false, reason: 'none', messageEn: '', messageBn: '' };
}

export function getMemberEffectiveStatus(member: ClubMember): 'active' | 'inactive' | 'removed' {
  if (member.memberStatus === 'removed') return 'removed';
  if (member.active) return 'active';
  return 'inactive';
}

export function filterMembers(
  members: ClubMember[],
  search: string,
  statusFilter: string,
  deptFilter: string
): ClubMember[] {
  const q = search.trim().toLowerCase();
  return members.filter((m) => {
    const status = getMemberEffectiveStatus(m);
    if (statusFilter !== 'all' && status !== statusFilter) return false;
    if (deptFilter !== 'all' && m.department !== deptFilter) return false;
    if (!q) return true;
    return (
      (m.fullName || '').toLowerCase().includes(q) ||
      (m.displayName || '').toLowerCase().includes(q) ||
      (m.membershipId || '').toLowerCase().includes(q) ||
      (m.studentId || '').toLowerCase().includes(q) ||
      (m.studentClass || '').toLowerCase().includes(q) ||
      (m.section || '').toLowerCase().includes(q) ||
      (m.department || '').toLowerCase().includes(q) ||
      (m.contactNumber || '').toLowerCase().includes(q) ||
      (m.email || '').toLowerCase().includes(q)
    );
  });
}

export const MEMBER_STORAGE_KEY = 'avilash_member_key';

export function readStoredMemberKey(): string | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(MEMBER_STORAGE_KEY);
    if (!raw) return null;
    const trimmed = raw.trim();
    return isValidStudentKey(trimmed) ? trimmed : null;
  } catch {
    return null;
  }
}

export function writeStoredMemberKey(studentKey: string | null): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    if (!studentKey || !isValidStudentKey(studentKey)) {
      window.localStorage.removeItem(MEMBER_STORAGE_KEY);
    } else {
      window.localStorage.setItem(MEMBER_STORAGE_KEY, studentKey);
    }
  } catch {
    // ignore storage quota / privacy mode errors
  }
}
