import React, { useCallback, useEffect, useState } from 'react';
import {
  Award,
  Bell,
  BookOpen,
  Calendar,
  ClipboardList,
  Database,
  Eye,
  EyeOff,
  Film,
  Home,
  Image as ImageIcon,
  Images,
  Info,
  Layers,
  LayoutDashboard,
  Lock,
  LogOut,
  Mail,
  Music,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserCheck,
  Users,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { createSecondaryAdminAccount } from '../lib/firebase';
import {
  addAdminRecord,
  deleteContactMessageAdmin,
  listAdmins,
  listAllAdmin,
  listApplicationsAdmin,
  listContactMessagesAdmin,
  listMemberAuditLogsAdmin,
  listMembersAdmin,
  markContactMessageReviewed,
  removeAdminRecord,
  seedDepartmentsToFirestore,
  seedInitialContentToFirestore,
  updateAdminRecord,
} from '../lib/firestoreService';
import { authEmailToAdminId, formatErrorForUser } from '../utils/validation';
import { AvilashCircularLogo } from '../components/HeritageOrnament';
import { AdminApplicationsTab } from '../components/admin/AdminApplicationsTab';
import { AdminContentCrudTab } from '../components/admin/AdminContentCrudTab';
import { AdminDemoContentTab } from '../components/admin/AdminDemoContentTab';
import { AdminGalleryAlbumsTab } from '../components/admin/AdminGalleryAlbumsTab';
import { AdminHomeAboutTab } from '../components/admin/AdminHomeAboutTab';
import { AdminImageHealthTab } from '../components/admin/AdminImageHealthTab';
import { AdminMembersTab } from '../components/admin/AdminMembersTab';
import { AdminSimulatorSongsTab } from '../components/admin/AdminSimulatorSongsTab';
import { AdminSiteSettingsTab } from '../components/admin/AdminSiteSettingsTab';
import { AdminStorageUsageCard } from '../components/admin/AdminStorageUsageCard';
import { collectDemoEntries } from '../utils/demoContent';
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
  MemberAuditLog,
  MembershipApplication,
  NoticeItem,
  OfficialThingItem,
  SimulatorSong,
  TeamProfile,
  VideoItem,
} from '../types';

