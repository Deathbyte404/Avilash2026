import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  limit,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  db,
  handleFirestoreError,
  OperationType,
} from './firebase';
import { sanitizeSiteContentPayload, stripUndefinedFields } from '../utils/siteContent';
import { filterDeletableDemoRefs } from '../utils/demoContent';
import {
  computeStudentKey,
  deriveDefaultDisplayName,
  evaluateRegistrationBlock,
  generateMembershipId,
  isValidMembershipId,
  type MemberRegistryRecord,
} from '../utils/membership';
import {
  DEFAULT_SITE_CONTENT,
  DEPARTMENTS,
  INITIAL_SAMPLE_ACHIEVEMENTS,
  INITIAL_SAMPLE_ARTICLES,
  INITIAL_SAMPLE_EVENTS,
  INITIAL_SAMPLE_GALLERY,
  INITIAL_SAMPLE_GALLERY_ALBUMS,
  INITIAL_SAMPLE_NOTICES,
  INITIAL_TEAM_PLACEHOLDERS,
} from '../data/seedData';
import { SEED_SIMULATOR_SONGS } from '../data/simulatorSeedSongs';
import type {
  AchievementItem,
  AdminUser,
  ArticleItem,
  ClubMember,
  ContactMessage,
  CulturalEvent,
  Department,
  GalleryAlbum,
  GalleryItem,
  MemberAuditAction,
  MemberAuditLog,
  MemberLifecycleStatus,
  MembershipApplication,
  NoticeItem,
  OfficialThingItem,
  SimulatorSong,
  SiteContent,
  TeamProfile,
  VideoItem,
} from '../types';

function makeDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}-${Date.now()}-${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

// ---- Site Content ----
async function readLatestSiteContentDoc() {
  const ref = doc(db, 'siteContent', 'main');
  try {
    return await getDocFromServer(ref);
  } catch {
    return await getDoc(ref);
  }
}

export async function fetchSiteContent(): Promise<SiteContent> {
  try {
    const snap = await readLatestSiteContentDoc();
    if (snap.exists()) {
      return { ...DEFAULT_SITE_CONTENT, ...(snap.data() as Partial<SiteContent>) };
    }
    return DEFAULT_SITE_CONTENT;
  } catch (error) {
    console.warn('Using default site content (document not yet published):', error);
    return DEFAULT_SITE_CONTENT;
  }
}

export async function fetchSiteContentWithStatus(): Promise<{ content: SiteContent; exists: boolean }> {
  try {
    const snap = await readLatestSiteContentDoc();
    if (snap.exists()) {
      return {
        content: { ...DEFAULT_SITE_CONTENT, ...(snap.data() as Partial<SiteContent>) },
        exists: true,
      };
    }
    return { content: DEFAULT_SITE_CONTENT, exists: false };
  } catch (error) {
    console.warn('Using default site content (document not yet published):', error);
    return { content: DEFAULT_SITE_CONTENT, exists: false };
  }
}

export async function saveSiteContent(content: SiteContent, uid: string): Promise<void> {
  const path = 'siteContent/main';
  try {
    const sanitized = sanitizeSiteContentPayload(content, uid);
    await setDoc(
      doc(db, 'siteContent', 'main'),
      {
        ...sanitized,
        updatedAt: serverTimestamp(),
        updatedBy: uid,
      },
      { merge: true }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ---- Public Collection Queries (strictly where published == true for public) ----
export async function fetchPublishedEvents(): Promise<CulturalEvent[]> {
  try {
    const q = query(collection(db, 'events'), where('published', '==', true), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CulturalEvent, 'id'>) }));
  } catch (error) {
    console.warn('Events fallback:', error);
    return [];
  }
}

export async function fetchPublishedArticles(): Promise<ArticleItem[]> {
  try {
    const q = query(collection(db, 'articles'), where('published', '==', true), limit(50));
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ArticleItem, 'id'>) }));
    return items.sort((a, b) => (b.dateLabel || '').localeCompare(a.dateLabel || ''));
  } catch (error) {
    console.warn('Articles fallback:', error);
    return [];
  }
}

export async function fetchPublishedGallery(): Promise<GalleryItem[]> {
  try {
    const q = query(collection(db, 'gallery'), where('published', '==', true), limit(60));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<GalleryItem, 'id'>) }));
  } catch (error) {
    console.warn('Gallery fallback:', error);
    return [];
  }
}

export async function fetchPublishedNotices(): Promise<NoticeItem[]> {
  try {
    const q = query(collection(db, 'notices'), where('published', '==', true), limit(50));
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<NoticeItem, 'id'>) }));
    return items.sort((a, b) => Number(b.pinned) - Number(a.pinned));
  } catch (error) {
    console.warn('Notices fallback:', error);
    return [];
  }
}

export async function fetchPublishedTeam(): Promise<TeamProfile[]> {
  try {
    const q = query(collection(db, 'team'), where('published', '==', true), limit(60));
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TeamProfile, 'id'>) }));
    return items.sort((a, b) => (a.orderIndex ?? 99) - (b.orderIndex ?? 99));
  } catch (error) {
    console.warn('Team fallback:', error);
    return [];
  }
}

export async function fetchPublishedAchievements(): Promise<AchievementItem[]> {
  try {
    const q = query(collection(db, 'achievements'), where('published', '==', true), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AchievementItem, 'id'>) }));
  } catch (error) {
    console.warn('Achievements fallback:', error);
    return [];
  }
}

export async function fetchPublishedDepartments(): Promise<Department[]> {
  try {
    const q = query(collection(db, 'departments'), where('published', '==', true), limit(40));
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Department, 'id'>) }));
    return items.sort((a, b) => (a.orderIndex ?? 99) - (b.orderIndex ?? 99));
  } catch (error) {
    console.warn('Departments fallback:', error);
    return [];
  }
}

