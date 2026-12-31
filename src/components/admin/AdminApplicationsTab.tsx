import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Download,
  Eye,
  Save,
  Search,
  Trash2,
  UserPlus,
  XCircle,
} from 'lucide-react';
import {
  ALLOWED_CLASSES,
  applicationsToCsv,
  filterApplications,
  formatErrorForUser,
} from '../../utils/validation';
import {
  approveApplicationAndActivateMember,
  deleteApplicationAdmin,
  syncApplicationRegistryStatusAdmin,
  updateApplicationDetailsAdmin,
  type AdminActor,
} from '../../lib/firestoreService';
import { deriveDefaultDisplayName, generateMembershipId } from '../../utils/membership';
import { useApp } from '../../context/AppContext';
import { AppModal } from '../ui/AppModal';
import type { ApplicationStatus, ClubMember, MembershipApplication } from '../../types';

export function AdminApplicationsTab({
  applications,
  members,
  existingMemberAppIds,
  adminActor,
  onRefresh,
  onFeedback,
}: {
  applications: MembershipApplication[];
  members: ClubMember[];
  existingMemberAppIds: Set<string>;
  adminActor: AdminActor;
  onRefresh: () => Promise<void>;
  onFeedback: (msg: string, isError?: boolean) => void;
}) {
  const { departments } = useApp();
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('all');
  const [deptFilter, setDeptFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [activeApp, setActiveApp] = useState<MembershipApplication | null>(null);
  const [notesDraft, setNotesDraft] = useState('');
  const [classDraft, setClassDraft] = useState('');
  const [sectionDraft, setSectionDraft] = useState('');
  const [deptDraft, setDeptDraft] = useState('');
  const [phoneDraft, setPhoneDraft] = useState('');
  const [emailDraft, setEmailDraft] = useState('');
  const [displayNameDraft, setDisplayNameDraft] = useState('');
  const [membershipIdDraft, setMembershipIdDraft] = useState('');
  const [allowReapplyOnReject, setAllowReapplyOnReject] = useState(false);
  const [statusDraft, setStatusDraft] = useState<ApplicationStatus>('pending');
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const filtered = useMemo(
    () => filterApplications(applications, search, classFilter, deptFilter, statusFilter),
    [applications, search, classFilter, deptFilter, statusFilter]
  );

  const deptNames = useMemo(
    () =>
      Array.from(
        new Set([
          ...departments.map((d) => d.nameEn.replace(' Department', '').trim()).filter(Boolean),
          ...applications.map((a) => a.preferredDepartment).filter(Boolean),
        ])
      ),
    [departments, applications]
  );

  const modalDeptNames = useMemo(
    () => Array.from(new Set([...deptNames, ...(deptDraft ? [deptDraft] : [])])),
    [deptNames, deptDraft]
  );

  const handleExportCsv = () => {
    const csv = applicationsToCsv(filtered);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `avilash-applications-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onFeedback(`Exported ${filtered.length} application record(s) to CSV.`);
  };

  const openDetails = (app: MembershipApplication) => {
    const linkedMember = members.find((m) => m.applicationId === app.id);
    setActiveApp(app);
    setNotesDraft(app.adminNotes || '');
    setClassDraft(app.studentClass);
    setSectionDraft(app.section);
    setDeptDraft(app.preferredDepartment);
    setPhoneDraft(app.contactNumber);
    setEmailDraft(app.email || '');
    setDisplayNameDraft(linkedMember?.displayName || deriveDefaultDisplayName(app.fullName));
    setMembershipIdDraft(linkedMember?.membershipId || generateMembershipId());
    setAllowReapplyOnReject(false);
    setStatusDraft(app.status);
  };

  const applyUpdate = async (
    app: MembershipApplication,
    nextStatus: ApplicationStatus,
    alsoAddMember = false,
    overrides?: {
      studentClass: string;
      section: string;
      preferredDepartment: string;
      contactNumber: string;
      email: string;
      adminNotes: string;
      displayName?: string;
      membershipId?: string;
      allowReapply?: boolean;
    }
  ) => {
    const payload = overrides || {
      studentClass: app.studentClass,
      section: app.section,
      preferredDepartment: app.preferredDepartment,
      contactNumber: app.contactNumber,
      email: app.email || '',
      adminNotes: app.adminNotes || '',
    };

    setSaving(true);
    setBusyId(app.id);
    try {
      let extraMsg = '';
      if (alsoAddMember && nextStatus === 'approved') {
        const res = await approveApplicationAndActivateMember(
          app,
          {
            displayName: payload.displayName || deriveDefaultDisplayName(app.fullName),
            membershipId: payload.membershipId || undefined,
            studentClass: payload.studentClass,
            section: payload.section,
            department: payload.preferredDepartment,
            contactNumber: payload.contactNumber,
            email: payload.email,
            adminNotes: payload.adminNotes,
          },
          members,
          adminActor
        );
        extraMsg = ` and activated member ${res.displayName} (${res.membershipId})`;
      } else {
        await updateApplicationDetailsAdmin(app.id, {
          status: nextStatus,
          studentClass: payload.studentClass,
          section: payload.section,
          preferredDepartment: payload.preferredDepartment,
          contactNumber: payload.contactNumber,
          email: payload.email,
          adminNotes: payload.adminNotes,
        });
        await syncApplicationRegistryStatusAdmin(
          app,
          nextStatus,
          Boolean(payload.allowReapply),
          adminActor
        );
      }

      await onRefresh();
      if (activeApp && activeApp.id === app.id) {
        setActiveApp({
          ...app,
          ...payload,
          status: nextStatus,
        });
        setStatusDraft(nextStatus);
      }
      onFeedback(`Application ${app.referenceNumber} marked as ${nextStatus}${extraMsg}.`);
    } catch (err) {
      onFeedback(
        err instanceof Error && !String(err).includes('Firebase') ? err.message : formatErrorForUser(err),
        true
      );
    } finally {
      setSaving(false);
      setBusyId(null);
    }
  };

  const handleDelete = async (app: MembershipApplication) => {
    if (!window.confirm(`Permanently delete application ${app.referenceNumber}?`)) return;
    setSaving(true);
    setBusyId(app.id);
    try {
      await deleteApplicationAdmin(app.id);
      await onRefresh();
      setActiveApp(null);
      onFeedback(`Deleted application ${app.referenceNumber}.`);
    } catch (err) {
      onFeedback(formatErrorForUser(err), true);
    } finally {
      setSaving(false);
      setBusyId(null);
    }
  };

  const statusBadgeClass = (s: ApplicationStatus) => {
    if (s === 'approved') return 'bg-[#1E523A]/15 text-[#1E523A]';
    if (s === 'rejected') return 'bg-[#7B1E13]/15 text-[#7B1E13]';
    return 'bg-[#C6A15B]/25 text-[#641E32]';
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="bg-[#FCF9F2] border border-[#7B1E13]/25 p-4 rounded-sm flex flex-wrap gap-3 items-center justify-between">
        <div className="flex flex-wrap gap-2.5 flex-1 min-w-[240px]">
          <div className="relative flex-1 min-w-[180px] max-w-xs">
            <Search className="w-4 h-4 text-[#7B1E13] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, roll, or ref..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-[#7B1E13]/25 rounded-md focus:outline-none focus:border-[#641E32]"
            />
          </div>
          <select
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            aria-label="Filter by class"
            className="px-3 py-2 text-xs bg-white border border-[#7B1E13]/25 rounded-md"
          >
            <option value="all">All Classes</option>
            {ALLOWED_CLASSES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            aria-label="Filter by department"
            className="px-3 py-2 text-xs bg-white border border-[#7B1E13]/25 rounded-md"
          >
            <option value="all">All Departments</option>
            {deptNames.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by status"
            className="px-3 py-2 text-xs bg-white border border-[#7B1E13]/25 rounded-md"
          >
            <option value="all">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          disabled={filtered.length === 0}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#641E32] text-[#F8F3E9] hover:bg-[#3D1425] disabled:opacity-50 rounded-md cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          Export CSV
        </button>
      </div>

      {/* Applications List — visible inline approval controls with NO horizontal scroll cutoff */}
      <div className="bg-[#FCF9F2] border border-[#7B1E13]/25 rounded-sm overflow-hidden">
        {filtered.length === 0 ? (
          <p className="text-sm text-[#5A4A42] p-10 text-center">
            No membership applications found matching your filters.
          </p>
        ) : (
          <div className="divide-y divide-[#7B1E13]/15">
            {filtered.map((app) => {
              const isBusy = busyId === app.id;
              const isMemberAdded = existingMemberAppIds.has(app.id);
              return (
                <div
                  key={app.id}
                  className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-[#F8F3E9]/80"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs tabular-nums font-semibold text-[#641E32]">
                        {app.referenceNumber}
                      </span>
                      <span
                        className={`px-2 py-0.5 text-[11px] font-semibold capitalize rounded ${statusBadgeClass(
                          app.status
                        )}`}
                      >
                        {app.status}
                      </span>
                      {isMemberAdded ? (
                        <span className="px-2 py-0.5 text-[10px] font-semibold bg-[#1E523A]/10 text-[#1E523A] rounded">
                          In Members
                        </span>
                      ) : null}
                    </div>
                    <p className="text-sm font-semibold text-[#202020]">{app.fullName}</p>
                    <p className="text-xs text-[#4A3B35] tabular-nums">
                      {app.studentClass} ({app.section}) · Roll {app.studentId} ·{' '}
                      {app.preferredDepartment} · {app.contactNumber}
                    </p>
                  </div>

                  {/* Direct, Always-Visible Approval & Management Buttons */}
                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => applyUpdate(app, 'approved', true)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold bg-[#1E523A] text-white hover:bg-[#17412E] rounded cursor-pointer disabled:opacity-50"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Approve
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => applyUpdate(app, 'pending', false)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium bg-[#F3EAD7] text-[#3D1425] border border-[#7B1E13]/25 hover:bg-[#E7D8BA] rounded cursor-pointer disabled:opacity-50"
                    >
                      <Clock className="w-3.5 h-3.5" />
                      Pending
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => applyUpdate(app, 'rejected', false)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium bg-[#7B1E13] text-white hover:bg-[#61160E] rounded cursor-pointer disabled:opacity-50"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      Reject
                    </button>
                    <button
                      type="button"
                      onClick={() => openDetails(app)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold bg-white border border-[#7B1E13]/30 text-[#641E32] hover:bg-[#641E32] hover:text-[#F8F3E9] rounded cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Review / Edit
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Review & Edit Modal (Portal-mounted, fixed Header/Footer, scrollable Body) */}
      <AppModal
        open={Boolean(activeApp)}
        onClose={() => setActiveApp(null)}
        size="lg"
        subtitle={activeApp ? `${activeApp.referenceNumber} · Current Status: ${activeApp.status}` : undefined}
        title={activeApp ? activeApp.fullName : 'Review Application'}
        closeOnBackdrop={!saving}
        footer={
          activeApp ? (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() =>
                    applyUpdate(activeApp, 'approved', true, {
                      studentClass: classDraft,
                      section: sectionDraft,
                      preferredDepartment: deptDraft,
                      contactNumber: phoneDraft,
                      email: emailDraft,
                      adminNotes: notesDraft,
                      displayName: displayNameDraft,
                      membershipId: membershipIdDraft,
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-[#1E523A] text-white hover:bg-[#17412E] rounded-md cursor-pointer disabled:opacity-60"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  Approve Application
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() =>
                    applyUpdate(activeApp, statusDraft, statusDraft === 'approved', {
                      studentClass: classDraft,
                      section: sectionDraft,
                      preferredDepartment: deptDraft,
                      contactNumber: phoneDraft,
                      email: emailDraft,
                      adminNotes: notesDraft,
                      displayName: displayNameDraft,
                      membershipId: membershipIdDraft,
                      allowReapply: statusDraft === 'rejected' ? allowReapplyOnReject : false,
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-[#641E32] text-[#F8F3E9] hover:bg-[#3D1425] rounded-md cursor-pointer disabled:opacity-60"
                >
                  <Save className="w-3.5 h-3.5" />
                  Update Status
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() =>
                    applyUpdate(activeApp, 'pending', false, {
                      studentClass: classDraft,
                      section: sectionDraft,
                      preferredDepartment: deptDraft,
                      contactNumber: phoneDraft,
                      email: emailDraft,
                      adminNotes: notesDraft,
                    })
                  }
                  className="px-3 py-2 text-xs font-medium bg-white text-[#3D1425] border border-[#7B1E13]/30 hover:bg-[#E7D8BA] rounded-md cursor-pointer disabled:opacity-60"
                >
                  Mark Pending
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() =>
                    applyUpdate(activeApp, 'rejected', false, {
                      studentClass: classDraft,
                      section: sectionDraft,
                      preferredDepartment: deptDraft,
                      contactNumber: phoneDraft,
                      email: emailDraft,
                      adminNotes: notesDraft,
                      allowReapply: allowReapplyOnReject,
                    })
                  }
                  className="px-3 py-2 text-xs font-medium bg-[#7B1E13] text-white hover:bg-[#61160E] rounded-md cursor-pointer disabled:opacity-60"
                >
                  Reject Application
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveApp(null)}
                  disabled={saving}
                  className="px-3 py-2 text-xs font-medium bg-white text-[#3D1425] border border-[#7B1E13]/30 hover:bg-[#FCF9F2] rounded-md cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleDelete(activeApp)}
                  className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-[#7B1E13] bg-white border border-[#7B1E13]/35 hover:bg-[#7B1E13]/10 rounded-md cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete
                </button>
              </div>
            </div>
          ) : null
        }
      >
        {activeApp ? (
          <div className="space-y-5 text-sm">
            {/* Read-Only Submission Info */}
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[#F3EAD7]/75 p-4 rounded-sm border border-[#7B1E13]/20">
              <div>
                <dt className="text-xs font-semibold text-[#7B1E13]">Student ID / Roll</dt>
                <dd className="font-semibold text-[#202020] tabular-nums">{activeApp.studentId}</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold text-[#7B1E13]">Interests</dt>
                <dd className="text-[#202020]">{activeApp.interests.join(', ')}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs font-semibold text-[#7B1E13]">Prior Experience</dt>
                <dd className="text-[#202020]">
                  {activeApp.hasParticipated ? activeApp.experienceDetails || 'Yes' : 'None'}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs font-semibold text-[#7B1E13]">Motivation</dt>
                <dd className="text-[#202020]">{activeApp.motivation}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs font-semibold text-[#7B1E13]">Skills to Develop</dt>
                <dd className="text-[#202020]">{activeApp.skillsToDevelop}</dd>
              </div>
            </dl>

            {/* Editable Permitted Application Fields */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-[#3D1425] mb-1">
                  Class
                </label>
                <select
                  value={classDraft}
                  onChange={(e) => setClassDraft(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white text-[#202020] border border-[#7B1E13]/35 rounded-md"
                >
                  {ALLOWED_CLASSES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#3D1425] mb-1">
                  Section
                </label>
                <input
                  type="text"
                  maxLength={20}
                  value={sectionDraft}
                  onChange={(e) => setSectionDraft(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white text-[#202020] border border-[#7B1E13]/35 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#3D1425] mb-1">
                  Preferred Department
                </label>
                <select
                  value={deptDraft}
                  onChange={(e) => setDeptDraft(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white text-[#202020] border border-[#7B1E13]/35 rounded-md"
                >
                  {modalDeptNames.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#3D1425] mb-1">
                  Application Status
                </label>
                <select
                  value={statusDraft}
                  onChange={(e) => setStatusDraft(e.target.value as ApplicationStatus)}
                  className="w-full px-3 py-2 text-sm bg-white text-[#202020] border border-[#7B1E13]/35 rounded-md"
                >
                  <option value="pending">Pending</option>
                  <option value="approved">Approved</option>
                  <option value="rejected">Rejected</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#3D1425] mb-1">
                  Contact Number
                </label>
                <input
                  type="text"
                  maxLength={24}
                  value={phoneDraft}
                  onChange={(e) => setPhoneDraft(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white text-[#202020] border border-[#7B1E13]/35 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#3D1425] mb-1">
                  Email
                </label>
                <input
                  type="email"
                  maxLength={180}
                  value={emailDraft}
                  onChange={(e) => setEmailDraft(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white text-[#202020] border border-[#7B1E13]/35 rounded-md"
                />
              </div>
            </div>

            {/* Member Activation Display Name & ID */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 p-3.5 bg-[#F8F3E9] border border-[#C6A15B]/50 rounded-sm">
              <div>
                <label className="block text-xs font-semibold text-[#3D1425] mb-1">
                  Display Name (shown in navbar when approved)
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={displayNameDraft}
                  onChange={(e) => setDisplayNameDraft(e.target.value)}
                  placeholder="e.g., Lasin"
                  className="w-full px-3 py-2 text-sm bg-white text-[#202020] border border-[#7B1E13]/35 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#3D1425] mb-1">
                  Unique Membership ID (on approval)
                </label>
                <input
                  type="text"
                  maxLength={40}
                  value={membershipIdDraft}
                  onChange={(e) => setMembershipIdDraft(e.target.value.toUpperCase())}
                  placeholder="AVL-MBR-2026-XXXXXX"
                  className="w-full px-3 py-2 text-sm font-mono bg-white text-[#202020] border border-[#7B1E13]/35 rounded-md"
                />
              </div>
            </div>

            <label className="flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-[#3D1425] bg-[#F3EAD7]/70 border border-[#7B1E13]/20 rounded-md cursor-pointer">
              <input
                type="checkbox"
                checked={allowReapplyOnReject}
                onChange={(e) => setAllowReapplyOnReject(e.target.checked)}
                className="w-4 h-4 accent-[#641E32]"
              />
              <span>If rejecting, allow this student to submit a new application later</span>
            </label>

            <div>
              <label htmlFor="admin-notes" className="block text-xs font-semibold text-[#3D1425] mb-1.5">
                Internal Administrative Notes
              </label>
              <textarea
                id="admin-notes"
                rows={3}
                value={notesDraft}
                onChange={(e) => setNotesDraft(e.target.value)}
                maxLength={1500}
                placeholder="Add interview feedback, audition notes, or status details..."
                className="w-full px-3 py-2 text-sm bg-white text-[#202020] border border-[#7B1E13]/35 rounded-md"
              />
            </div>
          </div>
        ) : null}
      </AppModal>
    </div>
  );
}