type AdminTab =
  | 'overview'
  | 'home'
  | 'about'
  | 'departments'
  | 'applications'
  | 'members'
  | 'articles'
  | 'events'
  | 'galleryAlbums'
  | 'gallery'
  | 'notices'
  | 'officialThings'
  | 'videos'
  | 'simulatorSongs'
  | 'imageHealth'
  | 'team'
  | 'achievements'
  | 'messages'
  | 'demoContent'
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
    departments: liveDepartments,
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
  const [departments, setDepartments] = useState<Department[]>([]);
  const [articles, setArticles] = useState<ArticleItem[]>([]);
  const [events, setEvents] = useState<CulturalEvent[]>([]);
  const [galleryAlbums, setGalleryAlbums] = useState<GalleryAlbum[]>([]);
  const [gallery, setGallery] = useState<GalleryItem[]>([]);
  const [notices, setNotices] = useState<NoticeItem[]>([]);
  const [officialThings, setOfficialThings] = useState<OfficialThingItem[]>([]);
  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [simulatorSongs, setSimulatorSongs] = useState<SimulatorSong[]>([]);
  const [team, setTeam] = useState<TeamProfile[]>([]);
  const [achievements, setAchievements] = useState<AchievementItem[]>([]);
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [admins, setAdmins] = useState<AdminUser[]>([]);
  const [auditLogs, setAuditLogs] = useState<MemberAuditLog[]>([]);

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
      const results = await Promise.allSettled([
        listApplicationsAdmin(),
        listMembersAdmin(),
        listAllAdmin<Department>('departments'),
        listAllAdmin<ArticleItem>('articles'),
        listAllAdmin<CulturalEvent>('events'),
        listAllAdmin<GalleryAlbum>('galleryAlbums'),
        listAllAdmin<GalleryItem>('gallery'),
        listAllAdmin<NoticeItem>('notices'),
        listAllAdmin<OfficialThingItem>('officialThings'),
        listAllAdmin<VideoItem>('videos'),
        listAllAdmin<SimulatorSong>('simulatorSongs'),
        listAllAdmin<TeamProfile>('team'),
        listAllAdmin<AchievementItem>('achievements'),
        listContactMessagesAdmin(),
        listAdmins(),
        listMemberAuditLogsAdmin(),
      ]);

      const [
        appsR,
        mbrsR,
        depsR,
        artsR,
        evsR,
        albR,
        galR,
        notsR,
        offR,
        vidR,
        simSongsR,
        tmR,
        achR,
        msgsR,
        admsR,
        logsR,
      ] = results;
      const failedLabels: string[] = [];

      if (appsR.status === 'fulfilled') setApplications(appsR.value);
      else failedLabels.push('applications');

      if (mbrsR.status === 'fulfilled') setMembers(mbrsR.value);
      else failedLabels.push('members');

      if (depsR.status === 'fulfilled') {
        setDepartments(
          [...depsR.value].sort((a, b) => (a.orderIndex ?? 99) - (b.orderIndex ?? 99))
        );
      } else failedLabels.push('departments');

      if (artsR.status === 'fulfilled') setArticles(artsR.value);
      else failedLabels.push('articles');

      if (evsR.status === 'fulfilled') setEvents(evsR.value);
      else failedLabels.push('events');

      if (albR.status === 'fulfilled') setGalleryAlbums(albR.value);
      else failedLabels.push('gallery albums');

      if (galR.status === 'fulfilled') setGallery(galR.value);
      else failedLabels.push('gallery');

      if (notsR.status === 'fulfilled') setNotices(notsR.value);
      else failedLabels.push('notices');

      if (offR.status === 'fulfilled') {
        setOfficialThings(
          [...offR.value].sort((a, b) => (a.orderIndex ?? 99) - (b.orderIndex ?? 99))
        );
      } else failedLabels.push('official things');

      if (vidR.status === 'fulfilled') {
        setVideos(
          [...vidR.value].sort((a, b) => (a.orderIndex ?? 99) - (b.orderIndex ?? 99))
        );
      } else failedLabels.push('videos');

      if (simSongsR.status === 'fulfilled') {
        setSimulatorSongs(
          [...simSongsR.value].sort((a, b) => (a.orderIndex ?? 99) - (b.orderIndex ?? 99))
        );
      } else failedLabels.push('simulator songs');

      if (tmR.status === 'fulfilled') setTeam(tmR.value);
      else failedLabels.push('team');

      if (achR.status === 'fulfilled') setAchievements(achR.value);
      else failedLabels.push('achievements');

      if (msgsR.status === 'fulfilled') setMessages(msgsR.value);
      else failedLabels.push('messages');

      if (admsR.status === 'fulfilled') setAdmins(admsR.value);
      else failedLabels.push('admins');

      if (logsR.status === 'fulfilled') setAuditLogs(logsR.value);

      await refreshPublicData();

      if (failedLabels.length > 0) {
        const firstErr = results.find((r): r is PromiseRejectedResult => r.status === 'rejected');
        showFeedback(
          `Could not load ${failedLabels.join(', ')}. ${firstErr ? formatErrorForUser(firstErr.reason) : ''}`.trim(),
          true
        );
      }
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
            <div className="flex justify-center mb-4">
              <AvilashCircularLogo
                sizeClass="w-20 h-20"
                className="border-2 border-[#C6A15B]/75 shadow-sm"
              />
            </div>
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
  const demoCount = collectDemoEntries({
    articles: articles as unknown as ({ id: string } & Record<string, unknown>)[],
    events: events as unknown as ({ id: string } & Record<string, unknown>)[],
    galleryAlbums: galleryAlbums as unknown as ({ id: string } & Record<string, unknown>)[],
    gallery: gallery as unknown as ({ id: string } & Record<string, unknown>)[],
    notices: notices as unknown as ({ id: string } & Record<string, unknown>)[],
    team: team as unknown as ({ id: string } & Record<string, unknown>)[],
    achievements: achievements as unknown as ({ id: string } & Record<string, unknown>)[],
  }).length;
  const existingMemberAppIds = new Set(
    members.map((m) => m.applicationId).filter(Boolean)
  );

  const adminActor = {
    uid: user.uid,
    name: adminDisplayId || authEmailToAdminId(user.email || ''),
  };

  const navGroups: {
    heading: string;
    items: { key: AdminTab; label: string; Icon: React.ElementType }[];
  }[] = [
    {
      heading: 'Dashboard',
      items: [{ key: 'overview', label: 'Overview', Icon: LayoutDashboard }],
    },
    {
      heading: 'Website Pages',
      items: [
        { key: 'home', label: 'Home Page', Icon: Home },
        { key: 'about', label: 'About Us', Icon: Info },
        { key: 'departments', label: `Departments (${departments.length})`, Icon: Layers },
        { key: 'settings', label: 'Settings & Contact', Icon: Settings },
      ],
    },
    {
      heading: 'Content & Media',
      items: [
        { key: 'articles', label: `Articles (${articles.length})`, Icon: BookOpen },
        { key: 'events', label: `Events (${events.length})`, Icon: Calendar },
        { key: 'galleryAlbums', label: `Gallery Albums (${galleryAlbums.length})`, Icon: Images },
        { key: 'gallery', label: `Single Photos (${gallery.length})`, Icon: ImageIcon },
        { key: 'notices', label: 'Notices', Icon: Bell },
        { key: 'officialThings', label: `Official Things (${officialThings.length})`, Icon: Music },
        { key: 'videos', label: `Videos (${videos.length})`, Icon: Film },
        { key: 'simulatorSongs', label: `Simulator Songs (${simulatorSongs.length})`, Icon: Music },
        { key: 'imageHealth', label: 'Image Health', Icon: ShieldAlert },
        { key: 'team', label: 'Team', Icon: Users },
        { key: 'achievements', label: 'Achievements', Icon: Award },
      ],
    },
    {
      heading: 'Admissions & Access',
      items: [
        { key: 'applications', label: `Applications (${applications.length})`, Icon: ClipboardList },
        { key: 'members', label: `Members (${members.length})`, Icon: UserCheck },
        { key: 'messages', label: `Messages (${messages.length})`, Icon: Mail },
        {
          key: 'demoContent',
          label: demoCount > 0 ? `Demo Content (${demoCount})` : 'Demo Content',
          Icon: Trash2,
        },
        { key: 'roles', label: 'Admin Accounts', Icon: ShieldCheck },
      ],
    },
  ];

  const handleImportDefaultDepartments = async () => {
    if (
      !window.confirm(
        'Import the 6 standard Avilash departments into Firestore so you can edit, reorder, or delete them?'
      )
    ) {
      return;
    }
    setLoading(true);
    try {
      await seedDepartmentsToFirestore();
      await refreshAdminData();
      showFeedback('Imported the 6 default Avilash departments into Firestore.');
    } catch (err) {
      showFeedback(formatErrorForUser(err), true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        {/* Sidebar */}
        <aside className="w-full lg:w-64 shrink-0 bg-[#3D1425] text-[#F8F3E9] border border-[#C6A15B]/45 rounded-sm p-4 space-y-4">
          <div className="flex items-center gap-2.5 pb-3 border-b border-[#C6A15B]/25">
            <AvilashCircularLogo
              sizeClass="w-10 h-10"
              alt="Avilash"
              className="border border-[#C6A15B]/75"
            />
            <div className="min-w-0">
              <p className="font-serif-display font-semibold text-sm truncate">Avilash Admin</p>
              <p className="text-[11px] text-[#E7CD91] truncate">
                {adminRole === 'owner' ? 'Owner · Full Access' : 'Admin · Full Access'}
              </p>
            </div>
          </div>

          <nav className="flex lg:flex-col gap-3 overflow-x-auto pb-1 lg:pb-0">
            {navGroups.map((group) => (
              <div key={group.heading} className="flex lg:flex-col gap-1 shrink-0">
                <p className="hidden lg:block px-3 pt-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#E7CD91]/70">
                  {group.heading}
                </p>
                {group.items.map(({ key, label, Icon }) => (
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
              </div>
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

              <AdminStorageUsageCard compact />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-[#FCF9F2] border border-[#7B1E13]/25 p-5 rounded-sm space-y-2">
                  <h2 className="font-serif-display font-semibold text-[#3D1425]">
                    Quick Actions
                  </h2>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setTab('home')}
                      className="px-3.5 py-2 text-xs font-semibold bg-[#641E32] text-[#F8F3E9] rounded-md cursor-pointer"
                    >
                      Edit Home Page
                    </button>
                    <button
                      type="button"
                      onClick={() => setTab('about')}
                      className="px-3.5 py-2 text-xs font-medium bg-[#F3EAD7] border border-[#7B1E13]/30 text-[#3D1425] rounded-md cursor-pointer"
                    >
                      Edit About Us
                    </button>
                    <button
                      type="button"
                      onClick={() => setTab('departments')}
                      className="px-3.5 py-2 text-xs font-medium border border-[#7B1E13]/30 text-[#3D1425] rounded-md cursor-pointer"
                    >
                      Manage Departments
                    </button>
                    <button
                      type="button"
                      onClick={() => setTab('galleryAlbums')}
                      className="px-3.5 py-2 text-xs font-medium border border-[#7B1E13]/30 text-[#3D1425] rounded-md cursor-pointer"
                    >
                      Manage Gallery Albums
                    </button>
                    <button
                      type="button"
                      onClick={() => setTab('applications')}
                      className="px-3.5 py-2 text-xs font-medium border border-[#7B1E13]/30 text-[#3D1425] rounded-md cursor-pointer"
                    >
                      Review Applications
                    </button>
                    <button
                      type="button"
                      onClick={() => setTab('imageHealth')}
                      className="px-3.5 py-2 text-xs font-medium border border-[#7B1E13]/30 text-[#7B1E13] hover:bg-[#7B1E13]/10 rounded-md cursor-pointer"
                    >
                      Check Image Health
                    </button>
                    <button
                      type="button"
                      onClick={() => setTab('simulatorSongs')}
                      className="px-3.5 py-2 text-xs font-medium border border-[#7B1E13]/30 text-[#3D1425] hover:bg-[#F3EAD7] rounded-md cursor-pointer"
                    >
                      Simulator Songs
                    </button>
                    <button
                      type="button"
                      onClick={() => setTab('demoContent')}
                      className="px-3.5 py-2 text-xs font-medium border border-[#7B1E13]/30 text-[#7B1E13] hover:bg-[#7B1E13]/10 rounded-md cursor-pointer"
                    >
                      Demo Content Management{demoCount > 0 ? ` (${demoCount})` : ''}
                    </button>
                  </div>
                </div>
                <div className="bg-[#FCF9F2] border border-[#7B1E13]/25 p-5 rounded-sm space-y-1 text-xs text-[#5A4A42]">
                  <h2 className="font-serif-display text-sm font-semibold text-[#3D1425] mb-1">
                    Content Summary
                  </h2>
                  <p>Departments: {departments.length} in database ({liveDepartments.length} active on site)</p>
                  <p>Articles: {articles.length} ({articles.filter((a) => a.published).length} published)</p>
                  <p>Gallery Albums: {galleryAlbums.length} · Legacy Photos: {gallery.length}</p>
                  <p>Notices Published: {notices.filter((n) => n.published).length}</p>
                  <p>Official Things: {officialThings.length} ({officialThings.filter((i) => i.published).length} published)</p>
                  <p>Videos: {videos.length} ({videos.filter((v) => v.published).length} published)</p>
                  <p>Simulator Songs: {simulatorSongs.length} ({simulatorSongs.filter((s) => s.published).length} published)</p>
                  <p>Team Profiles: {team.length}</p>
                  <p>Achievements: {achievements.length}</p>
                  <p>Contact Messages: {messages.length}</p>
                </div>
              </div>
            </div>
          ) : null}

          {/* HOME PAGE CMS */}
          {tab === 'home' ? (
            <AdminHomeAboutTab
              mode="home"
              siteContent={siteContent}
              uid={user.uid}
              onPublished={refreshPublicData}
              onFeedback={showFeedback}
            />
          ) : null}

          {/* ABOUT PAGE CMS */}
          {tab === 'about' ? (
            <AdminHomeAboutTab
              mode="about"
              siteContent={siteContent}
              uid={user.uid}
              onPublished={refreshPublicData}
              onFeedback={showFeedback}
            />
          ) : null}

          {/* DEPARTMENTS CRUD */}
          {tab === 'departments' ? (
            <AdminContentCrudTab
              title="Departments Management"
              entitySingular="Department"
              collectionName="departments"
              uploadFolder="images/departments"
              items={departments as unknown as ({ id: string } & Record<string, unknown>)[]}
              onRefresh={refreshAdminData}
              onFeedback={showFeedback}
              headerActions={
                <button
                  type="button"
                  onClick={handleImportDefaultDepartments}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#F3EAD7] text-[#3D1425] border border-[#7B1E13]/30 hover:bg-[#E7D8BA] rounded-md cursor-pointer"
                >
                  <Database className="w-3.5 h-3.5" />
                  Import Default 6 Departments
                </button>
              }
              defaults={{
                slug: '',
                nameEn: '',
                nameBn: '',
                shortDescEn: '',
                shortDescBn: '',
                fullDescEn: '',
                fullDescBn: '',
                activitiesEn: [],
                activitiesBn: [],
                skillsEn: [],
                skillsBn: [],
                imageUrl: '',
                images: [],
                videos: [],
                orderIndex: departments.length + 1,
                isSample: false,
                published: true,
              }}
              fields={[
                { key: 'nameEn', label: 'Department Name (English)', type: 'text', required: true, maxLength: 140 },
                { key: 'nameBn', label: 'Department Name (বাংলা)', type: 'text', required: true, maxLength: 160 },
                {
                  key: 'slug',
                  label: 'URL Slug (e.g., theatre, music)',
                  type: 'text',
                  required: true,
                  maxLength: 80,
                  helperText: 'Short lowercase identifier without spaces.',
                },
                { key: 'shortDescEn', label: 'Short Summary (English)', type: 'textarea', rows: 2, required: true, maxLength: 1000 },
                { key: 'shortDescBn', label: 'Short Summary (বাংলা)', type: 'textarea', rows: 2, required: true, maxLength: 1000 },
                { key: 'fullDescEn', label: 'Full Description (English)', type: 'textarea', rows: 5, required: true, maxLength: 5000 },
                { key: 'fullDescBn', label: 'Full Description (বাংলা)', type: 'textarea', rows: 5, required: true, maxLength: 5000 },
                {
                  key: 'activitiesEn',
                  label: 'Activities (English — one per line)',
                  type: 'stringList',
                  rows: 4,
                  helperText: 'Press Enter between each activity.',
                },
                {
                  key: 'activitiesBn',
                  label: 'Activities (বাংলা — প্রতি লাইনে একটি)',
                  type: 'stringList',
                  rows: 4,
                },
                {
                  key: 'skillsEn',
                  label: 'Skills Learned (English — one per line)',
                  type: 'stringList',
                  rows: 3,
                },
                {
                  key: 'skillsBn',
                  label: 'Skills Learned (বাংলা — প্রতি লাইনে একটি)',
                  type: 'stringList',
                  rows: 3,
                },
                { key: 'imageUrl', label: 'Department Cover Image', type: 'image' },
                {
                  key: 'images',
                  label: 'Additional Department Images',
                  type: 'multiImage',
                  helperText: 'Drag and drop extra images, reorder them, or remove anytime.',
                },
                {
                  key: 'videos',
                  label: 'Department Videos (Optional — Multiple URLs)',
                  type: 'multiVideo',
                  helperText: 'Attach optional rehearsal or performance videos (YouTube, Vimeo, Drive, or MP4).',
                },
                { key: 'orderIndex', label: 'Display Order', type: 'number' },
                { key: 'isSample', label: 'Mark as Sample Entry', type: 'checkbox' },
                { key: 'published', label: 'Published (visible on public site)', type: 'checkbox' },
              ]}
            />
          ) : null}

          {/* APPLICATIONS */}
          {tab === 'applications' ? (
            <AdminApplicationsTab
              applications={applications}
              members={members}
              existingMemberAppIds={existingMemberAppIds}
              adminActor={adminActor}
              onRefresh={refreshAdminData}
              onFeedback={showFeedback}
            />
          ) : null}

          {/* MEMBERS */}
          {tab === 'members' ? (
            <AdminMembersTab
              members={members}
              auditLogs={auditLogs}
              adminActor={adminActor}
              onRefresh={refreshAdminData}
              onFeedback={showFeedback}
            />
          ) : null}

          {/* ARTICLES */}
          {tab === 'articles' ? (
            <AdminContentCrudTab
              title="Articles Management"
              entitySingular="Article"
              collectionName="articles"
              uploadFolder="images/articles"
              items={articles as unknown as ({ id: string } & Record<string, unknown>)[]}
              onRefresh={refreshAdminData}
              onFeedback={showFeedback}
              defaults={{
                titleEn: '',
                titleBn: '',
                category: 'Culture',
                author: 'Avilash Editorial',
                dateLabel: new Date().toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                }),
                summaryEn: '',
                summaryBn: '',
                contentEn: '',
                contentBn: '',
                imageUrl: '',
                images: [],
                videos: [],
                isSample: false,
                published: true,
              }}
              fields={[
                { key: 'titleEn', label: 'Article Title (English)', type: 'text', required: true, maxLength: 180 },
                { key: 'titleBn', label: 'Article Title (বাংলা)', type: 'text', required: true, maxLength: 200 },
                {
                  key: 'category',
                  label: 'Category',
                  type: 'select',
                  options: [
                    'Culture',
                    'Theatre',
                    'Music',
                    'Dance',
                    'Literature',
                    'Campus Stories',
                    'Announcements',
                  ],
                },
                { key: 'author', label: 'Author', type: 'text', maxLength: 120 },
                { key: 'dateLabel', label: 'Publication Date', type: 'text', required: true, maxLength: 60 },
                { key: 'summaryEn', label: 'Short Summary (English)', type: 'textarea', rows: 3, required: true, maxLength: 600 },
                { key: 'summaryBn', label: 'Short Summary (বাংলা)', type: 'textarea', rows: 3, required: true, maxLength: 600 },
                { key: 'contentEn', label: 'Full Content (English)', type: 'textarea', rows: 8, required: true, maxLength: 12000 },
                { key: 'contentBn', label: 'Full Content (বাংলা)', type: 'textarea', rows: 8, required: true, maxLength: 12000 },
                { key: 'imageUrl', label: 'Cover Image', type: 'image' },
                {
                  key: 'images',
                  label: 'Additional Article Images',
                  type: 'multiImage',
                  helperText: 'Drag and drop multiple images, reorder them, or add optional captions.',
                },
                {
                  key: 'videos',
                  label: 'Article Videos (Optional — Multiple URLs)',
                  type: 'multiVideo',
                  helperText: 'Optional related videos shown inside the article reader popup.',
                },
                { key: 'isSample', label: 'Mark as Sample Article', type: 'checkbox' },
                { key: 'published', label: 'Published (visible on public Articles page)', type: 'checkbox' },
              ]}
            />
          ) : null}

          {/* EVENTS */}
          {tab === 'events' ? (
            <AdminContentCrudTab
              title="Events Management"
              entitySingular="Event"
              collectionName="events"
              uploadFolder="images/events"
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
                imageUrl: '',
                images: [],
                videos: [],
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
                { key: 'imageUrl', label: 'Cover Image', type: 'image' },
                {
                  key: 'images',
                  label: 'Additional Event Images',
                  type: 'multiImage',
                  helperText: 'Drag and drop multiple event photos, reorder them, or add optional captions.',
                },
                {
                  key: 'videos',
                  label: 'Event Videos (Optional — Multiple URLs)',
                  type: 'multiVideo',
                  helperText: 'Optional event promos, recordings, or recap videos.',
                },
                { key: 'isSample', label: 'Mark as Sample Entry', type: 'checkbox' },
                { key: 'published', label: 'Published (visible publicly)', type: 'checkbox' },
              ]}
            />
          ) : null}

          {/* GALLERY ALBUMS (MULTI-IMAGE URLS) */}
          {tab === 'galleryAlbums' ? (
            <div className="space-y-4">
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setTab('gallery')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#FCF9F2] text-[#3D1425] border border-[#7B1E13]/30 hover:bg-[#F3EAD7] rounded-md cursor-pointer"
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                  Manage Legacy Single Photos ({gallery.length})
                </button>
              </div>
              <AdminGalleryAlbumsTab
                albums={galleryAlbums}
                onRefresh={refreshAdminData}
                onFeedback={showFeedback}
              />
            </div>
          ) : null}

          {/* LEGACY SINGLE GALLERY ITEMS */}
          {tab === 'gallery' ? (
            <AdminContentCrudTab
              title="Single Gallery Items (Legacy)"
              entitySingular="Gallery Item"
              collectionName="gallery"
              uploadFolder="images/gallery"
              items={gallery as unknown as ({ id: string } & Record<string, unknown>)[]}
              onRefresh={refreshAdminData}
              onFeedback={showFeedback}
              headerActions={
                <button
                  type="button"
                  onClick={() => setTab('galleryAlbums')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-[#F3EAD7] text-[#3D1425] border border-[#7B1E13]/30 hover:bg-[#E7D8BA] rounded-md cursor-pointer"
                >
                  <Images className="w-3.5 h-3.5" />
                  Switch to Photo Albums (Multi-Photo Upload)
                </button>
              }
              defaults={{
                titleEn: '',
                titleBn: '',
                category: 'Performances',
                mediaType: 'image',
                mediaUrl: '',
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
                { key: 'mediaUrl', label: 'Gallery Image', type: 'image', required: true },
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
              entitySingular="Notice"
              collectionName="notices"
              uploadFolder="images/notices"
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
                videos: [],
                pinned: false,
                isSample: false,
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
                {
                  key: 'attachmentUrl',
                  label: 'Notice Attachment (Image Upload or PDF Link, optional)',
                  type: 'file',
                  helperText: 'Drag and drop a notice image, or optionally link an external PDF document below.',
                },
                { key: 'attachmentLabel', label: 'Attachment Label (optional)', type: 'text', maxLength: 120 },
                {
                  key: 'videos',
                  label: 'Related Notice Videos (Optional — Multiple URLs)',
                  type: 'multiVideo',
                  helperText: 'Optional video announcements attached to this notice.',
                },
                { key: 'pinned', label: 'Pin notice to top', type: 'checkbox' },
                { key: 'isSample', label: 'Mark as Sample Notice', type: 'checkbox' },
                { key: 'published', label: 'Published', type: 'checkbox' },
              ]}
            />
          ) : null}

          {/* OFFICIAL THINGS */}
          {tab === 'officialThings' ? (
            <AdminContentCrudTab
              title="Official Things Management"
              entitySingular="Official Item"
              collectionName="officialThings"
              uploadFolder="images/official-things"
              items={officialThings as unknown as ({ id: string } & Record<string, unknown>)[]}
              onRefresh={refreshAdminData}
              onFeedback={showFeedback}
              defaults={{
                titleEn: '',
                titleBn: '',
                category: 'Official Song',
                dateLabel: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
                descriptionEn: '',
                descriptionBn: '',
                lyricsOrContentEn: '',
                lyricsOrContentBn: '',
                imageUrl: '',
                images: [],
                audioUrl: '',
                videoUrl: '',
                videos: [],
                orderIndex: officialThings.length + 1,
                featured: false,
                published: true,
              }}
              fields={[
                { key: 'titleEn', label: 'Title (English)', type: 'text', required: true, maxLength: 180 },
                { key: 'titleBn', label: 'Title (বাংলা)', type: 'text', required: true, maxLength: 200 },
                {
                  key: 'category',
                  label: 'Category',
                  type: 'select',
                  options: [
                    'Official Song',
                    'Song Lyrics',
                    'Music Release',
                    'Official Poem',
                    'Cultural Publication',
                    'Official Announcement',
                    'Creative Work',
                  ],
                },
                { key: 'dateLabel', label: 'Publication / Release Date', type: 'text', required: true, maxLength: 60 },
                { key: 'descriptionEn', label: 'Short Description (English)', type: 'textarea', rows: 3, required: true, maxLength: 1200 },
                { key: 'descriptionBn', label: 'Short Description (বাংলা)', type: 'textarea', rows: 3, required: true, maxLength: 1200 },
                { key: 'lyricsOrContentEn', label: 'Lyrics / Full Text (English, optional)', type: 'textarea', rows: 8, maxLength: 15000 },
                { key: 'lyricsOrContentBn', label: 'Lyrics / Full Text (বাংলা, ঐচ্ছিক)', type: 'textarea', rows: 8, maxLength: 15000 },
                { key: 'imageUrl', label: 'Cover Image (optional)', type: 'image' },
                {
                  key: 'images',
                  label: 'Additional Images (optional)',
                  type: 'multiImage',
                  helperText: 'Drag and drop optional artwork or publication page images.',
                },
                {
                  key: 'audioUrl',
                  label: 'Audio URL (optional — MP3/WAV/M4A, YouTube, or Google Drive link)',
                  type: 'text',
                  maxLength: 1000,
                  helperText: 'Direct audio files play inline. YouTube/Drive links embed cleanly.',
                },
                {
                  key: 'videoUrl',
                  label: 'Legacy Single Video URL (optional)',
                  type: 'text',
                  maxLength: 1000,
                },
                {
                  key: 'videos',
                  label: 'Videos (Optional — Multiple URLs)',
                  type: 'multiVideo',
                  helperText: 'Attach one or more official songs, performances, or related videos.',
                },
                { key: 'orderIndex', label: 'Display Order', type: 'number' },
                { key: 'featured', label: 'Feature on Homepage Official Things Preview', type: 'checkbox' },
                { key: 'published', label: 'Published (visible on public Official Things page)', type: 'checkbox' },
              ]}
            />
          ) : null}

          {/* VIDEOS (Separate from Hero Slideshow) */}
          {tab === 'videos' ? (
            <AdminContentCrudTab
              title="Videos Management"
              entitySingular="Video"
              collectionName="videos"
              uploadFolder="images/videos"
              items={videos as unknown as ({ id: string } & Record<string, unknown>)[]}
              onRefresh={refreshAdminData}
              onFeedback={showFeedback}
              defaults={{
                titleEn: '',
                titleBn: '',
                category: 'Official Videos',
                dateLabel: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
                descriptionEn: '',
                descriptionBn: '',
                videoUrl: '',
                thumbnailUrl: '',
                orderIndex: videos.length + 1,
                featured: false,
                published: true,
              }}
              fields={[
                { key: 'titleEn', label: 'Video Title (English)', type: 'text', required: true, maxLength: 180 },
                { key: 'titleBn', label: 'Video Title (বাংলা)', type: 'text', required: true, maxLength: 200 },
                {
                  key: 'category',
                  label: 'Category',
                  type: 'select',
                  options: [
                    'Official Videos',
                    'Performances',
                    'Event Recordings',
                    'Promotional',
                    'Rehearsals',
                    'Cultural Clips',
                  ],
                },
                { key: 'dateLabel', label: 'Date Label (optional)', type: 'text', maxLength: 60 },
                { key: 'descriptionEn', label: 'Short Description (English)', type: 'textarea', rows: 3, required: true, maxLength: 1200 },
                { key: 'descriptionBn', label: 'Short Description (বাংলা)', type: 'textarea', rows: 3, required: true, maxLength: 1200 },
                {
                  key: 'videoUrl',
                  label: 'Video URL (YouTube, Vimeo, Google Drive, or direct MP4)',
                  type: 'text',
                  required: true,
                  maxLength: 1000,
                  helperText: 'Videos play in a clean popup player on the dedicated Videos page (never autoplays with sound).',
                },
                {
                  key: 'thumbnailUrl',
                  label: 'Custom Thumbnail Image (optional for YouTube)',
                  type: 'image',
                  helperText: 'Leave blank for YouTube links to automatically use the video thumbnail.',
                },
                { key: 'orderIndex', label: 'Display Order', type: 'number' },
                { key: 'featured', label: 'Feature on Homepage Videos Preview', type: 'checkbox' },
                { key: 'published', label: 'Published (visible on public Videos page)', type: 'checkbox' },
              ]}
            />
          ) : null}

          {/* SIMULATOR SONGS */}
          {tab === 'simulatorSongs' ? (
            <AdminSimulatorSongsTab
              songs={simulatorSongs}
              onRefresh={refreshAdminData}
              onFeedback={showFeedback}
            />
          ) : null}

          {/* IMAGE HEALTH & RELIABILITY SCANNER */}
          {tab === 'imageHealth' ? (
            <AdminImageHealthTab
              uid={user.uid}
              siteContent={siteContent}
              departments={departments}
              articles={articles}
              events={events}
              galleryAlbums={galleryAlbums}
              gallery={gallery}
              officialThings={officialThings}
              videos={videos}
              team={team}
              achievements={achievements}
              onRefresh={refreshAdminData}
              onFeedback={showFeedback}
            />
          ) : null}

          {/* TEAM */}
          {tab === 'team' ? (
            <AdminContentCrudTab
              title="Team & Advisors Management"
              entitySingular="Team Member"
              collectionName="team"
              uploadFolder="images/team"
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
                images: [],
                videos: [],
                orderIndex: 10,
                featured: false,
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
                { key: 'photoUrl', label: 'Primary Profile Photo', type: 'image' },
                {
                  key: 'images',
                  label: 'Additional Photos (optional)',
                  type: 'multiImage',
                  helperText: 'Drag and drop optional extra photos or stage moments for this member profile.',
                },
                {
                  key: 'videos',
                  label: 'Member Videos (Optional — Multiple URLs)',
                  type: 'multiVideo',
                  helperText: 'Optional performance clips or feature videos shown in the member popup.',
                },
                { key: 'orderIndex', label: 'Display Order', type: 'number' },
                { key: 'featured', label: 'Feature on Homepage Team Preview', type: 'checkbox' },
                { key: 'isPlaceholder', label: 'Mark as Placeholder', type: 'checkbox' },
                { key: 'published', label: 'Published', type: 'checkbox' },
              ]}
            />
          ) : null}

          {/* ACHIEVEMENTS */}
          {tab === 'achievements' ? (
            <AdminContentCrudTab
              title="Achievements Management"
              entitySingular="Achievement"
              collectionName="achievements"
              uploadFolder="images/achievements"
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
                fullDetailsEn: '',
                fullDetailsBn: '',
                imageUrl: '',
                images: [],
                videos: [],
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
                { key: 'descriptionEn', label: 'Short Description (English)', type: 'textarea', required: true, maxLength: 1500 },
                { key: 'descriptionBn', label: 'Short Description (বাংলা)', type: 'textarea', required: true, maxLength: 1500 },
                { key: 'fullDetailsEn', label: 'Full Details (English, shown in popup)', type: 'textarea', rows: 5, maxLength: 6000 },
                { key: 'fullDetailsBn', label: 'Full Details (বাংলা, পপআপে দেখাবে)', type: 'textarea', rows: 5, maxLength: 6000 },
                { key: 'imageUrl', label: 'Primary Certificate / Photo', type: 'image' },
                {
                  key: 'images',
                  label: 'Additional Photos / Certificates',
                  type: 'multiImage',
                  helperText: 'Drag and drop extra award photos or certificates.',
                },
                {
                  key: 'videos',
                  label: 'Achievement Videos (Optional — Multiple URLs)',
                  type: 'multiVideo',
                  helperText: 'Optional award ceremony clips or winning performance videos.',
                },
                { key: 'isSample', label: 'Mark as Sample', type: 'checkbox' },
                { key: 'published', label: 'Published', type: 'checkbox' },
              ]}
            />
          ) : null}

          {/* DEMO CONTENT MANAGEMENT */}
          {tab === 'demoContent' ? (
            <AdminDemoContentTab
              departments={departments}
              articles={articles}
              events={events}
              galleryAlbums={galleryAlbums}
              gallery={gallery}
              notices={notices}
              team={team}
              achievements={achievements}
              onRefresh={refreshAdminData}
              onFeedback={showFeedback}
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