export async function fetchPublishedGalleryAlbums(): Promise<GalleryAlbum[]> {
  try {
    const q = query(collection(db, 'galleryAlbums'), where('published', '==', true), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<GalleryAlbum, 'id'>) }));
  } catch (error) {
    console.warn('Gallery albums fallback:', error);
    return [];
  }
}

export async function fetchPublishedOfficialThings(): Promise<OfficialThingItem[]> {
  try {
    const q = query(collection(db, 'officialThings'), where('published', '==', true), limit(60));
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<OfficialThingItem, 'id'>),
    }));
    return items.sort((a, b) => (a.orderIndex ?? 99) - (b.orderIndex ?? 99));
  } catch (error) {
    console.warn('Official things fallback:', error);
    return [];
  }
}

export async function fetchPublishedVideos(): Promise<VideoItem[]> {
  try {
    const q = query(collection(db, 'videos'), where('published', '==', true), limit(60));
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<VideoItem, 'id'>) }));
    return items.sort((a, b) => (a.orderIndex ?? 99) - (b.orderIndex ?? 99));
  } catch (error) {
    console.warn('Videos fallback:', error);
    return [];
  }
}

export async function fetchPublishedSimulatorSongs(): Promise<SimulatorSong[]> {
  try {
    const q = query(collection(db, 'simulatorSongs'), where('published', '==', true), limit(80));
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<SimulatorSong, 'id'>),
    }));
    return items.sort((a, b) => (a.orderIndex ?? 99) - (b.orderIndex ?? 99));
  } catch (error) {
    console.warn('Simulator songs fallback:', error);
    return [];
  }
}

// ---- One-Time Member Registry Lookup & Duplicate Error ----
export interface AdminActor {
  uid: string;
  name: string;
}

export class DuplicateApplicationError extends Error {
  reason: 'already_member' | 'already_pending' | 'blocked_rejected' | 'blocked_removed';
  studentKey: string;
  displayName: string;
  membershipId: string;
  messageEn: string;
  messageBn: string;

  constructor(params: {
    reason: 'already_member' | 'already_pending' | 'blocked_rejected' | 'blocked_removed';
    studentKey: string;
    displayName: string;
    membershipId: string;
    messageEn: string;
    messageBn: string;
  }) {
    super(params.messageEn);
    this.name = 'DuplicateApplicationError';
    this.reason = params.reason;
    this.studentKey = params.studentKey;
    this.displayName = params.displayName;
    this.membershipId = params.membershipId;
    this.messageEn = params.messageEn;
    this.messageBn = params.messageBn;
  }
}

export async function fetchMemberRegistry(
  studentKey: string
): Promise<MemberRegistryRecord | null> {
  if (!studentKey || studentKey.length < 3) return null;
  try {
    const snap = await getDoc(doc(db, 'memberRegistry', studentKey));
    if (!snap.exists()) return null;
    return snap.data() as MemberRegistryRecord;
  } catch (error) {
    console.warn('Member registry lookup failed:', error);
    return null;
  }
}

