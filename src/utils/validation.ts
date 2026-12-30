import type { MembershipApplication } from '../types';

export const ALLOWED_INTERESTS = [
  'Acting',
  'Dance',
  'Singing',
  'Recitation',
  'Anchoring',
  'Creative Arts',
  'Other',
] as const;

export const ALLOWED_CLASSES = [
  'Class 3',
  'Class 4',
  'Class 5',
  'Class 6',
  'Class 7',
  'Class 8',
  'Class 9',
  'Class 10',
] as const;

export function generateReferenceNumber(year = new Date().getFullYear(), seed?: string): string {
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
  return `AVL-${year}-${suffix}`;
}

export function isValidReferenceNumber(ref: string): boolean {
  return /^AVL-[0-9]{4}-[A-Z0-9]{4,8}$/.test(ref);
}

export function isValidEmail(email: string): boolean {
  if (!email.trim()) return true; // optional where allowed
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) && email.trim().length <= 180;
}

export function isValidPhone(phone: string): boolean {
  const cleaned = phone.trim().replace(/[\s\-()]/g, '');
  return /^\+?[0-9]{7,18}$/.test(cleaned) && phone.trim().length <= 24;
}

export function isValidSafeUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('/')) return !trimmed.startsWith('//');
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export interface ApplicationStep1Input {
  fullName: string;
  studentId: string;
  studentClass: string;
  section: string;
  contactNumber: string;
  email: string;
}

export interface ValidationResult {
  valid: boolean;
  errors: Record<string, string>;
}

