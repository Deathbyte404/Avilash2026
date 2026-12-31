import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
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
  MembershipApplication,
  NoticeItem,
  SiteContent,
  TeamProfile,
} from '../types';

function makeDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}-${Date.now()}-${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

// ---- Site Content ----
export async function fetchSiteContent(): Promise<SiteContent> {
  try {
    const snap = await getDoc(doc(db, 'siteContent', 'main'));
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
    const snap = await getDoc(doc(db, 'siteContent', 'main'));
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

// ---- Public Membership Application Submission ----
export async function submitMembershipApplication(
  payload: Omit<MembershipApplication, 'id' | 'status' | 'adminNotes' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const id = makeDocId('app');
  const path = `applications/${id}`;
  try {
    await setDoc(doc(db, 'applications', id), {
      referenceNumber: payload.referenceNumber,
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
    return id;
  } catch (error) {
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

// ---- Admin CRUD: Members ----
export async function listMembersAdmin(): Promise<ClubMember[]> {
  try {
    const snap = await getDocs(query(collection(db, 'members'), limit(200)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ClubMember, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'members');
  }
}

export async function createMemberFromApplication(app: MembershipApplication): Promise<string> {
  const id = makeDocId('mbr');
  try {
    await setDoc(doc(db, 'members', id), {
      fullName: app.fullName,
      studentId: app.studentId,
      studentClass: app.studentClass,
      section: app.section,
      department: app.preferredDepartment,
      contactNumber: app.contactNumber,
      email: app.email,
      applicationId: app.id,
      joinedLabel: new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
      active: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `members/${id}`);
  }
}

export async function updateMemberAdmin(
  id: string,
  updates: {
    fullName: string;
    studentClass: string;
    section: string;
    department: string;
    contactNumber: string;
    email: string;
    joinedLabel: string;
    active: boolean;
  }
): Promise<void> {
  try {
    await updateDoc(doc(db, 'members', id), {
      fullName: updates.fullName.trim().slice(0, 120),
      studentClass: updates.studentClass.trim().slice(0, 20),
      section: updates.section.trim().slice(0, 20),
      department: updates.department.trim().slice(0, 80),
      contactNumber: updates.contactNumber.trim().slice(0, 24),
      email: updates.email.trim().slice(0, 180),
      joinedLabel: updates.joinedLabel.trim().slice(0, 60),
      active: Boolean(updates.active),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `members/${id}`);
  }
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