// ---- Public Membership Application Submission (Atomic DB-Level Duplicate Prevention) ----
export async function submitMembershipApplication(
  payload: Omit<MembershipApplication, 'id' | 'status' | 'adminNotes' | 'createdAt' | 'updatedAt' | 'studentKey'>
): Promise<{ applicationId: string; studentKey: string }> {
  const id = makeDocId('app');
  const studentKey = computeStudentKey(
    payload.studentClass,
    payload.section,
    payload.studentId
  );
  const path = `applications/${id}`;
  const displayName = deriveDefaultDisplayName(payload.fullName);

  try {
    await runTransaction(db, async (tx) => {
      const regRef = doc(db, 'memberRegistry', studentKey);
      const regSnap = await tx.get(regRef);
      const existingReg = regSnap.exists() ? (regSnap.data() as MemberRegistryRecord) : null;

      const check = evaluateRegistrationBlock(existingReg);
      if (check.blocked && check.reason !== 'none') {
        throw new DuplicateApplicationError({
          reason: check.reason,
          studentKey,
          displayName: existingReg?.displayName || displayName,
          membershipId: existingReg?.membershipId || '',
          messageEn: check.messageEn,
          messageBn: check.messageBn,
        });
      }

      const appRef = doc(db, 'applications', id);
      tx.set(appRef, {
        referenceNumber: payload.referenceNumber,
        studentKey,
        fullName: payload.fullName.trim(),
        studentId: payload.studentId.trim(),
        studentClass: payload.studentClass.trim(),
        section: payload.section.trim(),
        contactNumber: payload.contactNumber.trim(),
        email: payload.email.trim(),
        interests: payload.interests.slice(0, 10),
        preferredDepartment: payload.preferredDepartment.trim(),
        hasParticipated: Boolean(payload.hasParticipated),
        experienceDetails: payload.experienceDetails.trim(),
        motivation: payload.motivation.trim(),
        skillsToDevelop: payload.skillsToDevelop.trim(),
        consentAccepted: true,
        guardianConsentConfirmed: true,
        status: 'pending',
        adminNotes: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      if (existingReg) {
        // Re-applying after admin explicitly set allowReapply = true on a rejected/removed record.
        tx.update(regRef, {
          displayName,
          membershipId: '',
          status: 'pending',
          allowReapply: false,
          latestApplicationId: id,
          updatedAt: serverTimestamp(),
        });
      } else {
        tx.set(regRef, {
          studentKey,
          displayName,
          membershipId: '',
          status: 'pending',
          allowReapply: false,
          latestApplicationId: id,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    });

    return { applicationId: id, studentKey };
  } catch (error) {
    if (error instanceof DuplicateApplicationError) {
      throw error;
    }
    // If two simultaneous requests race on the same studentKey and one hits permission-denied,
    // re-check the registry so we surface the exact friendly duplicate message.
    const latestReg = await fetchMemberRegistry(studentKey);
    const check = evaluateRegistrationBlock(latestReg);
    if (check.blocked && check.reason !== 'none') {
      throw new DuplicateApplicationError({
        reason: check.reason,
        studentKey,
        displayName: latestReg?.displayName || displayName,
        membershipId: latestReg?.membershipId || '',
        messageEn: check.messageEn,
        messageBn: check.messageBn,
      });
    }
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// ---- Public Contact Message Submission ----
export async function submitContactMessage(
  payload: Pick<ContactMessage, 'senderName' | 'senderEmail' | 'subject' | 'message'>
): Promise<string> {
  const id = makeDocId('msg');
  const path = `contactMessages/${id}`;
  try {
    await setDoc(doc(db, 'contactMessages', id), {
      senderName: payload.senderName.trim(),
      senderEmail: payload.senderEmail.trim(),
      subject: payload.subject.trim(),
      message: payload.message.trim(),
      status: 'new',
      createdAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// ---- Admin Role Verification ----
export async function fetchAdminRecord(uid: string): Promise<AdminUser | null> {
  const path = `admins/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    if (!snap.exists()) return null;
    return { id: snap.id, ...(snap.data() as Omit<AdminUser, 'id'>) };
  } catch (error) {
    console.warn('Admin record lookup failed:', error);
    return null;
  }
}

export async function listAdmins(): Promise<AdminUser[]> {
  try {
    const snap = await getDocs(query(collection(db, 'admins'), limit(50)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AdminUser, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'admins');
  }
}

export async function addAdminRecord(
  uid: string,
  email: string,
  displayName: string,
  role: 'owner' | 'admin',
  addedByUid: string
): Promise<void> {
  const safeUid = uid.trim();
  try {
    await setDoc(doc(db, 'admins', safeUid), {
      uid: safeUid,
      email: email.trim(),
      displayName: displayName.trim(),
      role,
      addedBy: addedByUid,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `admins/${safeUid}`);
  }
}

export async function updateAdminRecord(
  uid: string,
  displayName: string,
  role: 'owner' | 'admin'
): Promise<void> {
  const safeUid = uid.trim();
  try {
    await updateDoc(doc(db, 'admins', safeUid), {
      displayName: displayName.trim(),
      role,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `admins/${safeUid}`);
  }
}

export async function removeAdminRecord(uid: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'admins', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `admins/${uid}`);
  }
}

// ---- Admin CRUD: Applications ----
export async function listApplicationsAdmin(): Promise<MembershipApplication[]> {
  try {
    const snap = await getDocs(query(collection(db, 'applications'), limit(200)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<MembershipApplication, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'applications');
  }
}

export async function updateApplicationAdmin(
  id: string,
  status: 'pending' | 'approved' | 'rejected',
  adminNotes: string
): Promise<void> {
  try {
    await updateDoc(doc(db, 'applications', id), {
      status,
      adminNotes: adminNotes.slice(0, 1500),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `applications/${id}`);
  }
}

export async function updateApplicationDetailsAdmin(
  id: string,
  updates: {
    status: 'pending' | 'approved' | 'rejected';
    adminNotes: string;
    studentClass: string;
    section: string;
    preferredDepartment: string;
    contactNumber: string;
    email: string;
  }
): Promise<void> {
  try {
    await updateDoc(doc(db, 'applications', id), {
      status: updates.status,
      adminNotes: updates.adminNotes.slice(0, 1500),
      studentClass: updates.studentClass.trim().slice(0, 20),
      section: updates.section.trim().slice(0, 20),
      preferredDepartment: updates.preferredDepartment.trim().slice(0, 80),
      contactNumber: updates.contactNumber.trim().slice(0, 24),
      email: updates.email.trim().slice(0, 180),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `applications/${id}`);
  }
}

export async function deleteApplicationAdmin(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'applications', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `applications/${id}`);
  }
}

// ---- Admin CRUD: Members & Atomic Lifecycle Management ----
function makeAuditLogDoc(
  action: MemberAuditAction,
  actor: AdminActor,
  params: {
    memberId?: string;
    applicationId?: string;
    studentKey: string;
    membershipId?: string;
    displayName: string;
    note?: string;
  }
) {
  return {
    action,
    memberId: (params.memberId || '').slice(0, 128),
    applicationId: (params.applicationId || '').slice(0, 128),
    studentKey: params.studentKey,
    membershipId: (params.membershipId || '').slice(0, 40),
    displayName: (params.displayName || 'Member').trim().slice(0, 120),
    note: (params.note || '').trim().slice(0, 500),
    performedByUid: actor.uid,
    performedByName: (actor.name || 'Admin').trim().slice(0, 120),
    createdAt: serverTimestamp(),
  };
}

export async function listMembersAdmin(): Promise<ClubMember[]> {
  try {
    const snap = await getDocs(query(collection(db, 'members'), limit(300)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ClubMember, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'members');
  }
}

export async function listMemberAuditLogsAdmin(): Promise<MemberAuditLog[]> {
  try {
    const snap = await getDocs(query(collection(db, 'memberAuditLogs'), limit(100)));
    const items = snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<MemberAuditLog, 'id'>),
    }));
    return items.sort((a, b) => {
      const ta = typeof (a.createdAt as { toMillis?: () => number })?.toMillis === 'function'
        ? (a.createdAt as { toMillis: () => number }).toMillis()
        : 0;
      const tb = typeof (b.createdAt as { toMillis?: () => number })?.toMillis === 'function'
        ? (b.createdAt as { toMillis: () => number }).toMillis()
        : 0;
      return tb - ta;
    });
  } catch (error) {
    console.warn('Could not load member audit logs:', error);
    return [];
  }
}

export async function syncApplicationRegistryStatusAdmin(
  app: MembershipApplication,
  nextStatus: 'pending' | 'approved' | 'rejected',
  allowReapply: boolean,
  actor: AdminActor,
  note?: string
): Promise<void> {
  const studentKey =
    app.studentKey || computeStudentKey(app.studentClass, app.section, app.studentId);
  const displayName = deriveDefaultDisplayName(app.fullName);
  try {
    await runTransaction(db, async (tx) => {
      const regRef = doc(db, 'memberRegistry', studentKey);
      const regSnap = await tx.get(regRef);
      if (nextStatus === 'approved') {
        // Approval activation happens through approveApplicationAndActivateMember.
        return;
      }
      if (regSnap.exists()) {
        const cur = regSnap.data() as MemberRegistryRecord;
        // Never overwrite an active approved member record via a rejected/pending application click.
        if (cur.status === 'approved' && nextStatus !== 'rejected') {
          return;
        }
        tx.update(regRef, {
          status: nextStatus,
          membershipId: nextStatus === 'pending' ? '' : cur.membershipId || '',
          allowReapply: nextStatus === 'rejected' ? Boolean(allowReapply) : false,
          latestApplicationId: app.id,
          updatedAt: serverTimestamp(),
        });
      } else {
        tx.set(regRef, {
          studentKey,
          displayName,
          membershipId: '',
          status: nextStatus,
          allowReapply: nextStatus === 'rejected' ? Boolean(allowReapply) : false,
          latestApplicationId: app.id,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      const logRef = doc(db, 'memberAuditLogs', makeDocId('aud'));
      tx.set(
        logRef,
        makeAuditLogDoc(nextStatus === 'rejected' ? 'rejected' : 'pending', actor, {
          applicationId: app.id,
          studentKey,
          displayName,
          note:
            note ||
            (nextStatus === 'rejected'
              ? `Application ${app.referenceNumber} rejected (${allowReapply ? 're-apply allowed' : 're-apply closed'}).`
              : `Application ${app.referenceNumber} marked pending.`),
        })
      );
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `memberRegistry/${studentKey}`);
  }
}

export async function approveApplicationAndActivateMember(
  app: MembershipApplication,
  overrides: {
    displayName?: string;
    membershipId?: string;
    studentClass?: string;
    section?: string;
    department?: string;
    contactNumber?: string;
    email?: string;
    adminNotes?: string;
    joinedLabel?: string;
  },
  existingMembers: ClubMember[],
  actor: AdminActor
): Promise<{ memberId: string; membershipId: string; studentKey: string; displayName: string }> {
  const studentClass = (overrides.studentClass ?? app.studentClass).trim().slice(0, 20);
  const section = (overrides.section ?? app.section).trim().slice(0, 20);
  const studentId = app.studentId.trim().slice(0, 40);
  const department = (overrides.department ?? app.preferredDepartment).trim().slice(0, 120);
  const contactNumber = (overrides.contactNumber ?? app.contactNumber).trim().slice(0, 24);
  const email = (overrides.email ?? app.email ?? '').trim().slice(0, 180);
  const adminNotes = (overrides.adminNotes ?? app.adminNotes ?? '').slice(0, 1500);
  const displayName =
    (overrides.displayName ?? deriveDefaultDisplayName(app.fullName)).trim().slice(0, 120) ||
    deriveDefaultDisplayName(app.fullName);
  const studentKey = app.studentKey || computeStudentKey(studentClass, section, studentId);

  const existingMember = existingMembers.find(
    (m) =>
      m.applicationId === app.id ||
      (m.studentKey && m.studentKey === studentKey) ||
      computeStudentKey(m.studentClass, m.section, m.studentId) === studentKey
  );

  const usedIds = new Set(
    existingMembers
      .filter((m) => m.id !== existingMember?.id)
      .map((m) => (m.membershipId || '').trim().toUpperCase())
      .filter(Boolean)
  );

  let membershipId = (overrides.membershipId || existingMember?.membershipId || '').trim().toUpperCase();
  if (!membershipId || !isValidMembershipId(membershipId)) {
    membershipId = generateMembershipId();
    while (usedIds.has(membershipId)) {
      membershipId = generateMembershipId();
    }
  } else if (usedIds.has(membershipId)) {
    throw new Error(`Membership ID ${membershipId} is already assigned to another member.`);
  }

  const memberId = existingMember?.id || makeDocId('mbr');
  const joinedLabel =
    (overrides.joinedLabel || existingMember?.joinedLabel || '').trim().slice(0, 60) ||
    new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' });

  try {
    await runTransaction(db, async (tx) => {
      const appRef = doc(db, 'applications', app.id);
      const memberRef = doc(db, 'members', memberId);
      const regRef = doc(db, 'memberRegistry', studentKey);
      const regSnap = await tx.get(regRef);

      tx.update(appRef, {
        studentKey,
        studentClass,
        section,
        preferredDepartment: department,
        contactNumber,
        email,
        status: 'approved',
        adminNotes,
        updatedAt: serverTimestamp(),
      });

      const memberData = {
        fullName: app.fullName.trim().slice(0, 120),
        displayName,
        membershipId,
        studentKey,
        studentId,
        studentClass,
        section,
        department,
        contactNumber,
        email,
        applicationId: app.id,
        joinedLabel,
        active: true,
        memberStatus: 'active' as MemberLifecycleStatus,
        allowReapply: false,
        updatedAt: serverTimestamp(),
      };

      if (existingMember) {
        tx.update(memberRef, memberData);
      } else {
        tx.set(memberRef, {
          ...memberData,
          createdAt: serverTimestamp(),
        });
      }

      if (regSnap.exists()) {
        tx.update(regRef, {
          displayName,
          membershipId,
          status: 'approved',
          allowReapply: false,
          latestApplicationId: app.id,
          updatedAt: serverTimestamp(),
        });
      } else {
        tx.set(regRef, {
          studentKey,
          displayName,
          membershipId,
          status: 'approved',
          allowReapply: false,
          latestApplicationId: app.id,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      tx.set(
        doc(db, 'memberAuditLogs', makeDocId('aud')),
        makeAuditLogDoc('approved', actor, {
          memberId,
          applicationId: app.id,
          studentKey,
          membershipId,
          displayName,
          note: `Approved application ${app.referenceNumber} and activated member ${membershipId}.`,
        })
      );
    });

    return { memberId, membershipId, studentKey, displayName };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `members/${memberId}`);
  }
}

export async function createMemberFromApplication(app: MembershipApplication): Promise<string> {
  const res = await approveApplicationAndActivateMember(
    app,
    {},
    [],
    { uid: 'admin', name: 'Admin' }
  );
  return res.memberId;
}

export async function createMemberManually(
  input: {
    fullName: string;
    displayName: string;
    membershipId?: string;
    studentId: string;
    studentClass: string;
    section: string;
    department: string;
    contactNumber: string;
    email: string;
    joinedLabel: string;
    active: boolean;
  },
  existingMembers: ClubMember[],
  actor: AdminActor
): Promise<{ memberId: string; membershipId: string; studentKey: string }> {
  const fullName = input.fullName.trim().slice(0, 120);
  const displayName = (input.displayName.trim() || fullName).slice(0, 120);
  const studentId = input.studentId.trim().slice(0, 40);
  const studentClass = input.studentClass.trim().slice(0, 20);
  const section = input.section.trim().slice(0, 20);
  const department = input.department.trim().slice(0, 120);
  const contactNumber = input.contactNumber.trim().slice(0, 24);
  const email = input.email.trim().slice(0, 180);
  const joinedLabel =
    input.joinedLabel.trim().slice(0, 60) ||
    new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
  const studentKey = computeStudentKey(studentClass, section, studentId);

  const duplicateMember = existingMembers.find(
    (m) =>
      (m.studentKey && m.studentKey === studentKey) ||
      computeStudentKey(m.studentClass, m.section, m.studentId) === studentKey
  );
  if (duplicateMember) {
    throw new Error(
      `A member record already exists for ${studentClass} (${section}) Roll ${studentId} (${duplicateMember.fullName}). Edit or reactivate the existing record instead.`
    );
  }

  const usedIds = new Set(
    existingMembers.map((m) => (m.membershipId || '').trim().toUpperCase()).filter(Boolean)
  );
  let membershipId = (input.membershipId || '').trim().toUpperCase();
  if (!membershipId) {
    membershipId = generateMembershipId();
    while (usedIds.has(membershipId)) {
      membershipId = generateMembershipId();
    }
  } else {
    if (!isValidMembershipId(membershipId)) {
      throw new Error('Membership ID must follow the format AVL-MBR-YYYY-XXXXXX (e.g. AVL-MBR-2026-AB12CD).');
    }
    if (usedIds.has(membershipId)) {
      throw new Error(`Membership ID ${membershipId} is already in use.`);
    }
  }

  const memberId = makeDocId('mbr');
  const memberStatus: MemberLifecycleStatus = input.active ? 'active' : 'inactive';

  try {
    await runTransaction(db, async (tx) => {
      const regRef = doc(db, 'memberRegistry', studentKey);
      const regSnap = await tx.get(regRef);

      tx.set(doc(db, 'members', memberId), {
        fullName,
        displayName,
        membershipId,
        studentKey,
        studentId,
        studentClass,
        section,
        department,
        contactNumber,
        email,
        applicationId: '',
        joinedLabel,
        active: Boolean(input.active),
        memberStatus,
        allowReapply: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      if (regSnap.exists()) {
        tx.update(regRef, {
          displayName,
          membershipId: input.active ? membershipId : '',
          status: input.active ? 'approved' : 'removed',
          allowReapply: false,
          updatedAt: serverTimestamp(),
        });
      } else {
        tx.set(regRef, {
          studentKey,
          displayName,
          membershipId: input.active ? membershipId : '',
          status: input.active ? 'approved' : 'removed',
          allowReapply: false,
          latestApplicationId: '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      tx.set(
        doc(db, 'memberAuditLogs', makeDocId('aud')),
        makeAuditLogDoc('manual_create', actor, {
          memberId,
          studentKey,
          membershipId,
          displayName,
          note: `Manually added member ${fullName} (${studentClass} ${section} Roll ${studentId}).`,
        })
      );
    });

    return { memberId, membershipId, studentKey };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `members/${memberId}`);
  }
}

export async function updateMemberAdmin(
  id: string,
  updates: {
    fullName: string;
    displayName?: string;
    membershipId?: string;
    studentClass: string;
    section: string;
    department: string;
    contactNumber: string;
    email: string;
    joinedLabel: string;
    active: boolean;
    memberStatus?: MemberLifecycleStatus;
    allowReapply?: boolean;
  },
  existingMember?: ClubMember,
  allMembers?: ClubMember[],
  actor?: AdminActor
): Promise<void> {
  const fullName = updates.fullName.trim().slice(0, 120);
  const displayName = (updates.displayName ?? existingMember?.displayName ?? fullName)
    .trim()
    .slice(0, 120);
  const studentClass = updates.studentClass.trim().slice(0, 20);
  const section = updates.section.trim().slice(0, 20);
  const department = updates.department.trim().slice(0, 120);
  const contactNumber = updates.contactNumber.trim().slice(0, 24);
  const email = updates.email.trim().slice(0, 180);
  const joinedLabel = updates.joinedLabel.trim().slice(0, 60);
  const active = Boolean(updates.active);
  const memberStatus: MemberLifecycleStatus =
    updates.memberStatus || (active ? 'active' : 'inactive');
  const allowReapply = active ? false : Boolean(updates.allowReapply ?? existingMember?.allowReapply ?? false);

  let membershipId = (updates.membershipId ?? existingMember?.membershipId ?? '').trim().toUpperCase();
  if (membershipId) {
    if (!isValidMembershipId(membershipId)) {
      throw new Error('Membership ID must follow the format AVL-MBR-YYYY-XXXXXX.');
    }
    if (allMembers) {
      const collision = allMembers.find(
        (m) => m.id !== id && (m.membershipId || '').trim().toUpperCase() === membershipId
      );
      if (collision) {
        throw new Error(`Membership ID ${membershipId} is already assigned to ${collision.fullName}.`);
      }
    }
  } else if (existingMember) {
    membershipId = generateMembershipId();
  }

  const studentId = existingMember?.studentId || '';
  const studentKey =
    existingMember?.studentKey ||
    (studentId ? computeStudentKey(studentClass, section, studentId) : '');

  try {
    await runTransaction(db, async (tx) => {
      const memberRef = doc(db, 'members', id);
      const patch: Record<string, unknown> = {
        fullName,
        displayName,
        studentClass,
        section,
        department,
        contactNumber,
        email,
        joinedLabel,
        active,
        memberStatus,
        allowReapply,
        updatedAt: serverTimestamp(),
      };
      if (membershipId) patch.membershipId = membershipId;
      if (studentKey) patch.studentKey = studentKey;
      tx.update(memberRef, patch);

      if (studentKey) {
        const regRef = doc(db, 'memberRegistry', studentKey);
        const regSnap = await tx.get(regRef);
        const regStatus = active ? 'approved' : 'removed';
        if (regSnap.exists()) {
          tx.update(regRef, {
            displayName,
            membershipId: active ? membershipId : '',
            status: regStatus,
            allowReapply,
            updatedAt: serverTimestamp(),
          });
        } else {
          tx.set(regRef, {
            studentKey,
            displayName,
            membershipId: active ? membershipId : '',
            status: regStatus,
            allowReapply,
            latestApplicationId: existingMember?.applicationId || '',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      }

      if (actor && studentKey) {
        tx.set(
          doc(db, 'memberAuditLogs', makeDocId('aud')),
          makeAuditLogDoc('edited', actor, {
            memberId: id,
            applicationId: existingMember?.applicationId || '',
            studentKey,
            membershipId,
            displayName,
            note: `Updated member profile (${memberStatus}, re-apply ${allowReapply ? 'allowed' : 'closed'}).`,
          })
        );
      }
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `members/${id}`);
  }
}

/**
 * Removes a member from active club status WITHOUT deleting historical application or member records.
 * Lets the admin control whether that student is permitted to submit a new application later.
 */
export async function removeMemberPreserveHistoryAdmin(
  member: ClubMember,
  options: { allowReapply: boolean; note?: string },
  actor: AdminActor
): Promise<void> {
  const studentKey =
    member.studentKey || computeStudentKey(member.studentClass, member.section, member.studentId);
  const displayName = (member.displayName || member.fullName).trim().slice(0, 120);

  try {
    await runTransaction(db, async (tx) => {
      const memberRef = doc(db, 'members', member.id);
      const regRef = doc(db, 'memberRegistry', studentKey);
      const regSnap = await tx.get(regRef);

      tx.update(memberRef, {
        active: false,
        memberStatus: 'removed',
        allowReapply: Boolean(options.allowReapply),
        studentKey,
        removedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      if (regSnap.exists()) {
        tx.update(regRef, {
          status: 'removed',
          membershipId: '',
          allowReapply: Boolean(options.allowReapply),
          updatedAt: serverTimestamp(),
        });
      } else {
        tx.set(regRef, {
          studentKey,
          displayName,
          membershipId: '',
          status: 'removed',
          allowReapply: Boolean(options.allowReapply),
          latestApplicationId: member.applicationId || '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      tx.set(
        doc(db, 'memberAuditLogs', makeDocId('aud')),
        makeAuditLogDoc('removed', actor, {
          memberId: member.id,
          applicationId: member.applicationId || '',
          studentKey,
          membershipId: member.membershipId || '',
          displayName,
          note:
            options.note?.trim() ||
            `Removed from active membership (${options.allowReapply ? 're-apply allowed' : 're-apply blocked'}).`,
        })
      );
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `members/${member.id}`);
  }
}

export async function reactivateMemberAdmin(
  member: ClubMember,
  allMembers: ClubMember[],
  actor: AdminActor
): Promise<string> {
  const studentKey =
    member.studentKey || computeStudentKey(member.studentClass, member.section, member.studentId);
  const displayName = (member.displayName || member.fullName).trim().slice(0, 120);
  const usedIds = new Set(
    allMembers
      .filter((m) => m.id !== member.id)
      .map((m) => (m.membershipId || '').trim().toUpperCase())
      .filter(Boolean)
  );
  let membershipId = (member.membershipId || '').trim().toUpperCase();
  if (!membershipId || !isValidMembershipId(membershipId) || usedIds.has(membershipId)) {
    membershipId = generateMembershipId();
    while (usedIds.has(membershipId)) {
      membershipId = generateMembershipId();
    }
  }

  try {
    await runTransaction(db, async (tx) => {
      const memberRef = doc(db, 'members', member.id);
      const regRef = doc(db, 'memberRegistry', studentKey);
      const regSnap = await tx.get(regRef);

      tx.update(memberRef, {
        active: true,
        memberStatus: 'active',
        allowReapply: false,
        membershipId,
        displayName,
        studentKey,
        updatedAt: serverTimestamp(),
      });

      if (regSnap.exists()) {
        tx.update(regRef, {
          displayName,
          membershipId,
          status: 'approved',
          allowReapply: false,
          updatedAt: serverTimestamp(),
        });
      } else {
        tx.set(regRef, {
          studentKey,
          displayName,
          membershipId,
          status: 'approved',
          allowReapply: false,
          latestApplicationId: member.applicationId || '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      tx.set(
        doc(db, 'memberAuditLogs', makeDocId('aud')),
        makeAuditLogDoc('reactivated', actor, {
          memberId: member.id,
          applicationId: member.applicationId || '',
          studentKey,
          membershipId,
          displayName,
          note: `Reactivated active club membership (${membershipId}).`,
        })
      );
    });
    return membershipId;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `members/${member.id}`);
  }
}

export async function syncLegacyMembersRegistryAdmin(
  members: ClubMember[],
  actor: AdminActor
): Promise<number> {
  const usedIds = new Set(
    members.map((m) => (m.membershipId || '').trim().toUpperCase()).filter(Boolean)
  );
  let synced = 0;

  for (const m of members) {
    const needsSync = !m.studentKey || !m.membershipId || !m.displayName;
    if (!needsSync) continue;

    const studentKey = m.studentKey || computeStudentKey(m.studentClass, m.section, m.studentId);
    const displayName = (m.displayName || deriveDefaultDisplayName(m.fullName)).slice(0, 120);
    let membershipId = (m.membershipId || '').trim().toUpperCase();
    if (!membershipId || !isValidMembershipId(membershipId)) {
      membershipId = generateMembershipId();
      while (usedIds.has(membershipId)) {
        membershipId = generateMembershipId();
      }
      usedIds.add(membershipId);
    }

    await runTransaction(db, async (tx) => {
      const regRef = doc(db, 'memberRegistry', studentKey);
      const regSnap = await tx.get(regRef);
      const isRemoved = m.memberStatus === 'removed';
      const active = Boolean(m.active) && !isRemoved;

      tx.update(doc(db, 'members', m.id), {
        studentKey,
        membershipId,
        displayName,
        memberStatus: isRemoved ? 'removed' : active ? 'active' : 'inactive',
        allowReapply: Boolean(m.allowReapply),
        updatedAt: serverTimestamp(),
      });

      if (regSnap.exists()) {
        tx.update(regRef, {
          displayName,
          membershipId: active ? membershipId : '',
          status: active ? 'approved' : 'removed',
          allowReapply: Boolean(m.allowReapply),
          updatedAt: serverTimestamp(),
        });
      } else {
        tx.set(regRef, {
          studentKey,
          displayName,
          membershipId: active ? membershipId : '',
          status: active ? 'approved' : 'removed',
          allowReapply: Boolean(m.allowReapply),
          latestApplicationId: m.applicationId || '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      tx.set(
        doc(db, 'memberAuditLogs', makeDocId('aud')),
        makeAuditLogDoc('registry_synced', actor, {
          memberId: m.id,
          applicationId: m.applicationId || '',
          studentKey,
          membershipId,
          displayName,
          note: `Synced legacy member record into one-time registry (${membershipId}).`,
        })
      );
    });
    synced++;
  }
  return synced;
}

export async function deleteMemberAdmin(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'members', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `members/${id}`);
  }
}

// ---- Admin CRUD: Contact Messages ----
export async function listContactMessagesAdmin(): Promise<ContactMessage[]> {
  try {
    const snap = await getDocs(query(collection(db, 'contactMessages'), limit(100)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ContactMessage, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'contactMessages');
  }
}

export async function markContactMessageReviewed(id: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'contactMessages', id), { status: 'reviewed' });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `contactMessages/${id}`);
  }
}

export async function deleteContactMessageAdmin(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'contactMessages', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `contactMessages/${id}`);
  }
}

// ---- Admin Generic Content CRUD ----
export async function listAllAdmin<T extends { id: string }>(colName: string): Promise<T[]> {
  try {
    const snap = await getDocs(query(collection(db, colName), limit(100)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<T, 'id'>) } as T));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colName);
  }
}

export async function upsertAdminDoc<T extends Record<string, unknown>>(
  colName: string,
  existingId: string | null,
  data: T
): Promise<string> {
  const id = existingId || makeDocId(colName.slice(0, 3));
  const path = `${colName}/${id}`;
  const cleanData = stripUndefinedFields(data);
  try {
    if (existingId) {
      await updateDoc(doc(db, colName, id), {
        ...cleanData,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, colName, id), {
        ...cleanData,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function togglePublishedAdmin(
  colName: string,
  id: string,
  published: boolean
): Promise<void> {
  try {
    await updateDoc(doc(db, colName, id), {
      published,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${colName}/${id}`);
  }
}

export async function deleteAdminDoc(colName: string, id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, colName, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${colName}/${id}`);
  }
}

export interface BatchDeleteDemoResult {
  deleted: Array<{ collection: string; id: string }>;
  skippedProtected: number;
  failed: Array<{ collection: string; id: string; error: string }>;
}

/**
 * Permanently deletes verified demo records from Firestore in safe chunks.
 * Strictly refuses to delete `departments` or any non-content collection.
 */
export async function deleteDemoRecordsBatch(
  items: Array<{ collection: string; id: string }>
): Promise<BatchDeleteDemoResult> {
  const { allowed, skippedProtected } = filterDeletableDemoRefs(items);
  const deleted: Array<{ collection: string; id: string }> = [];
  const failed: Array<{ collection: string; id: string; error: string }> = [];

  const CHUNK_SIZE = 400;
  for (let i = 0; i < allowed.length; i += CHUNK_SIZE) {
    const chunk = allowed.slice(i, i + CHUNK_SIZE);
    try {
      const batch = writeBatch(db);
      chunk.forEach((item) => {
        batch.delete(doc(db, item.collection, item.id));
      });
      await batch.commit();
      deleted.push(...chunk);
    } catch {
      // Fall back to per-document deletes so we report exact successes and failures.
      for (const item of chunk) {
        try {
          await deleteDoc(doc(db, item.collection, item.id));
          deleted.push(item);
        } catch (err) {
          failed.push({
            collection: item.collection,
            id: item.id,
            error: err instanceof Error ? err.message : String(err),
          });
        }
      }
    }
  }

  return { deleted, skippedProtected, failed };
}

// ---- Explicit One-Click Seed Sample Content (Admin-Only, Guarded) ----
async function writeSeedDocPreservingCreatedAt(
  batch: ReturnType<typeof writeBatch>,
  colName: string,
  docId: string,
  data: Record<string, unknown>
): Promise<void> {
  const ref = doc(db, colName, docId);
  const snap = await getDoc(ref);
  const cleanData = stripUndefinedFields(data);
  if (snap.exists()) {
    batch.set(ref, { ...cleanData, updatedAt: serverTimestamp() }, { merge: true });
  } else {
    batch.set(ref, {
      ...cleanData,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
}

export async function seedDepartmentsToFirestore(): Promise<void> {
  try {
    const batch = writeBatch(db);
    await Promise.all(
      DEPARTMENTS.map((dept, idx) =>
        writeSeedDocPreservingCreatedAt(batch, 'departments', dept.id, {
          slug: dept.slug,
          nameEn: dept.nameEn,
          nameBn: dept.nameBn,
          shortDescEn: dept.shortDescEn,
          shortDescBn: dept.shortDescBn,
          fullDescEn: dept.fullDescEn,
          fullDescBn: dept.fullDescBn,
          activitiesEn: dept.activitiesEn,
          activitiesBn: dept.activitiesBn,
          skillsEn: dept.skillsEn,
          skillsBn: dept.skillsBn,
          imageUrl: dept.imageUrl,
          orderIndex: dept.orderIndex ?? idx + 1,
          published: true,
          isSample: false,
        })
      )
    );
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'batch-seed-departments');
  }
}

export async function seedInitialContentToFirestore(uid: string): Promise<void> {
  try {
    const batch = writeBatch(db);

    const sanitizedSiteContent = sanitizeSiteContentPayload(DEFAULT_SITE_CONTENT, uid);
    batch.set(
      doc(db, 'siteContent', 'main'),
      {
        ...sanitizedSiteContent,
        updatedAt: serverTimestamp(),
        updatedBy: uid,
      },
      { merge: true }
    );

    const tasks: Promise<void>[] = [];

    DEPARTMENTS.forEach((dept, idx) => {
      tasks.push(
        writeSeedDocPreservingCreatedAt(batch, 'departments', dept.id, {
          slug: dept.slug,
          nameEn: dept.nameEn,
          nameBn: dept.nameBn,
          shortDescEn: dept.shortDescEn,
          shortDescBn: dept.shortDescBn,
          fullDescEn: dept.fullDescEn,
          fullDescBn: dept.fullDescBn,
          activitiesEn: dept.activitiesEn,
          activitiesBn: dept.activitiesBn,
          skillsEn: dept.skillsEn,
          skillsBn: dept.skillsBn,
          imageUrl: dept.imageUrl,
          orderIndex: dept.orderIndex ?? idx + 1,
          published: true,
          isSample: false,
        })
      );
    });

    INITIAL_SAMPLE_EVENTS.forEach((ev, idx) => {
      tasks.push(
        writeSeedDocPreservingCreatedAt(batch, 'events', `sample-event-${idx + 1}`, { ...ev })
      );
    });

    INITIAL_SAMPLE_ARTICLES.forEach((art, idx) => {
      tasks.push(
        writeSeedDocPreservingCreatedAt(batch, 'articles', `sample-article-${idx + 1}`, { ...art })
      );
    });

    INITIAL_SAMPLE_GALLERY.forEach((g, idx) => {
      tasks.push(
        writeSeedDocPreservingCreatedAt(batch, 'gallery', `sample-gallery-${idx + 1}`, { ...g })
      );
    });

    INITIAL_SAMPLE_GALLERY_ALBUMS.forEach((alb, idx) => {
      tasks.push(
        writeSeedDocPreservingCreatedAt(batch, 'galleryAlbums', `sample-album-${idx + 1}`, {
          ...alb,
        })
      );
    });

    INITIAL_SAMPLE_NOTICES.forEach((n, idx) => {
      tasks.push(
        writeSeedDocPreservingCreatedAt(batch, 'notices', `sample-notice-${idx + 1}`, { ...n })
      );
    });

    INITIAL_TEAM_PLACEHOLDERS.forEach((t, idx) => {
      tasks.push(
        writeSeedDocPreservingCreatedAt(batch, 'team', `placeholder-team-${idx + 1}`, { ...t })
      );
    });

    INITIAL_SAMPLE_ACHIEVEMENTS.forEach((a, idx) => {
      tasks.push(
        writeSeedDocPreservingCreatedAt(batch, 'achievements', `sample-achievement-${idx + 1}`, {
          ...a,
        })
      );
    });

    await Promise.all(tasks);
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'batch-seed');
  }
}

export async function seedSimulatorSongsToFirestore(): Promise<void> {
  try {
    const batch = writeBatch(db);
    await Promise.all(
      SEED_SIMULATOR_SONGS.map((song, idx) =>
        writeSeedDocPreservingCreatedAt(batch, 'simulatorSongs', `seed-song-${idx + 1}`, {
          ...song,
        })
      )
    );
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'batch-seed-simulator-songs');
  }
}
