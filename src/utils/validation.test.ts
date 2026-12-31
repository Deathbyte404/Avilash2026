import test from 'node:test';
import assert from 'node:assert/strict';
import {
  generateReferenceNumber,
  isValidReferenceNumber,
  isValidEmail,
  isValidPhone,
  isValidSafeUrl,
  validateApplicationStep1,
  validateApplicationStep2,
  validateApplicationStep3,
  validateApplicationStep4,
  escapeCsvCell,
  applicationsToCsv,
  filterApplications,
  normalizeAdminIdToEmail,
  authEmailToAdminId,
  formatErrorForUser,
} from './validation';
import type { MembershipApplication } from '../types';

test('reference number matches Firestore security rule pattern', () => {
  const ref = generateReferenceNumber(2026);
  assert.equal(isValidReferenceNumber(ref), true);
  assert.match(ref, /^AVL-2026-[A-Z0-9]{6}$/);

  const seeded = generateReferenceNumber(2026, 'ab12cd');
  assert.equal(seeded, 'AVL-2026-AB12CD');
  assert.equal(isValidReferenceNumber('INVALID-123'), false);
});

test('email, phone, and URL validators reject unsafe or malformed inputs', () => {
  assert.equal(isValidEmail(''), true);
  assert.equal(isValidEmail('student@example.com'), true);
  assert.equal(isValidEmail('not-an-email'), false);

  assert.equal(isValidPhone('01712-345678'), true);
  assert.equal(isValidPhone('+8801712345678'), true);
  assert.equal(isValidPhone('123'), false);

  assert.equal(isValidSafeUrl('/assets/aistudio/avilash_0bb796b3.png'), true);
  assert.equal(isValidSafeUrl('https://example.com/photo.jpg'), true);
  assert.equal(isValidSafeUrl('javascript:alert(1)'), false);
  assert.equal(isValidSafeUrl('//evil.example.com'), false);
});

test('multi-step membership application validation catches invalid states', () => {
  const step1Bad = validateApplicationStep1({
    fullName: 'A',
    studentId: '',
    studentClass: '',
    section: '',
    contactNumber: '12',
    email: 'bad',
  });
  assert.equal(step1Bad.valid, false);
  assert.ok(step1Bad.errors.fullName);
  assert.ok(step1Bad.errors.studentId);
  assert.ok(step1Bad.errors.contactNumber);
  assert.ok(step1Bad.errors.email);

  const step1Ok = validateApplicationStep1({
    fullName: 'Sample Student',
    studentId: '104',
    studentClass: 'Class 8',
    section: 'A',
    contactNumber: '01700000000',
    email: '',
  });
  assert.equal(step1Ok.valid, true);

  assert.equal(validateApplicationStep2([], '').valid, false);
  assert.equal(validateApplicationStep2(['Acting', 'Recitation'], 'Acting & Theatre').valid, true);

  assert.equal(validateApplicationStep3('short', 'no', '').valid, false);
  assert.equal(
    validateApplicationStep3(
      'I love stage drama and want to build confidence with Avilash.',
      'Voice modulation and acting',
      'Performed at school annual day.'
    ).valid,
    true
  );

  assert.equal(validateApplicationStep4(true, false).valid, false);
  assert.equal(validateApplicationStep4(true, true).valid, true);
});

test('CSV export neutralizes formula injection and preserves fields', () => {
  assert.equal(escapeCsvCell('=CMD|calc!A0'), `"'=CMD|calc!A0"`);
  assert.equal(escapeCsvCell('hello "world"'), `"hello ""world"""`);

  const sample: MembershipApplication[] = [
    {
      id: '1',
      referenceNumber: 'AVL-2026-ABC123',
      fullName: 'Test Applicant',
      studentId: '12',
      studentClass: 'Class 9',
      section: 'B',
      contactNumber: '01700000001',
      email: 'test@example.com',
      interests: ['Music', 'Recitation'],
      preferredDepartment: 'Music',
      hasParticipated: true,
      experienceDetails: 'School choir',
      motivation: 'Excited to contribute to cultural programs.',
      skillsToDevelop: 'Harmonium and vocal projection',
      consentAccepted: true,
      guardianConsentConfirmed: true,
      status: 'pending',
      adminNotes: '',
    },
  ];
  const csv = applicationsToCsv(sample);
  assert.ok(csv.includes('"Reference Number"'));
  assert.ok(csv.includes('"AVL-2026-ABC123"'));
  assert.ok(csv.includes('"Music; Recitation"'));
});

