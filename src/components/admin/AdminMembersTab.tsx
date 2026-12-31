import React, { useMemo, useState } from 'react';
import {
  History,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Sparkles,
  UserMinus,
} from 'lucide-react';
import { ALLOWED_CLASSES, formatErrorForUser } from '../../utils/validation';
import {
  deriveDefaultDisplayName,
  filterMembers,
  generateMembershipId,
  getMemberEffectiveStatus,
} from '../../utils/membership';
import {
  createMemberManually,
  reactivateMemberAdmin,
  removeMemberPreserveHistoryAdmin,
  syncLegacyMembersRegistryAdmin,
  updateMemberAdmin,
  type AdminActor,
} from '../../lib/firestoreService';
import { useApp } from '../../context/AppContext';
import { AppModal } from '../ui/AppModal';
import type { ClubMember, MemberAuditLog, MemberLifecycleStatus } from '../../types';

interface AdminMembersTabProps {
  members: ClubMember[];
  auditLogs: MemberAuditLog[];
  adminActor: AdminActor;
  onRefresh: () => Promise<void>;
  onFeedback: (msg: string, isError?: boolean) => void;
}

export function AdminMembersTab({
  members,
  auditLogs,
  adminActor,
  onRefresh,
  onFeedback,
}: AdminMembersTabProps) {
  const { departments: liveDepartments } = useApp();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [deptFilter, setDeptFilter] = useState('all');
  const [showLogs, setShowLogs] = useState(false);

  // Manual Create Modal State
  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createDraft, setCreateDraft] = useState({
    fullName: '',
    displayName: '',
    membershipId: generateMembershipId(),
    studentId: '',
    studentClass: 'Class 8',
    section: '',
    department: '',
    contactNumber: '',
    email: '',
    joinedLabel: new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
    active: true,
  });

  // Edit Member Modal State
  const [editingMember, setEditingMember] = useState<ClubMember | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [editDraft, setEditDraft] = useState({
    fullName: '',
    displayName: '',
    membershipId: '',
    studentClass: 'Class 8',
    section: '',
    department: '',
    contactNumber: '',
    email: '',
    joinedLabel: '',
    active: true,
    memberStatus: 'active' as MemberLifecycleStatus,
    allowReapply: false,
  });

  // Remove Member Modal State (preserves history & lets admin decide re-apply)
  const [removingMember, setRemovingMember] = useState<ClubMember | null>(null);
  const [removeAllowReapply, setRemoveAllowReapply] = useState(false);
  const [removeNote, setRemoveNote] = useState('');
  const [removing, setRemoving] = useState(false);

  const [busyId, setBusyId] = useState<string | null>(null);
  const [syncingLegacy, setSyncingLegacy] = useState(false);

  const deptNames = useMemo(
    () =>
      Array.from(
        new Set([
          ...liveDepartments.map((d) => d.nameEn.replace(' Department', '').trim()).filter(Boolean),
          ...members.map((m) => m.department).filter(Boolean),
        ])
      ),
    [liveDepartments, members]
  );

  const filtered = useMemo(
    () => filterMembers(members, search, statusFilter, deptFilter),
    [members, search, statusFilter, deptFilter]
  );

  const activeCount = members.filter((m) => getMemberEffectiveStatus(m) === 'active').length;
  const inactiveCount = members.filter((m) => getMemberEffectiveStatus(m) === 'inactive').length;
  const removedCount = members.filter((m) => getMemberEffectiveStatus(m) === 'removed').length;
  const unsyncedCount = members.filter(
    (m) => !m.studentKey || !m.membershipId || !m.displayName
  ).length;

  const openCreate = () => {
    setCreateDraft({
      fullName: '',
      displayName: '',
      membershipId: generateMembershipId(),
      studentId: '',
      studentClass: 'Class 8',
      section: '',
      department: deptNames[0] || 'Acting & Theatre',
      contactNumber: '',
      email: '',
      joinedLabel: new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
      active: true,
    });
    setCreateOpen(true);
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createDraft.fullName.trim() || !createDraft.studentId.trim() || !createDraft.section.trim()) {
      onFeedback('Full Name, Student ID / Roll, and Section are required.', true);
      return;
    }
    setCreating(true);
    try {
      const res = await createMemberManually(createDraft, members, adminActor);
      setCreateOpen(false);
      await onRefresh();
      onFeedback(
        `Added member ${createDraft.displayName.trim() || createDraft.fullName.trim()} (${res.membershipId}).`
      );
    } catch (err) {
      onFeedback(err instanceof Error && !String(err).includes('Firebase') ? err.message : formatErrorForUser(err), true);
    } finally {
      setCreating(false);
    }
  };

  const openEdit = (m: ClubMember) => {
    const status = getMemberEffectiveStatus(m);
    setEditingMember(m);
    setEditDraft({
      fullName: m.fullName,
      displayName: m.displayName || deriveDefaultDisplayName(m.fullName),
      membershipId: m.membershipId || '',
      studentClass: m.studentClass,
      section: m.section,
      department: m.department,
      contactNumber: m.contactNumber,
      email: m.email || '',
      joinedLabel: m.joinedLabel || '',
      active: status === 'active',
      memberStatus: status,
      allowReapply: Boolean(m.allowReapply),
    });
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMember) return;
    setSavingEdit(true);
    try {
      const nextStatus: MemberLifecycleStatus = editDraft.active
        ? 'active'
        : editDraft.memberStatus === 'removed'
        ? 'removed'
        : 'inactive';
      await updateMemberAdmin(
        editingMember.id,
        { ...editDraft, memberStatus: nextStatus },
        editingMember,
        members,
        adminActor
      );
      setEditingMember(null);
      await onRefresh();
      onFeedback(`Updated member record for ${editDraft.displayName || editDraft.fullName}.`);
    } catch (err) {
      onFeedback(err instanceof Error && !String(err).includes('Firebase') ? err.message : formatErrorForUser(err), true);
    } finally {
      setSavingEdit(false);
    }
  };

  const handleConfirmRemove = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!removingMember) return;
    setRemoving(true);
    try {
      await removeMemberPreserveHistoryAdmin(
        removingMember,
        { allowReapply: removeAllowReapply, note: removeNote },
        adminActor
      );
      const name = removingMember.displayName || removingMember.fullName;
      setRemovingMember(null);
      setRemoveNote('');
      await onRefresh();
      onFeedback(
        `Removed active membership for ${name}. Historical records preserved${
          removeAllowReapply ? '; re-application allowed.' : '; re-application blocked.'
        }`
      );
    } catch (err) {
      onFeedback(formatErrorForUser(err), true);
    } finally {
      setRemoving(false);
    }
  };

  const handleReactivate = async (m: ClubMember) => {
    setBusyId(m.id);
    try {
      const id = await reactivateMemberAdmin(m, members, adminActor);
      await onRefresh();
      onFeedback(`Reactivated ${m.displayName || m.fullName} (${id}).`);
    } catch (err) {
      onFeedback(formatErrorForUser(err), true);
    } finally {
      setBusyId(null);
    }
  };

  const handleSyncLegacy = async () => {
    if (unsyncedCount === 0) return;
    setSyncingLegacy(true);
    try {
      const count = await syncLegacyMembersRegistryAdmin(members, adminActor);
      await onRefresh();
      onFeedback(`Synced ${count} existing member record(s) into the one-time registry.`);
    } catch (err) {
      onFeedback(formatErrorForUser(err), true);
    } finally {
      setSyncingLegacy(false);
    }
  };

  const formatLogTime = (ts: unknown) => {
    if (ts && typeof (ts as { toDate?: () => Date }).toDate === 'function') {
      return (ts as { toDate: () => Date }).toDate().toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      });
    }
    return '';
  };

  return (
    <div className="space-y-5">
      {/* Header & Controls */}
      <div className="bg-[#FCF9F2] border border-[#7B1E13]/25 rounded-sm p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-serif-display text-xl font-semibold text-[#3D1425]">
              Member Management ({members.length})
            </h2>
            <p className="text-xs text-[#5A4A42] mt-0.5 tabular-nums">
              {activeCount} active · {inactiveCount} inactive · {removedCount} removed
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {unsyncedCount > 0 ? (
              <button
                type="button"
                disabled={syncingLegacy}
                onClick={handleSyncLegacy}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-[#F3EAD7] text-[#3D1425] border border-[#7B1E13]/30 hover:bg-[#E7D8BA] disabled:opacity-60 rounded-md cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${syncingLegacy ? 'animate-spin' : ''}`} />
                Sync Legacy ({unsyncedCount})
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => setShowLogs((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-white text-[#3D1425] border border-[#7B1E13]/30 hover:bg-[#F3EAD7] rounded-md cursor-pointer"
            >
              <History className="w-3.5 h-3.5" />
              {showLogs ? 'Hide Audit Log' : `Audit Log (${auditLogs.length})`}
            </button>
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#641E32] text-[#F8F3E9] hover:bg-[#3D1425] rounded-md cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Member Manually
            </button>
          </div>
        </div>

        {/* Search & Filters */}
        <div className="flex flex-wrap gap-2.5">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-[#7B1E13] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search display name, full name, ID, roll, or dept..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-[#7B1E13]/25 rounded-md focus:outline-none focus:border-[#641E32]"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter members by status"
            className="px-3 py-2 text-xs bg-white border border-[#7B1E13]/25 rounded-md"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="removed">Removed</option>
          </select>
          <select
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            aria-label="Filter members by department"
            className="px-3 py-2 text-xs bg-white border border-[#7B1E13]/25 rounded-md"
          >
            <option value="all">All Departments</option>
            {deptNames.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Member Directory */}
      <div className="bg-[#FCF9F2] border border-[#7B1E13]/25 rounded-sm overflow-hidden">
        {filtered.length === 0 ? (
          <p className="text-sm text-[#5A4A42] p-10 text-center">
            {members.length === 0
              ? 'Approve membership applications or add a member manually to populate this directory.'
              : 'No members match your current search or filter.'}
          </p>
        ) : (
          <div className="divide-y divide-[#7B1E13]/15">
            {filtered.map((m) => {
              const effStatus = getMemberEffectiveStatus(m);
              const isBusy = busyId === m.id;
              const badgeStyle =
                effStatus === 'active'
                  ? 'bg-[#1E523A]/15 text-[#1E523A]'
                  : effStatus === 'removed'
                  ? 'bg-[#7B1E13]/15 text-[#7B1E13]'
                  : 'bg-[#C6A15B]/25 text-[#641E32]';
              return (
                <div
                  key={m.id}
                  className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 hover:bg-[#F8F3E9]/80"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-[#202020]">
                        {m.displayName || m.fullName}
                      </p>
                      {m.displayName && m.displayName !== m.fullName ? (
                        <span className="text-xs text-[#5A4A42]">({m.fullName})</span>
                      ) : null}
                      <span className={`px-2 py-0.5 text-[10px] font-semibold capitalize rounded ${badgeStyle}`}>
                        {effStatus}
                      </span>
                      {m.membershipId ? (
                        <span className="font-mono text-[11px] text-[#641E32] bg-[#F3EAD7] border border-[#7B1E13]/20 px-2 py-0.5 rounded tabular-nums">
                          {m.membershipId}
                        </span>
                      ) : (
                        <span className="text-[10px] italic text-[#7B1E13]">
                          No ID yet (click Sync Legacy)
                        </span>
                      )}
                      {effStatus !== 'active' ? (
                        <span className="text-[10px] font-medium text-[#5A4A42]">
                          {m.allowReapply ? '· Re-apply Allowed' : '· Re-apply Blocked'}
                        </span>
                      ) : null}
                    </div>
                    <p className="text-xs text-[#4A3B35] tabular-nums">
                      {m.studentClass} ({m.section}) · Roll {m.studentId} · {m.department}
                    </p>
                    <p className="text-xs text-[#5A4A42] tabular-nums">
                      {m.contactNumber}
                      {m.email ? ` · ${m.email}` : ''}
                      {m.joinedLabel ? ` · Joined ${m.joinedLabel}` : ''}
                      {m.applicationId ? ' · Via Application' : ' · Manual Entry'}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    {effStatus !== 'active' ? (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleReactivate(m)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold bg-[#1E523A] text-white hover:bg-[#17412E] rounded cursor-pointer disabled:opacity-50"
                      >
                        <RotateCcw className="w-3 h-3" />
                        Reactivate
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => {
                          setRemovingMember(m);
                          setRemoveAllowReapply(false);
                          setRemoveNote('');
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#7B1E13] bg-white border border-[#7B1E13]/30 hover:bg-[#7B1E13]/10 rounded cursor-pointer"
                      >
                        <UserMinus className="w-3 h-3" />
                        Remove
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => openEdit(m)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold bg-[#641E32] text-[#F8F3E9] hover:bg-[#3D1425] rounded cursor-pointer"
                    >
                      <Pencil className="w-3 h-3" />
                      Edit
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Immutable Audit Log Viewer */}
      {showLogs ? (
        <div className="bg-[#FCF9F2] border border-[#7B1E13]/25 rounded-sm overflow-hidden">
          <div className="px-5 py-3.5 bg-[#F3EAD7] border-b border-[#7B1E13]/20 flex items-center justify-between">
            <h3 className="font-serif-display text-sm font-semibold text-[#3D1425]">
              Administrative Change History (Immutable)
            </h3>
            <span className="text-[11px] text-[#5A4A42]">{auditLogs.length} record(s)</span>
          </div>
          {auditLogs.length === 0 ? (
            <p className="text-xs text-[#5A4A42] p-6 text-center">
              No administrative membership changes recorded yet.
            </p>
          ) : (
            <div className="divide-y divide-[#7B1E13]/15 max-h-96 overflow-y-auto">
              {auditLogs.map((log) => (
                <div key={log.id} className="px-5 py-3 text-xs space-y-0.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider bg-[#3D1425] text-[#E7CD91] rounded">
                        {log.action.replace('_', ' ')}
                      </span>
                      <span className="font-semibold text-[#202020]">{log.displayName}</span>
                      {log.membershipId ? (
                        <span className="font-mono text-[11px] text-[#641E32]">{log.membershipId}</span>
                      ) : null}
                    </div>
                    <span className="text-[11px] text-[#5A4A42]">
                      {log.performedByName}
                      {formatLogTime(log.createdAt) ? ` · ${formatLogTime(log.createdAt)}` : ''}
                    </span>
                  </div>
                  {log.note ? <p className="text-[#4A3B35]">{log.note}</p> : null}
                </div>
              ))}
            </div>
          )}
        </div>
      ) : null}

      {/* Manual Member Creation Modal */}
      <AppModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        size="md"
        title="Add Member Manually"
        subtitle="Creates an approved Avilash member & locks duplicate registration"
        closeOnBackdrop={!creating}
        footer={
          <div className="flex justify-end gap-2">
            <button
              type="button"
              disabled={creating}
              onClick={() => setCreateOpen(false)}
              className="px-4 py-2 text-xs font-medium bg-white text-[#3D1425] border border-[#7B1E13]/30 rounded-md cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="create-member-form"
              disabled={creating}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#641E32] text-[#F8F3E9] hover:bg-[#3D1425] disabled:opacity-60 rounded-md cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              {creating ? 'Creating...' : 'Create Member'}
            </button>
          </div>
        }
      >
        <form id="create-member-form" onSubmit={handleCreateSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#3D1425] mb-1">
                Full Name <span className="text-[#7B1E13]">*</span>
              </label>
              <input
                required
                maxLength={120}
                value={createDraft.fullName}
                onChange={(e) =>
                  setCreateDraft((p) => ({
                    ...p,
                    fullName: e.target.value,
                    displayName: p.displayName || '',
                  }))
                }
                placeholder="e.g., Md. Aiyad Munjirat Lasin"
                className="w-full px-3 py-2 text-sm bg-white text-[#202020] border border-[#7B1E13]/35 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#3D1425] mb-1">
                Display Name (shown in navbar) <span className="text-[#7B1E13]">*</span>
              </label>
              <input
                required
                maxLength={120}
                value={createDraft.displayName}
                onChange={(e) => setCreateDraft((p) => ({ ...p, displayName: e.target.value }))}
                placeholder="e.g., Lasin"
                className="w-full px-3 py-2 text-sm bg-white text-[#202020] border border-[#7B1E13]/35 rounded-md"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#3D1425] mb-1">
              Unique Membership ID
            </label>
            <div className="flex gap-2">
              <input
                maxLength={40}
                value={createDraft.membershipId}
                onChange={(e) =>
                  setCreateDraft((p) => ({ ...p, membershipId: e.target.value.toUpperCase() }))
                }
                placeholder="AVL-MBR-2026-XXXXXX"
                className="flex-1 px-3 py-2 text-sm font-mono bg-white text-[#202020] border border-[#7B1E13]/35 rounded-md"
              />
              <button
                type="button"
                onClick={() =>
                  setCreateDraft((p) => ({ ...p, membershipId: generateMembershipId() }))
                }
                className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium bg-[#F3EAD7] text-[#3D1425] border border-[#7B1E13]/30 hover:bg-[#E7D8BA] rounded-md cursor-pointer shrink-0"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Generate
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#3D1425] mb-1">
                Student ID / Roll <span className="text-[#7B1E13]">*</span>
              </label>
              <input
                required
                maxLength={40}
                value={createDraft.studentId}
                onChange={(e) => setCreateDraft((p) => ({ ...p, studentId: e.target.value }))}
                className="w-full px-3 py-2 text-sm bg-white text-[#202020] border border-[#7B1E13]/35 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#3D1425] mb-1">Class</label>
              <select
                value={createDraft.studentClass}
                onChange={(e) => setCreateDraft((p) => ({ ...p, studentClass: e.target.value }))}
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
                Section <span className="text-[#7B1E13]">*</span>
              </label>
              <input
                required
                maxLength={20}
                value={createDraft.section}
                onChange={(e) => setCreateDraft((p) => ({ ...p, section: e.target.value }))}
                placeholder="A / Morning"
                className="w-full px-3 py-2 text-sm bg-white text-[#202020] border border-[#7B1E13]/35 rounded-md"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#3D1425] mb-1">Department</label>
              <select
                value={createDraft.department}
                onChange={(e) => setCreateDraft((p) => ({ ...p, department: e.target.value }))}
                className="w-full px-3 py-2 text-sm bg-white text-[#202020] border border-[#7B1E13]/35 rounded-md"
              >
                {deptNames.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#3D1425] mb-1">
                Joined Date Label
              </label>
              <input
                required
                maxLength={60}
                value={createDraft.joinedLabel}
                onChange={(e) => setCreateDraft((p) => ({ ...p, joinedLabel: e.target.value }))}
                className="w-full px-3 py-2 text-sm bg-white text-[#202020] border border-[#7B1E13]/35 rounded-md"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#3D1425] mb-1">
                Contact Number <span className="text-[#7B1E13]">*</span>
              </label>
              <input
                required
                minLength={7}
                maxLength={24}
                value={createDraft.contactNumber}
                onChange={(e) => setCreateDraft((p) => ({ ...p, contactNumber: e.target.value }))}
                placeholder="01XXXXXXXXX"
                className="w-full px-3 py-2 text-sm bg-white text-[#202020] border border-[#7B1E13]/35 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#3D1425] mb-1">
                Email (Optional)
              </label>
              <input
                type="email"
                maxLength={180}
                value={createDraft.email}
                onChange={(e) => setCreateDraft((p) => ({ ...p, email: e.target.value }))}
                className="w-full px-3 py-2 text-sm bg-white text-[#202020] border border-[#7B1E13]/35 rounded-md"
              />
            </div>
          </div>

          <label className="flex items-center gap-2.5 px-3 py-2.5 text-sm font-medium text-[#202020] bg-[#F8F3E9] border border-[#7B1E13]/20 rounded-md cursor-pointer">
            <input
              type="checkbox"
              checked={createDraft.active}
              onChange={(e) => setCreateDraft((p) => ({ ...p, active: e.target.checked }))}
              className="w-4 h-4 accent-[#641E32]"
            />
            <span>Active Club Member (replaces “Become a Member” with their display name)</span>
          </label>
        </form>
      </AppModal>

      {/* Edit Member Modal */}
      <AppModal
        open={Boolean(editingMember)}
        onClose={() => setEditingMember(null)}
        size="md"
        subtitle={editingMember ? `Roll ${editingMember.studentId}` : undefined}
        title="Edit Member Profile"
        closeOnBackdrop={!savingEdit}
        footer={
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditingMember(null)}
              disabled={savingEdit}
              className="px-4 py-2 text-xs font-medium bg-white text-[#3D1425] border border-[#7B1E13]/30 rounded-md cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="edit-member-form"
              disabled={savingEdit}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#641E32] text-[#F8F3E9] hover:bg-[#3D1425] disabled:opacity-60 rounded-md cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              {savingEdit ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        }
      >
        <form id="edit-member-form" onSubmit={handleEditSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#3D1425] mb-1">
                Full Name <span className="text-[#7B1E13]">*</span>
              </label>
              <input
                required
                maxLength={120}
                value={editDraft.fullName}
                onChange={(e) => setEditDraft((p) => ({ ...p, fullName: e.target.value }))}
                className="w-full px-3 py-2 text-sm bg-white text-[#202020] border border-[#7B1E13]/35 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#3D1425] mb-1">
                Display Name (navbar)
              </label>
              <input
                required
                maxLength={120}
                value={editDraft.displayName}
                onChange={(e) => setEditDraft((p) => ({ ...p, displayName: e.target.value }))}
                className="w-full px-3 py-2 text-sm bg-white text-[#202020] border border-[#7B1E13]/35 rounded-md"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#3D1425] mb-1">
              Unique Membership ID
            </label>
            <div className="flex gap-2">
              <input
                maxLength={40}
                value={editDraft.membershipId}
                onChange={(e) =>
                  setEditDraft((p) => ({ ...p, membershipId: e.target.value.toUpperCase() }))
                }
                placeholder="AVL-MBR-2026-XXXXXX"
                className="flex-1 px-3 py-2 text-sm font-mono bg-white text-[#202020] border border-[#7B1E13]/35 rounded-md"
              />
              <button
                type="button"
                onClick={() =>
                  setEditDraft((p) => ({ ...p, membershipId: generateMembershipId() }))
                }
                className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium bg-[#F3EAD7] text-[#3D1425] border border-[#7B1E13]/30 rounded-md cursor-pointer shrink-0"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Generate
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#3D1425] mb-1">Class</label>
              <select
                value={editDraft.studentClass}
                onChange={(e) => setEditDraft((p) => ({ ...p, studentClass: e.target.value }))}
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
              <label className="block text-xs font-semibold text-[#3D1425] mb-1">Section</label>
              <input
                maxLength={20}
                value={editDraft.section}
                onChange={(e) => setEditDraft((p) => ({ ...p, section: e.target.value }))}
                className="w-full px-3 py-2 text-sm bg-white text-[#202020] border border-[#7B1E13]/35 rounded-md"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#3D1425] mb-1">Department</label>
              <select
                value={editDraft.department}
                onChange={(e) => setEditDraft((p) => ({ ...p, department: e.target.value }))}
                className="w-full px-3 py-2 text-sm bg-white text-[#202020] border border-[#7B1E13]/35 rounded-md"
              >
                {deptNames.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#3D1425] mb-1">
                Joined Date Label
              </label>
              <input
                maxLength={60}
                value={editDraft.joinedLabel}
                onChange={(e) => setEditDraft((p) => ({ ...p, joinedLabel: e.target.value }))}
                className="w-full px-3 py-2 text-sm bg-white text-[#202020] border border-[#7B1E13]/35 rounded-md"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#3D1425] mb-1">
                Contact Number
              </label>
              <input
                maxLength={24}
                value={editDraft.contactNumber}
                onChange={(e) => setEditDraft((p) => ({ ...p, contactNumber: e.target.value }))}
                className="w-full px-3 py-2 text-sm bg-white text-[#202020] border border-[#7B1E13]/35 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#3D1425] mb-1">Email</label>
              <input
                type="email"
                maxLength={180}
                value={editDraft.email}
                onChange={(e) => setEditDraft((p) => ({ ...p, email: e.target.value }))}
                className="w-full px-3 py-2 text-sm bg-white text-[#202020] border border-[#7B1E13]/35 rounded-md"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="flex items-center gap-2.5 px-3 py-2.5 text-sm font-medium text-[#202020] bg-[#F8F3E9] border border-[#7B1E13]/20 rounded-md cursor-pointer">
              <input
                type="checkbox"
                checked={editDraft.active}
                onChange={(e) =>
                  setEditDraft((p) => ({
                    ...p,
                    active: e.target.checked,
                    memberStatus: e.target.checked ? 'active' : 'inactive',
                    allowReapply: e.target.checked ? false : p.allowReapply,
                  }))
                }
                className="w-4 h-4 accent-[#641E32]"
              />
              <span>Active Club Member</span>
            </label>

            {!editDraft.active ? (
              <label className="flex items-center gap-2.5 px-3 py-2.5 text-xs font-medium text-[#3D1425] bg-[#F3EAD7]/70 border border-[#7B1E13]/25 rounded-md cursor-pointer">
                <input
                  type="checkbox"
                  checked={editDraft.allowReapply}
                  onChange={(e) => setEditDraft((p) => ({ ...p, allowReapply: e.target.checked }))}
                  className="w-4 h-4 accent-[#641E32]"
                />
                <span>Allow this student to submit a new Become a Member application</span>
              </label>
            ) : null}
          </div>
        </form>
      </AppModal>

      {/* Remove Member Modal (Preserves history) */}
      <AppModal
        open={Boolean(removingMember)}
        onClose={() => setRemovingMember(null)}
        size="md"
        title="Remove Active Member"
        subtitle={
          removingMember
            ? `${removingMember.displayName || removingMember.fullName} · ${removingMember.studentClass} (${removingMember.section}) Roll ${removingMember.studentId}`
            : undefined
        }
        closeOnBackdrop={!removing}
        footer={
          <div className="flex justify-end gap-2">
            <button
              type="button"
              disabled={removing}
              onClick={() => setRemovingMember(null)}
              className="px-4 py-2 text-xs font-medium bg-white text-[#3D1425] border border-[#7B1E13]/30 rounded-md cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="remove-member-form"
              disabled={removing}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#7B1E13] text-white hover:bg-[#61160E] disabled:opacity-60 rounded-md cursor-pointer"
            >
              <UserMinus className="w-3.5 h-3.5" />
              {removing ? 'Removing...' : 'Confirm Removal'}
            </button>
          </div>
        }
      >
        <form id="remove-member-form" onSubmit={handleConfirmRemove} className="space-y-4 text-sm">
          <p className="text-xs text-[#4A3B35] leading-relaxed">
            Removing this member deactivates their active status and removes their display name from
            the navigation bar. Their historical application and change log remain safely preserved.
          </p>

          <label className="flex items-start gap-2.5 px-3 py-2.5 text-xs font-medium text-[#202020] bg-[#F8F3E9] border border-[#7B1E13]/25 rounded-md cursor-pointer">
            <input
              type="checkbox"
              checked={removeAllowReapply}
              onChange={(e) => setRemoveAllowReapply(e.target.checked)}
              className="w-4 h-4 mt-0.5 accent-[#641E32]"
            />
            <span>
              Allow this student to re-apply through the public &ldquo;Become a Member&rdquo; form later
            </span>
          </label>

          <div>
            <label className="block text-xs font-semibold text-[#3D1425] mb-1">
              Reason / Administrative Note (Optional)
            </label>
            <textarea
              rows={2}
              maxLength={400}
              value={removeNote}
              onChange={(e) => setRemoveNote(e.target.value)}
              placeholder="Recorded in the immutable audit log..."
              className="w-full px-3 py-2 text-xs bg-white text-[#202020] border border-[#7B1E13]/35 rounded-md"
            />
          </div>
        </form>
      </AppModal>
    </div>
  );
}
