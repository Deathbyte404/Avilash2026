import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ALREADY_MEMBER_MESSAGE_EN,
  computeStudentKey,
  deriveDefaultDisplayName,
  evaluateRegistrationBlock,
  filterMembers,
  generateMembershipId,
  isValidMembershipId,
  isValidStudentKey,
  normalizeIdentitySegment,
} from './membership.ts';
import type { ClubMember } from '../types/index.ts';

test('normalizeIdentitySegment normalizes case, whitespace, leading zeros, and Bengali digits', () => {
  assert.equal(normalizeIdentitySegment('  05 '), '5');
  assert.equal(normalizeIdentitySegment('000'), '0');
  assert.equal(normalizeIdentitySegment('১২'), '12');
  assert.equal(normalizeIdentitySegment('Class  8'), 'class-8');
  assert.equal(normalizeIdentitySegment('Morning'), 'morning');
});

test('computeStudentKey differentiates identical student names across rolls, classes, and sections', () => {
  const k1 = computeStudentKey('Class 8', 'A', '05');
  const k2 = computeStudentKey('class  8', ' a ', '5');
  const k3 = computeStudentKey('Class 9', 'A', '5');
  const k4 = computeStudentKey('Class 8', 'B', '5');
  assert.equal(k1, k2);
  assert.notEqual(k1, k3);
  assert.notEqual(k1, k4);
  assert.equal(isValidStudentKey(k1), true);
});

test('computeStudentKey produces Firestore-safe IDs for non-ASCII section labels', () => {
  const key = computeStudentKey('Class 7', 'প্রভাতী', '০৯');
  assert.equal(isValidStudentKey(key), true);
  assert.match(key, /^[a-zA-Z0-9_-]+$/);
  assert.equal(key.endsWith('__9'), true);
});

test('generateMembershipId creates valid unique-format IDs', () => {
  const id = generateMembershipId(2026, 'ABC123');
  assert.equal(id, 'AVL-MBR-2026-ABC123');
  assert.equal(isValidMembershipId(id), true);
  assert.equal(isValidMembershipId('INVALID'), false);
  const rand = generateMembershipId(2026);
  assert.equal(isValidMembershipId(rand), true);
});

test('evaluateRegistrationBlock enforces one-time registration across all statuses', () => {
  assert.equal(evaluateRegistrationBlock(null).blocked, false);

  const approved = evaluateRegistrationBlock({ status: 'approved', allowReapply: false });
  assert.equal(approved.blocked, true);
  assert.equal(approved.reason, 'already_member');
  assert.equal(approved.messageEn, ALREADY_MEMBER_MESSAGE_EN);

  // Even if allowReapply were somehow true, approved members stay blocked.
  const approvedOverride = evaluateRegistrationBlock({ status: 'approved', allowReapply: true });
  assert.equal(approvedOverride.blocked, true);

  const pending = evaluateRegistrationBlock({ status: 'pending', allowReapply: false });
  assert.equal(pending.blocked, true);
  assert.equal(pending.reason, 'already_pending');

  const rejectedClosed = evaluateRegistrationBlock({ status: 'rejected', allowReapply: false });
  assert.equal(rejectedClosed.blocked, true);

  const rejectedOpen = evaluateRegistrationBlock({ status: 'rejected', allowReapply: true });
  assert.equal(rejectedOpen.blocked, false);

  const removedClosed = evaluateRegistrationBlock({ status: 'removed', allowReapply: false });
  assert.equal(removedClosed.blocked, true);

  const removedOpen = evaluateRegistrationBlock({ status: 'removed', allowReapply: true });
  assert.equal(removedOpen.blocked, false);
});

test('deriveDefaultDisplayName preserves trimmed registered name cleanly', () => {
  assert.equal(deriveDefaultDisplayName('  Md. Aiyad   Lasin  '), 'Md. Aiyad Lasin');
});

test('filterMembers searches displayName, membershipId, roll, and status accurately', () => {
  const members: ClubMember[] = [
    {
      id: 'm1',
      membershipId: 'AVL-MBR-2026-LASN01',
      displayName: 'Lasin',
      fullName: 'Md. Aiyad Munjirat Lasin',
      studentId: '12',
      studentClass: 'Class 9',
      section: 'A',
      department: 'Acting & Theatre',
      contactNumber: '01700000001',
      email: 'lasin@example.com',
      applicationId: 'app-1',
      joinedLabel: 'Dec 2026',
      active: true,
      memberStatus: 'active',
    },
    {
      id: 'm2',
      membershipId: 'AVL-MBR-2026-ARIF02',
      displayName: 'Arif',
      fullName: 'Ariful Islam',
      studentId: '20',
      studentClass: 'Class 8',
      section: 'B',
      department: 'Music',
      contactNumber: '01700000002',
      email: '',
      applicationId: '',
      joinedLabel: 'Dec 2026',
      active: false,
      memberStatus: 'removed',
      allowReapply: true,
    },
  ];

  assert.equal(filterMembers(members, 'lasin', 'all', 'all').length, 1);
  assert.equal(filterMembers(members, 'AVL-MBR-2026-ARIF02', 'all', 'all').length, 1);
  assert.equal(filterMembers(members, '', 'active', 'all').length, 1);
  assert.equal(filterMembers(members, '', 'removed', 'all').length, 1);
  assert.equal(filterMembers(members, '', 'all', 'Music').length, 1);
});
