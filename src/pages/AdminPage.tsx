import React, { useCallback, useEffect, useState } from 'react';
import {
  Award,
  Bell,
  Calendar,
  ClipboardList,
  Database,
  Eye,
  EyeOff,
  Image as ImageIcon,
  LayoutDashboard,
  Lock,
  LogOut,
  Mail,
  Settings,
  ShieldCheck,
  Trash2,
  UserCheck,
  Users,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { AVILASH_LOGO_URL, CULTURAL_IMAGES } from '../data/seedData';
import { createSecondaryAdminAccount } from '../lib/firebase';
import {
  addAdminRecord,
  deleteContactMessageAdmin,
  deleteMemberAdmin,
  listAdmins,
  listAllAdmin,
  listApplicationsAdmin,
  listContactMessagesAdmin,
  listMembersAdmin,
  markContactMessageReviewed,
  removeAdminRecord,
  seedInitialContentToFirestore,
  updateAdminRecord,
} from '../lib/firestoreService';
import { authEmailToAdminId, formatErrorForUser } from '../utils/validation';
import { AdminApplicationsTab } from '../components/admin/AdminApplicationsTab';
import { AdminContentCrudTab } from '../components/admin/AdminContentCrudTab';
import { AdminSiteSettingsTab } from '../components/admin/AdminSiteSettingsTab';
import type {
  AchievementItem,
  AdminUser,
  ClubMember,
  ContactMessage,
  CulturalEvent,
  GalleryItem,
  MembershipApplication,
  NoticeItem,
  TeamProfile,
} from '../types';

type AdminTab =
  | 'overview'
  | 'applications'
  | 'members'
  | 'events'
  | 'gallery'
  | 'notices'
  | 'team'
  | 'achievements'
  | 'messages'
  | 'settings'
  | 'roles';

export function AdminPage() {
  const {
    user,
    authReady,
    isAdmin,
    adminRole,
    adminDisplayId,
    signInWithAdminId,
    logout,
    siteContent,
    refreshPublicData,
    navigate,
  } = useApp();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [feedback, setFeedback] = useState<{ msg: string; isError: boolean } | null>(null);
  const [loading, setLoading] = useState(false);

  // Login form state (never hardcoded, never stored in localStorage)
  const [loginId, setLoginId] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [loginSubmitting, setLoginSubmitting] = useState(false);

  const [applications, setApplications] = useState<MembershipApplication[]>([]);
  const [members, setMembers] = useState<ClubMember[]>([]);
  const [events, setEvents] = useState<CulturalEvent[]>([]);
  const [gallery, setGallery] = useState<GalleryItem[]>([]);
  const [notices, setNotices] = useState<NoticeItem[]>([]);
  const [team, setTeam] = useState<TeamProfile[]>([]);
  const [achievements, setAchievements] = useState<AchievementItem[]>([]);
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [admins, setAdmins] = useState<AdminUser[]>([]);

  // New Admin / Owner account form (accessible to both Owner and Admin)
  const [newAdminId, setNewAdminId] = useState('');
  const [newAdminName, setNewAdminName] = useState('');
  const [newAdminPassword, setNewAdminPassword] = useState('');
  const [showNewAdminPw, setShowNewAdminPw] = useState(false);
  const [newAdminRole, setNewAdminRole] = useState<'admin' | 'owner'>('admin');
  const [creatingAdmin, setCreatingAdmin] = useState(false);

  const showFeedback = useCallback((msg: string, isError = false) => {
    setFeedback({ msg, isError });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const refreshAdminData = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    try {
      const [apps, mbrs, evs, gal, nots, tm, ach, msgs, adms] = await Promise.all([
        listApplicationsAdmin(),
        listMembersAdmin(),
        listAllAdmin<CulturalEvent>('events'),
        listAllAdmin<GalleryItem>('gallery'),
        listAllAdmin<NoticeItem>('notices'),
        listAllAdmin<TeamProfile>('team'),
        listAllAdmin<AchievementItem>('achievements'),
        listContactMessagesAdmin(),
        listAdmins(),
      ]);
      setApplications(apps);
      setMembers(mbrs);
      setEvents(evs);
      setGallery(gal);
      setNotices(nots);
      setTeam(tm);
      setAchievements(ach);
      setMessages(msgs);
      setAdmins(adms);
      await refreshPublicData();
    } catch (err) {
      showFeedback(formatErrorForUser(err), true);
    } finally {
      setLoading(false);
    }
  }, [isAdmin, refreshPublicData, showFeedback]);

  useEffect(() => {
    if (authReady && isAdmin) {
      refreshAdminData();
    }
  }, [authReady, isAdmin, refreshAdminData]);

  const handleSeed = async () => {
    if (!user) return;
    if (!window.confirm('Populate Firestore with editable Avilash sample entries and default copy?')) {
      return;
    }
    setLoading(true);
    try {
      await seedInitialContentToFirestore(user.uid);
      await refreshAdminData();
      showFeedback('Initial sample content seeded to Firestore successfully.');
    } catch (err) {
      showFeedback(formatErrorForUser(err), true);
    } finally {
      setLoading(false);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    if (!loginId.trim() || !loginPassword) {
      setLoginError('Please enter both Admin ID and Password.');
      return;
    }
    setLoginSubmitting(true);
    try {
      await signInWithAdminId(loginId, loginPassword);
      setLoginPassword('');
    } catch (err) {
      setLoginError(formatErrorForUser(err));
    } finally {
      setLoginSubmitting(false);
    }
  };

  const handleAddAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !isAdmin) return;
    if (newAdminPassword.length < 6) {
      showFeedback('Password must be at least 6 characters long.', true);
      return;
    }
    setCreatingAdmin(true);
    try {
      const created = await createSecondaryAdminAccount(newAdminId, newAdminPassword);
      await addAdminRecord(
        created.uid,
        created.email,
        newAdminName.trim() || newAdminId.trim(),
        newAdminRole,
        user.uid
      );
      setNewAdminId('');
      setNewAdminName('');
      setNewAdminPassword('');
      setShowNewAdminPw(false);
      await refreshAdminData();
      showFeedback(`Created ${newAdminRole === 'owner' ? 'Owner' : 'Admin'} account with full access.`);
    } catch (err) {
      showFeedback(formatErrorForUser(err), true);
    } finally {
      setCreatingAdmin(false);
    }
  };

  // Loading state
  if (!authReady) {
    return (
      <div className="relative z-10 min-h-[70vh] flex items-center justify-center">
        <p className="text-sm text-[#3D1425]">Verifying administrator session...</p>
      </div>
    );
  }

  // Unauthenticated Admin ID & Password Login Gate
  if (!user) {
    return (
      <div className="relative z-10 min-h-[74vh] flex items-center justify-center px-5 py-16">
        <div className="max-w-md w-full bg-[#FCF9F2]/95 rulebook-outer-frame p-8 sm:p-10 rounded-sm">
          <div className="text-center mb-6">
            <img
              src={AVILASH_LOGO_URL}
              alt="Avilash Logo"
              referrerPolicy="no-referrer"
              className="h-16 w-auto mx-auto mb-4 mix-blend-multiply"
            />
            <h1 className="text-2xl font-serif-display font-semibold text-[#3D1425]">
              Avilash Admin Portal
            </h1>
            <p className="text-xs font-bengali-serif text-[#7B1E13] mt-1">
              অভিলাষ প্রশাসনিক ড্যাশবোর্ড
            </p>
          </div>

          <form onSubmit={handleLoginSubmit} className="space-y-4">
            {loginError ? (
              <div
                role="alert"
                className="px-3.5 py-2.5 text-xs bg-[#7B1E13]/10 border border-[#7B1E13]/40 text-[#7B1E13] rounded-md leading-relaxed"
              >
                {loginError}
              </div>
            ) : null}

            <div>
              <label
                htmlFor="admin-login-id"
                className="block text-xs font-semibold text-[#3D1425] mb-1.5"
              >
                Admin ID / Username
              </label>
              <input
                id="admin-login-id"
                name="adminId"
                type="text"
                autoComplete="username"
                required
                value={loginId}
                onChange={(e) => setLoginId(e.target.value)}
                placeholder="Enter Admin ID"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#7B1E13]/30 rounded-md focus:outline-none focus:border-[#641E32]"
              />
            </div>

            <div>
              <label
                htmlFor="admin-login-password"
                className="block text-xs font-semibold text-[#3D1425] mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="admin-login-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Enter Password"
                  className="w-full pl-3.5 pr-11 py-2.5 text-sm bg-white border border-[#7B1E13]/30 rounded-md focus:outline-none focus:border-[#641E32]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#7B1E13] hover:text-[#3D1425] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loginSubmitting}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold bg-[#641E32] text-[#F8F3E9] hover:bg-[#3D1425] disabled:opacity-60 rounded-md transition-colors cursor-pointer"
            >
              <Lock className="w-4 h-4" />
              {loginSubmitting ? 'Signing in...' : 'Sign In to Dashboard'}
            </button>
          </form>

          <p className="mt-5 text-center text-[11px] text-[#5A4A42]">
            Protected administrator access. Credentials are verified securely on the backend and
            never stored in frontend code.
          </p>
        </div>
      </div>
    );
  }

  // Authenticated but unauthorized
  if (!isAdmin) {
    return (
      <div className="relative z-10 min-h-[72vh] flex items-center justify-center px-5 py-16">
        <div className="max-w-md w-full bg-[#FCF9F2]/95 rulebook-outer-frame p-8 text-center rounded-sm space-y-4">
          <ShieldCheck className="w-10 h-10 text-[#7B1E13] mx-auto" />
          <h1 className="text-2xl font-serif-display font-semibold text-[#3D1425]">
            Access Restricted
          </h1>
          <p className="text-sm text-[#5A4A42]">
            Signed in as <strong>{authEmailToAdminId(user.email || '')}</strong>. This account is
            not currently authorized to access the Avilash dashboard.
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="px-4 py-2 text-xs font-medium border border-[#7B1E13]/30 rounded-md cursor-pointer"
            >
              Return Home
            </button>
            <button
              type="button"
              onClick={logout}
              className="px-4 py-2 text-xs font-semibold bg-[#641E32] text-[#F8F3E9] rounded-md cursor-pointer"
            >
              Logout
            </button>
          </div>
        </div>
      </div>
    );
  }

  const pendingCount = applications.filter((a) => a.status === 'pending').length;

  const navItems: { key: AdminTab; label: string; Icon: React.ElementType }[] = [
    { key: 'overview', label: 'Overview', Icon: LayoutDashboard },
    { key: 'applications', label: `Applications (${applications.length})`, Icon: ClipboardList },
    { key: 'members', label: `Members (${members.length})`, Icon: UserCheck },
    { key: 'events', label: 'Events', Icon: Calendar },
    { key: 'gallery', label: 'Gallery', Icon: ImageIcon },
    { key: 'notices', label: 'Notices', Icon: Bell },
    { key: 'team', label: 'Team', Icon: Users },
    { key: 'achievements', label: 'Achievements', Icon: Award },
    { key: 'messages', label: `Messages (${messages.length})`, Icon: Mail },
    { key: 'settings', label: 'Website CMS', Icon: Settings },
    { key: 'roles', label: 'Admin Accounts', Icon: ShieldCheck },
  ];

  return (
    <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        {/* Sidebar */}
        <aside className="w-full lg:w-60 shrink-0 bg-[#3D1425] text-[#F8F3E9] border border-[#C6A15B]/45 rounded-sm p-4 space-y-4">
          <div className="flex items-center gap-2.5 pb-3 border-b border-[#C6A15B]/25">
            <div className="bg-[#F8F3E9] p-1 rounded">
              <img
                src={AVILASH_LOGO_URL}
                alt="Avilash"
                referrerPolicy="no-referrer"
                className="h-8 w-auto"
              />
            </div>
            <div className="min-w-0">
              <p className="font-serif-display font-semibold text-sm truncate">Admin Panel</p>
              <p className="text-[11px] text-[#E7CD91] truncate">
                {adminRole === 'owner' ? 'Owner · Full Access' : 'Admin · Full Access'}
              </p>
            </div>
          </div>

          <nav className="flex lg:flex-col gap-1 overflow-x-auto pb-1 lg:pb-0">
            {navItems.map(({ key, label, Icon }) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={`flex items-center gap-2.5 px-3 py-2 text-xs font-medium rounded-md whitespace-nowrap transition-colors cursor-pointer ${
                  tab === key
                    ? 'bg-[#C6A15B] text-[#260B15]'
                    : 'text-[#F3EAD7]/85 hover:bg-[#641E32]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{label}</span>
              </button>
            ))}
          </nav>

          <div className="pt-3 border-t border-[#C6A15B]/25 space-y-2">
            <p className="text-[11px] text-[#F3EAD7]/70 truncate">
              {adminDisplayId || authEmailToAdminId(user.email || '')}
            </p>
            <button
              type="button"
              onClick={logout}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium border border-[#C6A15B]/40 hover:bg-[#641E32] rounded-md cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Logout
            </button>
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 min-w-0 w-full space-y-5">
          {feedback ? (
            <div
              className={`px-4 py-3 text-xs sm:text-sm rounded-sm border flex items-center justify-between ${
                feedback.isError
                  ? 'bg-[#7B1E13]/10 border-[#7B1E13]/40 text-[#7B1E13]'
                  : 'bg-[#1E523A]/10 border-[#1E523A]/40 text-[#1E523A]'
              }`}
            >
              <span>{feedback.msg}</span>
              <button
                type="button"
                onClick={() => setFeedback(null)}
                className="text-xs underline ml-4 cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          ) : null}

          {loading ? (
            <p className="text-xs text-[#5A4A42]">Syncing with Firestore...</p>
          ) : null}

          {/* OVERVIEW */}
          {tab === 'overview' ? (
            <div className="space-y-6">
              <div className="bg-[#FCF9F2] border border-[#7B1E13]/25 p-6 rounded-sm flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="text-2xl font-serif-display font-semibold text-[#3D1425]">
                    Dashboard Overview
                  </h1>
                  <p className="text-xs text-[#5A4A42] mt-1">
                    Manage Avilash applications, approved members, and live website content.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleSeed}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold border border-[#7B1E13]/35 text-[#641E32] hover:bg-[#F3EAD7] rounded-md cursor-pointer"
                >
                  <Database className="w-3.5 h-3.5" />
                  Seed Sample Content
                </button>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard label="Total Applications" value={applications.length} />
                <StatCard label="Pending Review" value={pendingCount} />
                <StatCard label="Approved Members" value={members.length} />
                <StatCard label="Total Events" value={events.length} />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-[#FCF9F2] border border-[#7B1E13]/25 p-5 rounded-sm space-y-2">
                  <h2 className="font-serif-display font-semibold text-[#3D1425]">
                    Quick Actions
                  </h2>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setTab('applications')}
                      className="px-3.5 py-2 text-xs font-semibold bg-[#641E32] text-[#F8F3E9] rounded-md cursor-pointer"
                    >
                      Review Applications
                    </button>
                    <button
                      type="button"
                      onClick={() => setTab('settings')}
                      className="px-3.5 py-2 text-xs font-medium border border-[#7B1E13]/30 text-[#3D1425] rounded-md cursor-pointer"
                    >
                      Edit Live Website Copy
                    </button>
                  </div>
                </div>
                <div className="bg-[#FCF9F2] border border-[#7B1E13]/25 p-5 rounded-sm space-y-1 text-xs text-[#5A4A42]">
                  <h2 className="font-serif-display text-sm font-semibold text-[#3D1425] mb-1">
                    Content Summary
                  </h2>
                  <p>Gallery Items: {gallery.length}</p>
                  <p>Notices Published: {notices.filter((n) => n.published).length}</p>
                  <p>Team Profiles: {team.length}</p>
                  <p>Contact Messages: {messages.length}</p>
                </div>
              </div>
            </div>
          ) : null}

          {/* APPLICATIONS */}
          {tab === 'applications' ? (
            <AdminApplicationsTab
              applications={applications}
              onRefresh={refreshAdminData}
              onFeedback={showFeedback}
            />
          ) : null}

          {/* MEMBERS */}
          {tab === 'members' ? (
            <div className="bg-[#FCF9F2] border border-[#7B1E13]/25 rounded-sm overflow-x-auto">
              <div className="px-5 py-4 border-b border-[#7B1E13]/20 flex items-center justify-between">
                <h2 className="font-serif-display text-lg font-semibold text-[#3D1425]">
                  Approved Club Members ({members.length})
                </h2>
              </div>
              {members.length === 0 ? (
                <p className="text-sm text-[#5A4A42] p-10 text-center">
                  Approve membership applications from the Applications tab to add members here.
                </p>
              ) : (
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <thead>
                    <tr className="bg-[#F3EAD7] border-b border-[#7B1E13]/20 text-[#3D1425]">
                      <th className="py-3 px-4 font-semibold">Name</th>
                      <th className="py-3 px-4 font-semibold">Class / Roll</th>
                      <th className="py-3 px-4 font-semibold">Department</th>
                      <th className="py-3 px-4 font-semibold">Contact</th>
                      <th className="py-3 px-4 font-semibold text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#7B1E13]/15">
                    {members.map((m) => (
                      <tr key={m.id}>
                        <td className="py-3 px-4 font-medium">{m.fullName}</td>
                        <td className="py-3 px-4 tabular-nums">
                          {m.studentClass} ({m.section}) · Roll {m.studentId}
                        </td>
                        <td className="py-3 px-4">{m.department}</td>
                        <td className="py-3 px-4 tabular-nums">{m.contactNumber}</td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={async () => {
                              if (!window.confirm(`Remove ${m.fullName} from Members?`)) return;
                              await deleteMemberAdmin(m.id);
                              await refreshAdminData();
                              showFeedback(`Removed ${m.fullName}.`);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs text-[#7B1E13] hover:bg-[#7B1E13]/10 rounded cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                            Remove
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          ) : null}

          {/* EVENTS */}
          {tab === 'events' ? (
            <AdminContentCrudTab
              title="Events Management"
              collectionName="events"
              items={events as unknown as ({ id: string } & Record<string, unknown>)[]}
              onRefresh={refreshAdminData}
              onFeedback={showFeedback}
              defaults={{
                titleEn: '',
                titleBn: '',
                category: 'Cultural Programs',
                status: 'Upcoming',
                dateLabel: 'Date TBA',
                venue: 'Dinajpur Zilla School',
                descriptionEn: '',
                descriptionBn: '',
                imageUrl: CULTURAL_IMAGES.hero,
                isSample: false,
                published: true,
              }}
              fields={[
                { key: 'titleEn', label: 'Title (English)', type: 'text', required: true, maxLength: 160 },
                { key: 'titleBn', label: 'Title (বাংলা)', type: 'text', required: true, maxLength: 180 },
                {
                  key: 'category',
                  label: 'Category',
                  type: 'select',
                  options: [
                    'Cultural Programs',
                    'Theatre Performances',
                    'Dance Performances',
                    'Music Events',
                    'Competitions',
                    'Special Celebrations',
                    'Workshops',
                  ],
                },
                { key: 'status', label: 'Status', type: 'select', options: ['Upcoming', 'Past', 'Draft'] },
                { key: 'dateLabel', label: 'Date Label', type: 'text', required: true, maxLength: 80 },
                { key: 'venue', label: 'Venue', type: 'text', maxLength: 160 },
                { key: 'descriptionEn', label: 'Description (English)', type: 'textarea', required: true, maxLength: 2000 },
                { key: 'descriptionBn', label: 'Description (বাংলা)', type: 'textarea', required: true, maxLength: 2000 },
                { key: 'imageUrl', label: 'Cover Image URL', type: 'image' },
                { key: 'isSample', label: 'Mark as Sample Entry', type: 'checkbox' },
                { key: 'published', label: 'Published (visible publicly)', type: 'checkbox' },
              ]}
            />
          ) : null}

          {/* GALLERY */}
          {tab === 'gallery' ? (
            <AdminContentCrudTab
              title="Gallery Management"
              collectionName="gallery"
              items={gallery as unknown as ({ id: string } & Record<string, unknown>)[]}
              onRefresh={refreshAdminData}
              onFeedback={showFeedback}
              defaults={{
                titleEn: '',
                titleBn: '',
                category: 'Performances',
                mediaType: 'image',
                mediaUrl: CULTURAL_IMAGES.hero,
                captionEn: '',
                captionBn: '',
                isSample: false,
                published: true,
              }}
              fields={[
                { key: 'titleEn', label: 'Title (English)', type: 'text', required: true, maxLength: 140 },
                { key: 'titleBn', label: 'Title (বাংলা)', type: 'text', required: true, maxLength: 160 },
                {
                  key: 'category',
                  label: 'Category',
                  type: 'select',
                  options: [
                    'Performances',
                    'Rehearsals',
                    'Behind the Scenes',
                    'Events',
                    'Team Moments',
                    'Achievements',
                  ],
                },
                { key: 'mediaType', label: 'Media Type', type: 'select', options: ['image', 'video'] },
                { key: 'mediaUrl', label: 'Image or Video Embed URL', type: 'image', required: true },
                { key: 'captionEn', label: 'Caption (English)', type: 'textarea', maxLength: 600 },
                { key: 'captionBn', label: 'Caption (বাংলা)', type: 'textarea', maxLength: 600 },
                { key: 'isSample', label: 'Mark as Demo Image', type: 'checkbox' },
                { key: 'published', label: 'Published', type: 'checkbox' },
              ]}
            />
          ) : null}

          {/* NOTICES */}
          {tab === 'notices' ? (
            <AdminContentCrudTab
              title="Notice Board Management"
              collectionName="notices"
              items={notices as unknown as ({ id: string } & Record<string, unknown>)[]}
              onRefresh={refreshAdminData}
              onFeedback={showFeedback}
              defaults={{
                titleEn: '',
                titleBn: '',
                category: 'Important',
                dateLabel: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
                bodyEn: '',
                bodyBn: '',
                attachmentUrl: '',
                attachmentLabel: '',
                pinned: false,
                published: true,
              }}
              fields={[
                { key: 'titleEn', label: 'Title (English)', type: 'text', required: true, maxLength: 180 },
                { key: 'titleBn', label: 'Title (বাংলা)', type: 'text', required: true, maxLength: 200 },
                {
                  key: 'category',
                  label: 'Category',
                  type: 'select',
                  options: ['Membership', 'Audition', 'Event', 'Rehearsal', 'Important'],
                },
                { key: 'dateLabel', label: 'Publication Date', type: 'text', required: true, maxLength: 60 },
                { key: 'bodyEn', label: 'Details (English)', type: 'textarea', required: true, maxLength: 3000 },
                { key: 'bodyBn', label: 'Details (বাংলা)', type: 'textarea', required: true, maxLength: 3000 },
                { key: 'attachmentUrl', label: 'Attachment URL (optional)', type: 'text', maxLength: 500 },
                { key: 'attachmentLabel', label: 'Attachment Label (optional)', type: 'text', maxLength: 120 },
                { key: 'pinned', label: 'Pin notice to top', type: 'checkbox' },
                { key: 'published', label: 'Published', type: 'checkbox' },
              ]}
            />
          ) : null}

          {/* TEAM */}
          {tab === 'team' ? (
            <AdminContentCrudTab
              title="Team & Advisors Management"
              collectionName="team"
              items={team as unknown as ({ id: string } & Record<string, unknown>)[]}
              onRefresh={refreshAdminData}
              onFeedback={showFeedback}
              defaults={{
                nameEn: '',
                nameBn: '',
                roleEn: '',
                roleBn: '',
                group: 'Leadership',
                department: '',
                bioEn: '',
                bioBn: '',
                photoUrl: '',
                orderIndex: 10,
                isPlaceholder: false,
                published: true,
              }}
              fields={[
                { key: 'nameEn', label: 'Full Name (English)', type: 'text', required: true, maxLength: 120 },
                { key: 'nameBn', label: 'Full Name (বাংলা)', type: 'text', required: true, maxLength: 140 },
                { key: 'roleEn', label: 'Position (English)', type: 'text', required: true, maxLength: 120 },
                { key: 'roleBn', label: 'Position (বাংলা)', type: 'text', required: true, maxLength: 140 },
                {
                  key: 'group',
                  label: 'Section Group',
                  type: 'select',
                  options: ['Authority', 'Advisors', 'Leadership', 'Coordinators', 'Executive'],
                },
                { key: 'department', label: 'Department', type: 'text', maxLength: 100 },
                { key: 'bioEn', label: 'Short Bio (English)', type: 'textarea', maxLength: 800 },
                { key: 'bioBn', label: 'Short Bio (বাংলা)', type: 'textarea', maxLength: 800 },
                { key: 'photoUrl', label: 'Profile Photo URL', type: 'image' },
                { key: 'orderIndex', label: 'Display Order', type: 'number' },
                { key: 'isPlaceholder', label: 'Mark as Placeholder', type: 'checkbox' },
                { key: 'published', label: 'Published', type: 'checkbox' },
              ]}
            />
          ) : null}

          {/* ACHIEVEMENTS */}
          {tab === 'achievements' ? (
            <AdminContentCrudTab
              title="Achievements Management"
              collectionName="achievements"
              items={achievements as unknown as ({ id: string } & Record<string, unknown>)[]}
              onRefresh={refreshAdminData}
              onFeedback={showFeedback}
              defaults={{
                titleEn: '',
                titleBn: '',
                category: 'Awards',
                dateLabel: '',
                descriptionEn: '',
                descriptionBn: '',
                imageUrl: CULTURAL_IMAGES.arts,
                isSample: false,
                published: true,
              }}
              fields={[
                { key: 'titleEn', label: 'Achievement Title (English)', type: 'text', required: true, maxLength: 160 },
                { key: 'titleBn', label: 'Achievement Title (বাংলা)', type: 'text', required: true, maxLength: 180 },
                {
                  key: 'category',
                  label: 'Category',
                  type: 'select',
                  options: ['Awards', 'Competitions', 'Theatre', 'School Events', 'Recognitions'],
                },
                { key: 'dateLabel', label: 'Date / Year', type: 'text', required: true, maxLength: 60 },
                { key: 'descriptionEn', label: 'Description (English)', type: 'textarea', required: true, maxLength: 1500 },
                { key: 'descriptionBn', label: 'Description (বাংলা)', type: 'textarea', required: true, maxLength: 1500 },
                { key: 'imageUrl', label: 'Certificate / Photo URL', type: 'image' },
                { key: 'isSample', label: 'Mark as Sample', type: 'checkbox' },
                { key: 'published', label: 'Published', type: 'checkbox' },
              ]}
            />
          ) : null}

          {/* CONTACT MESSAGES */}
          {tab === 'messages' ? (
            <div className="bg-[#FCF9F2] border border-[#7B1E13]/25 rounded-sm overflow-hidden">
              <div className="px-5 py-4 border-b border-[#7B1E13]/20">
                <h2 className="font-serif-display text-lg font-semibold text-[#3D1425]">
                  Contact Form Inquiries
                </h2>
              </div>
              {messages.length === 0 ? (
                <p className="text-sm text-[#5A4A42] p-10 text-center">No inquiries received yet.</p>
              ) : (
                <div className="divide-y divide-[#7B1E13]/15">
                  {messages.map((msg) => (
                    <div key={msg.id} className="p-5 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold text-[#202020]">{msg.subject}</p>
                          <p className="text-xs text-[#7B1E13]">
                            {msg.senderName} · {msg.senderEmail} · {msg.status}
                          </p>
                        </div>
                        <div className="flex gap-2">
                          {msg.status === 'new' ? (
                            <button
                              type="button"
                              onClick={async () => {
                                await markContactMessageReviewed(msg.id);
                                await refreshAdminData();
                                showFeedback('Marked inquiry as reviewed.');
                              }}
                              className="px-3 py-1 text-xs border border-[#7B1E13]/25 hover:bg-[#F3EAD7] rounded cursor-pointer"
                            >
                              Mark Reviewed
                            </button>
                          ) : null}
                          <button
                            type="button"
                            onClick={async () => {
                              await deleteContactMessageAdmin(msg.id);
                              await refreshAdminData();
                              showFeedback('Deleted message.');
                            }}
                            className="px-3 py-1 text-xs text-[#7B1E13] hover:bg-[#7B1E13]/10 rounded cursor-pointer"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                      <p className="text-sm text-[#4A3B35] whitespace-pre-line">{msg.message}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : null}

          {/* WEBSITE CMS SETTINGS */}
          {tab === 'settings' ? (
            <AdminSiteSettingsTab
              siteContent={siteContent}
              uid={user.uid}
              onPublished={refreshPublicData}
              onFeedback={showFeedback}
            />
          ) : null}

          {/* ADMIN ACCOUNTS & ROLES (Identical full permissions for Owner & Admin) */}
          {tab === 'roles' ? (
            <div className="space-y-6">
              <form
                onSubmit={handleAddAdmin}
                className="bg-[#FCF9F2] border border-[#7B1E13]/25 p-6 rounded-sm space-y-4"
              >
                <div>
                  <h2 className="font-serif-display text-lg font-semibold text-[#3D1425]">
                    Create Owner or Admin Account
                  </h2>
                  <p className="text-xs text-[#5A4A42] mt-1">
                    Both <strong>Owner</strong> and <strong>Admin</strong> roles have identical,
                    unrestricted access to every dashboard feature.
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <input
                    required
                    minLength={3}
                    maxLength={64}
                    placeholder="Admin ID / Username"
                    value={newAdminId}
                    onChange={(e) => setNewAdminId(e.target.value)}
                    className="px-3 py-2 text-sm bg-white border border-[#7B1E13]/25 rounded-md"
                  />
                  <input
                    required
                    maxLength={120}
                    placeholder="Display Name"
                    value={newAdminName}
                    onChange={(e) => setNewAdminName(e.target.value)}
                    className="px-3 py-2 text-sm bg-white border border-[#7B1E13]/25 rounded-md"
                  />
                  <div className="relative">
                    <input
                      required
                      minLength={6}
                      type={showNewAdminPw ? 'text' : 'password'}
                      autoComplete="new-password"
                      placeholder="Password (min 6 characters)"
                      value={newAdminPassword}
                      onChange={(e) => setNewAdminPassword(e.target.value)}
                      className="w-full pl-3 pr-10 py-2 text-sm bg-white border border-[#7B1E13]/25 rounded-md"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewAdminPw((prev) => !prev)}
                      aria-label={showNewAdminPw ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#7B1E13] cursor-pointer"
                    >
                      {showNewAdminPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  <select
                    value={newAdminRole}
                    onChange={(e) => setNewAdminRole(e.target.value as 'admin' | 'owner')}
                    className="px-3 py-2 text-sm bg-white border border-[#7B1E13]/25 rounded-md"
                  >
                    <option value="admin">Admin (Full Access)</option>
                    <option value="owner">Owner (Full Access)</option>
                  </select>
                </div>
                <button
                  type="submit"
                  disabled={creatingAdmin}
                  className="px-5 py-2 text-xs font-semibold bg-[#641E32] text-[#F8F3E9] hover:bg-[#3D1425] disabled:opacity-60 rounded-md cursor-pointer"
                >
                  {creatingAdmin ? 'Creating Account...' : 'Create Account'}
                </button>
              </form>

              <div className="bg-[#FCF9F2] border border-[#7B1E13]/25 rounded-sm overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead>
                    <tr className="bg-[#F3EAD7] border-b border-[#7B1E13]/20 text-[#3D1425]">
                      <th className="py-3 px-4">Display Name</th>
                      <th className="py-3 px-4">Admin ID</th>
                      <th className="py-3 px-4">Role (Equal Access)</th>
                      <th className="py-3 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#7B1E13]/15">
                    {admins.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="py-6 px-4 text-center text-xs text-[#5A4A42]">
                          Primary account <strong>{adminDisplayId || authEmailToAdminId(user.email || '')}</strong> is active with full permissions. Add additional Owner or Admin accounts above.
                        </td>
                      </tr>
                    ) : (
                      admins.map((a) => (
                        <tr key={a.id}>
                          <td className="py-3 px-4">{a.displayName}</td>
                          <td className="py-3 px-4 font-mono text-xs">{authEmailToAdminId(a.email)}</td>
                          <td className="py-3 px-4">
                            <select
                              aria-label={`Role for ${a.displayName}`}
                              value={a.role}
                              onChange={async (e) => {
                                const nextRole = e.target.value as 'owner' | 'admin';
                                try {
                                  await updateAdminRecord(a.id, a.displayName, nextRole);
                                  await refreshAdminData();
                                  showFeedback(`Updated ${a.displayName} to ${nextRole}.`);
                                } catch (err) {
                                  showFeedback(formatErrorForUser(err), true);
                                }
                              }}
                              className="px-2 py-1 text-xs bg-white border border-[#7B1E13]/25 rounded"
                            >
                              <option value="admin">Admin</option>
                              <option value="owner">Owner</option>
                            </select>
                          </td>
                          <td className="py-3 px-4 text-right">
                            {a.id !== user.uid ? (
                              <button
                                type="button"
                                onClick={async () => {
                                  if (!window.confirm(`Remove access for ${authEmailToAdminId(a.email)}?`)) return;
                                  try {
                                    await removeAdminRecord(a.id);
                                    await refreshAdminData();
                                    showFeedback(`Removed access for ${authEmailToAdminId(a.email)}.`);
                                  } catch (err) {
                                    showFeedback(formatErrorForUser(err), true);
                                  }
                                }}
                                className="text-xs text-[#7B1E13] hover:underline cursor-pointer"
                              >
                                Remove
                              </button>
                            ) : (
                              <span className="text-xs text-[#5A4A42]">Current</span>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          ) : null}
        </main>
      </div>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="bg-[#FCF9F2] border border-[#7B1E13]/25 p-5 rounded-sm">
      <p className="text-xs text-[#7B1E13]">{label}</p>
      <p className="mt-1.5 text-3xl font-serif-display font-bold text-[#3D1425] tabular-nums">
        {value}
      </p>
    </div>
  );
}
