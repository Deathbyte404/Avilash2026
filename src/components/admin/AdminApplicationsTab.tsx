import React, { useMemo, useState } from 'react';
import { Download, Eye, Search, Trash2, UserPlus, X } from 'lucide-react';
import {
  ALLOWED_CLASSES,
  applicationsToCsv,
  filterApplications,
  formatErrorForUser,
} from '../../utils/validation';
import {
  createMemberFromApplication,
  deleteApplicationAdmin,
  updateApplicationAdmin,
} from '../../lib/firestoreService';
import { DEPARTMENTS } from '../../data/seedData';
import type { ApplicationStatus, MembershipApplication } from '../../types';

const DEPT_NAMES = DEPARTMENTS.map((d) => d.nameEn.replace(' Department', ''));

export function AdminApplicationsTab({
  applications,
  onRefresh,
  onFeedback,
}: {
  applications: MembershipApplication[];
  onRefresh: () => Promise<void>;
  onFeedback: (msg: string, isError?: boolean) => void;
}) {
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('all');
  const [deptFilter, setDeptFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [activeApp, setActiveApp] = useState<MembershipApplication | null>(null);
  const [notesDraft, setNotesDraft] = useState('');
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(
    () => filterApplications(applications, search, classFilter, deptFilter, statusFilter),
    [applications, search, classFilter, deptFilter, statusFilter]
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
    setActiveApp(app);
    setNotesDraft(app.adminNotes || '');
  };

  const handleStatusChange = async (
    app: MembershipApplication,
    nextStatus: ApplicationStatus,
    alsoAddMember = false
  ) => {
    setSaving(true);
    try {
      await updateApplicationAdmin(app.id, nextStatus, notesDraft);
      if (alsoAddMember && nextStatus === 'approved') {
        await createMemberFromApplication(app);
      }
      await onRefresh();
      setActiveApp((prev) =>
        prev ? { ...prev, status: nextStatus, adminNotes: notesDraft } : null
      );
      onFeedback(
        alsoAddMember
          ? `Application ${app.referenceNumber} approved and added to Members directory.`
          : `Application ${app.referenceNumber} marked as ${nextStatus}.`
      );
    } catch (err) {
      onFeedback(formatErrorForUser(err), true);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (app: MembershipApplication) => {
    if (!window.confirm(`Permanently delete application ${app.referenceNumber}?`)) return;
    setSaving(true);
    try {
      await deleteApplicationAdmin(app.id);
      await onRefresh();
      setActiveApp(null);
      onFeedback(`Deleted application ${app.referenceNumber}.`);
    } catch (err) {
      onFeedback(formatErrorForUser(err), true);
    } finally {
      setSaving(false);
    }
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
            {DEPT_NAMES.map((d) => (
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

      {/* Table */}
      <div className="bg-[#FCF9F2] border border-[#7B1E13]/25 rounded-sm overflow-x-auto">
        {filtered.length === 0 ? (
          <p className="text-sm text-[#5A4A42] p-10 text-center">
            No membership applications found matching your filters.
          </p>
        ) : (
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-[#F3EAD7] border-b border-[#7B1E13]/20 text-[#3D1425]">
                <th className="py-3 px-4 font-semibold">Reference</th>
                <th className="py-3 px-4 font-semibold">Student</th>
                <th className="py-3 px-4 font-semibold">Class / Roll</th>
                <th className="py-3 px-4 font-semibold">Department</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#7B1E13]/15">
              {filtered.map((app) => (
                <tr key={app.id} className="hover:bg-[#F8F3E9]/80">
                  <td className="py-3 px-4 font-mono text-xs tabular-nums text-[#641E32]">
                    {app.referenceNumber}
                  </td>
                  <td className="py-3 px-4 font-medium text-[#202020]">{app.fullName}</td>
                  <td className="py-3 px-4 text-[#4A3B35] tabular-nums">
                    {app.studentClass} ({app.section}) · Roll {app.studentId}
                  </td>
                  <td className="py-3 px-4 text-[#4A3B35]">{app.preferredDepartment}</td>
                  <td className="py-3 px-4 capitalize font-medium text-[#3D1425]">
                    {app.status}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => openDetails(app)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium border border-[#7B1E13]/30 hover:bg-[#641E32] hover:text-[#F8F3E9] rounded cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Review
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Review Modal */}
      {activeApp ? (
        <div
          className="fixed inset-0 z-50 bg-[#202020]/65 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Application ${activeApp.referenceNumber}`}
        >
          <div className="bg-[#FCF9F2] border border-[#7B1E13]/40 rounded-md max-w-2xl w-full max-h-[88vh] overflow-y-auto shadow-2xl">
            <div className="px-6 py-4 bg-[#641E32] text-[#F8F3E9] flex items-center justify-between">
              <div>
                <p className="text-xs text-[#E7CD91] tabular-nums">{activeApp.referenceNumber}</p>
                <h3 className="text-lg font-serif-display font-semibold">{activeApp.fullName}</h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveApp(null)}
                aria-label="Close modal"
                className="p-1.5 hover:bg-white/10 rounded cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-5 text-sm">
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-[#F3EAD7]/70 p-4 rounded-sm border border-[#7B1E13]/15">
                <div>
                  <dt className="text-xs text-[#7B1E13]">Class / Section / Roll</dt>
                  <dd className="font-semibold">
                    {activeApp.studentClass} ({activeApp.section}) · Roll {activeApp.studentId}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#7B1E13]">Contact Number</dt>
                  <dd className="font-semibold tabular-nums">{activeApp.contactNumber}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[#7B1E13]">Email</dt>
                  <dd>{activeApp.email || 'Not provided'}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[#7B1E13]">Preferred Department</dt>
                  <dd className="font-semibold">{activeApp.preferredDepartment}</dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-xs text-[#7B1E13]">Interests</dt>
                  <dd>{activeApp.interests.join(', ')}</dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-xs text-[#7B1E13]">Prior Experience</dt>
                  <dd>{activeApp.hasParticipated ? activeApp.experienceDetails || 'Yes' : 'None'}</dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-xs text-[#7B1E13]">Motivation</dt>
                  <dd>{activeApp.motivation}</dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-xs text-[#7B1E13]">Skills to Develop</dt>
                  <dd>{activeApp.skillsToDevelop}</dd>
                </div>
              </dl>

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
                  className="w-full px-3 py-2 text-sm bg-white border border-[#7B1E13]/25 rounded-md"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#7B1E13]/15">
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleStatusChange(activeApp, 'approved', true)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#1E523A] text-white rounded-md cursor-pointer disabled:opacity-60"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    Approve &amp; Add Member
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleStatusChange(activeApp, 'pending')}
                    className="px-3.5 py-2 text-xs font-medium bg-[#F3EAD7] text-[#3D1425] border border-[#7B1E13]/25 rounded-md cursor-pointer"
                  >
                    Mark Pending
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleStatusChange(activeApp, 'rejected')}
                    className="px-3.5 py-2 text-xs font-medium bg-[#7B1E13] text-white rounded-md cursor-pointer"
                  >
                    Reject
                  </button>
                </div>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleDelete(activeApp)}
                  className="inline-flex items-center gap-1 px-3 py-2 text-xs text-[#7B1E13] hover:bg-[#7B1E13]/10 rounded-md cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