export function validateApplicationStep1(input: ApplicationStep1Input): ValidationResult {
  const errors: Record<string, string> = {};
  const fullName = input.fullName.trim();
  if (fullName.length < 2 || fullName.length > 120) {
    errors.fullName = 'Full name must be between 2 and 120 characters.';
  }
  const studentId = input.studentId.trim();
  if (studentId.length < 1 || studentId.length > 40) {
    errors.studentId = 'Please enter a valid Student ID / Roll Number.';
  }
  if (!input.studentClass.trim()) {
    errors.studentClass = 'Please select your class.';
  }
  const section = input.section.trim();
  if (section.length < 1 || section.length > 20) {
    errors.section = 'Please enter your section (e.g., A, B, Morning).';
  }
  if (!isValidPhone(input.contactNumber)) {
    errors.contactNumber = 'Enter a valid phone number (7–18 digits).';
  }
  if (input.email.trim() && !isValidEmail(input.email)) {
    errors.email = 'Please enter a valid email address or leave blank.';
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateApplicationStep2(
  interests: string[],
  preferredDepartment: string
): ValidationResult {
  const errors: Record<string, string> = {};
  if (!Array.isArray(interests) || interests.length === 0) {
    errors.interests = 'Select at least one cultural interest.';
  } else if (interests.length > 10) {
    errors.interests = 'You can select up to 10 interests.';
  }
  if (!preferredDepartment.trim() || preferredDepartment.trim().length < 2) {
    errors.preferredDepartment = 'Select your preferred department.';
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateApplicationStep3(
  motivation: string,
  skillsToDevelop: string,
  experienceDetails: string
): ValidationResult {
  const errors: Record<string, string> = {};
  if (motivation.trim().length < 10 || motivation.trim().length > 1200) {
    errors.motivation = 'Please write at least 10 characters explaining why you want to join.';
  }
  if (skillsToDevelop.trim().length < 3 || skillsToDevelop.trim().length > 600) {
    errors.skillsToDevelop = 'Please share the skills you wish to develop.';
  }
  if (experienceDetails.trim().length > 1200) {
    errors.experienceDetails = 'Experience details must be under 1,200 characters.';
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateApplicationStep4(
  consentAccepted: boolean,
  guardianConsentConfirmed: boolean
): ValidationResult {
  const errors: Record<string, string> = {};
  if (!consentAccepted) {
    errors.consentAccepted = 'You must agree to follow the official Avilash Rulebook.';
  }
  if (!guardianConsentConfirmed) {
    errors.guardianConsentConfirmed = 'Please confirm guardian/school consent awareness.';
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

export function escapeCsvCell(value: unknown): string {
  const str = String(value ?? '');
  // Guard against CSV formula injection in Excel/Sheets
  const neutralized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

export function applicationsToCsv(applications: MembershipApplication[]): string {
  const headers = [
    'Reference Number',
    'Full Name',
    'Student ID / Roll',
    'Class',
    'Section',
    'Contact Number',
    'Email',
    'Preferred Department',
    'Interests',
    'Prior Participation',
    'Experience Details',
    'Motivation',
    'Skills to Develop',
    'Status',
    'Admin Notes',
  ];
  const rows = applications.map((app) => [
    escapeCsvCell(app.referenceNumber),
    escapeCsvCell(app.fullName),
    escapeCsvCell(app.studentId),
    escapeCsvCell(app.studentClass),
    escapeCsvCell(app.section),
    escapeCsvCell(app.contactNumber),
    escapeCsvCell(app.email),
    escapeCsvCell(app.preferredDepartment),
    escapeCsvCell(app.interests.join('; ')),
    escapeCsvCell(app.hasParticipated ? 'Yes' : 'No'),
    escapeCsvCell(app.experienceDetails),
    escapeCsvCell(app.motivation),
    escapeCsvCell(app.skillsToDevelop),
    escapeCsvCell(app.status),
    escapeCsvCell(app.adminNotes),
  ]);
  return [headers.map(escapeCsvCell).join(','), ...rows.map((r) => r.join(','))].join('\n');
}

export function filterApplications(
  applications: MembershipApplication[],
  search: string,
  classFilter: string,
  departmentFilter: string,
  statusFilter: string
): MembershipApplication[] {
  const q = search.trim().toLowerCase();
  return applications.filter((app) => {
    if (classFilter !== 'all' && app.studentClass !== classFilter) return false;
    if (departmentFilter !== 'all' && app.preferredDepartment !== departmentFilter) return false;
    if (statusFilter !== 'all' && app.status !== statusFilter) return false;
    if (!q) return true;
    return (
      app.fullName.toLowerCase().includes(q) ||
      app.studentId.toLowerCase().includes(q) ||
      app.referenceNumber.toLowerCase().includes(q) ||
      app.preferredDepartment.toLowerCase().includes(q)
    );
  });
}

export function sanitizeSlugId(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64) || 'item';
}

export const ADMIN_AUTH_DOMAIN = 'avilash-admin.local';

export function normalizeAdminIdToEmail(rawId: string): string | null {
  const trimmed = rawId.trim().toLowerCase();
  if (!trimmed) return null;
  if (trimmed.includes('@')) {
    if (!/^[a-z0-9._-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(trimmed) || trimmed.length > 180) {
      return null;
    }
    return trimmed;
  }
  if (!/^[a-z0-9._-]{3,64}$/.test(trimmed)) {
    return null;
  }
  return `${trimmed}@${ADMIN_AUTH_DOMAIN}`;
}

export function authEmailToAdminId(email: string): string {
  const trimmed = (email || '').trim();
  const suffix = `@${ADMIN_AUTH_DOMAIN}`;
  if (trimmed.toLowerCase().endsWith(suffix)) {
    return trimmed.slice(0, -suffix.length);
  }
  return trimmed;
}

export function formatErrorForUser(error: unknown): string {
  const msg = error instanceof Error ? error.message : String(error);
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code || '')
      : '';
  const combined = `${code} ${msg}`;

  if (
    combined.includes('auth/invalid-credential') ||
    combined.includes('auth/wrong-password') ||
    combined.includes('auth/user-not-found') ||
    combined.includes('auth/invalid-email')
  ) {
    return 'Invalid Admin ID or Password. Please check your credentials and try again.';
  }
  if (
    combined.includes('auth/operation-not-allowed') ||
    combined.includes('PASSWORD_LOGIN_DISABLED')
  ) {
    return 'Admin ID & Password sign-in is not yet enabled in Firebase Authentication. Enable the Email/Password sign-in provider in Firebase Console and create the admin user account.';
  }
  if (combined.includes('auth/too-many-requests')) {
    return 'Too many failed login attempts. Please wait a few minutes before trying again.';
  }
  if (combined.includes('auth/email-already-in-use')) {
    return 'An account with this Admin ID already exists.';
  }
  if (combined.includes('auth/weak-password')) {
    return 'Password must be at least 6 characters long.';
  }
  if (combined.includes('permission-denied') || combined.includes('Missing or insufficient permissions')) {
    return 'You do not have permission to perform this action. Please sign in with an authorized admin account.';
  }
  if (combined.includes('Quota exceeded')) {
    return 'Daily database quota has been reached. Please try again tomorrow.';
  }
  return 'Something went wrong while processing your request. Please check your entries and try again.';
}