test('filterApplications combines search, class, department, and status filters', () => {
  const list: MembershipApplication[] = [
    {
      id: '1',
      referenceNumber: 'AVL-2026-AAA111',
      fullName: 'Rashedul Islam',
      studentId: '101',
      studentClass: 'Class 9',
      section: 'A',
      contactNumber: '01700000001',
      email: '',
      interests: ['Acting'],
      preferredDepartment: 'Acting & Theatre',
      hasParticipated: true,
      experienceDetails: '',
      motivation: 'I enjoy theatre and storytelling.',
      skillsToDevelop: 'Acting',
      consentAccepted: true,
      guardianConsentConfirmed: true,
      status: 'pending',
      adminNotes: '',
    },
    {
      id: '2',
      referenceNumber: 'AVL-2026-BBB222',
      fullName: 'Nadia Karim',
      studentId: '205',
      studentClass: 'Class 8',
      section: 'B',
      contactNumber: '01700000002',
      email: '',
      interests: ['Dance'],
      preferredDepartment: 'Dance',
      hasParticipated: false,
      experienceDetails: '',
      motivation: 'I want to learn classical dance.',
      skillsToDevelop: 'Dance rhythm',
      consentAccepted: true,
      guardianConsentConfirmed: true,
      status: 'approved',
      adminNotes: '',
    },
  ];

  assert.equal(filterApplications(list, '', 'all', 'all', 'all').length, 2);
  assert.equal(filterApplications(list, '205', 'all', 'all', 'all').length, 1);
  assert.equal(filterApplications(list, '', 'Class 9', 'all', 'pending').length, 1);
  assert.equal(filterApplications(list, '', 'Class 9', 'Dance', 'all').length, 0);
});

test('normalizeAdminIdToEmail and formatErrorForUser support credential login', () => {
  assert.equal(normalizeAdminIdToEmail('AvilashEST2026'), 'avilashest2026@avilash-admin.local');
  assert.equal(normalizeAdminIdToEmail('  admin_1  '), 'admin_1@avilash-admin.local');
  assert.equal(normalizeAdminIdToEmail('bad id!'), null);
  assert.equal(authEmailToAdminId('avilashest2026@avilash-admin.local'), 'avilashest2026');

  assert.match(
    formatErrorForUser({ code: 'auth/invalid-credential' }),
    /Invalid Admin ID or Password/
  );
  assert.match(
    formatErrorForUser({ code: 'auth/operation-not-allowed' }),
    /not yet enabled in Firebase Authentication/
  );
  assert.match(
    formatErrorForUser({ code: 'storage/bucket-not-found' }),
    /Firebase Storage is not initialized yet/
  );
  assert.match(
    formatErrorForUser({ code: 'storage/unauthorized' }),
    /Upload permission denied/
  );
});

import {
  sanitizeStorageFilename,
  validateUploadFile,
  parseLinesList,
  formatLinesList,
  sanitizeInternalRoute,
} from './validation';

test('upload file validator and filename sanitizer enforce safe media constraints', () => {
  assert.equal(sanitizeStorageFilename('My Stage Photo (1).JPG'), 'my-stage-photo-1.jpg');
  assert.equal(sanitizeStorageFilename('..//weird name!!.png'), 'weird-name.png');

  assert.equal(validateUploadFile({ name: 'a.jpg', type: 'image/jpeg', size: 1024 }).valid, true);
  assert.equal(validateUploadFile({ name: 'b.png', type: 'image/png', size: 2048 }).valid, true);
  assert.equal(validateUploadFile({ name: 'c.webp', type: 'image/webp', size: 2048 }).valid, true);
  assert.equal(validateUploadFile({ name: 'd.exe', type: 'application/octet-stream', size: 512 }).valid, false);
  assert.equal(validateUploadFile({ name: 'e.pdf', type: 'application/pdf', size: 512 }, false).valid, false);
  assert.equal(validateUploadFile({ name: 'e.pdf', type: 'application/pdf', size: 512 }, true).valid, true);
  assert.equal(validateUploadFile({ name: 'huge.jpg', type: 'image/jpeg', size: 6 * 1024 * 1024 }).valid, false);
  assert.equal(validateUploadFile({ name: 'empty.jpg', type: 'image/jpeg', size: 0 }).valid, false);
});

test('line-list and internal route helpers normalize admin form values', () => {
  assert.deepEqual(parseLinesList('One\n  Two \n\nThree'), ['One', 'Two', 'Three']);
  assert.equal(formatLinesList(['A', 'B']), 'A\nB');
  assert.equal(sanitizeInternalRoute('/articles', '/join'), '/articles');
  assert.equal(sanitizeInternalRoute('https://evil.example', '/join'), '/join');
});

