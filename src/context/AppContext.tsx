import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithEmailAndPassword, signOut, type User } from 'firebase/auth';
import { auth, PRIMARY_ADMIN_AUTH_EMAIL, PRIMARY_ADMIN_ID, testConnection } from '../lib/firebase';
import { authEmailToAdminId, normalizeAdminIdToEmail } from '../utils/validation';
import {
  fetchAdminRecord,
  fetchPublishedAchievements,
  fetchPublishedArticles,
  fetchPublishedDepartments,
  fetchPublishedEvents,
  fetchPublishedGallery,
  fetchPublishedGalleryAlbums,
  fetchPublishedNotices,
  fetchPublishedTeam,
  fetchSiteContentWithStatus,
} from '../lib/firestoreService';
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
  ArticleItem,
  CulturalEvent,
  Department,
  GalleryAlbum,
  GalleryItem,
  Language,
  NoticeItem,
  PageRoute,
  SiteContent,
  TeamProfile,
} from '../types';

const VALID_ROUTES = new Set<string>([
  '/',
  '/about',
  '/activities',
  '/departments',
  '/events',
  '/articles',
  '/gallery',
  '/team',
  '/achievements',
  '/notices',
  '/rulebook',
  '/join',
  '/contact',
  '/admin',
]);

function normalizePath(rawPath: string): PageRoute | '404' {
  const cleaned = rawPath === '/' ? '/' : rawPath.replace(/\/+$/, '');
  if (VALID_ROUTES.has(cleaned)) return cleaned as PageRoute;
  return '404';
}

interface AppContextValue {
  lang: Language;
  setLang: (lang: Language) => void;
  toggleLang: () => void;
  route: PageRoute | '404';
  navigate: (to: PageRoute, opts?: { department?: string }) => void;
  selectedDepartmentId: string | null;
  setSelectedDepartmentId: (id: string | null) => void;
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
  siteContent: SiteContent;
  departments: Department[];
  events: CulturalEvent[];
  articles: ArticleItem[];
  gallery: GalleryItem[];
  galleryAlbums: GalleryAlbum[];
  notices: NoticeItem[];
  team: TeamProfile[];
  achievements: AchievementItem[];
  dataLoading: boolean;
  refreshPublicData: () => Promise<void>;
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  adminRole: 'owner' | 'admin' | null;
  adminDisplayId: string | null;
  signInWithAdminId: (adminId: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Language>(() => {
    try {
      const saved = window.localStorage.getItem('avilash_lang');
      return saved === 'bn' ? 'bn' : 'en';
    } catch {
      return 'en';
    }
  });

  const [route, setRoute] = useState<PageRoute | '404'>(() =>
    normalizePath(window.location.pathname)
  );
  const [selectedDepartmentId, setSelectedDepartmentId] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);

  const [siteContent, setSiteContent] = useState<SiteContent>(DEFAULT_SITE_CONTENT);
  const [departments, setDepartments] = useState<Department[]>(DEPARTMENTS);
  const [events, setEvents] = useState<CulturalEvent[]>(() =>
    INITIAL_SAMPLE_EVENTS.map((e, i) => ({ ...e, id: `sample-event-${i + 1}` }))
  );
  const [articles, setArticles] = useState<ArticleItem[]>(() =>
    INITIAL_SAMPLE_ARTICLES.map((a, i) => ({ ...a, id: `sample-article-${i + 1}` }))
  );
  const [gallery, setGallery] = useState<GalleryItem[]>(() =>
    INITIAL_SAMPLE_GALLERY.map((g, i) => ({ ...g, id: `sample-gallery-${i + 1}` }))
  );
  const [galleryAlbums, setGalleryAlbums] = useState<GalleryAlbum[]>(() =>
    INITIAL_SAMPLE_GALLERY_ALBUMS.map((alb, i) => ({ ...alb, id: `sample-album-${i + 1}` }))
  );
  const [notices, setNotices] = useState<NoticeItem[]>(() =>
    INITIAL_SAMPLE_NOTICES.map((n, i) => ({ ...n, id: `sample-notice-${i + 1}` }))
  );
  const [team, setTeam] = useState<TeamProfile[]>(() =>
    INITIAL_TEAM_PLACEHOLDERS.map((t, i) => ({ ...t, id: `placeholder-team-${i + 1}` }))
  );
  const [achievements, setAchievements] = useState<AchievementItem[]>(() =>
    INITIAL_SAMPLE_ACHIEVEMENTS.map((a, i) => ({ ...a, id: `sample-achievement-${i + 1}` }))
  );
  const [dataLoading, setDataLoading] = useState(false);

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminRole, setAdminRole] = useState<'owner' | 'admin' | null>(null);
  const [adminDisplayId, setAdminDisplayId] = useState<string | null>(null);

  const setLang = useCallback((next: Language) => {
    setLangState(next);
    try {
      window.localStorage.setItem('avilash_lang', next);
    } catch {
      // ignore storage errors
    }
    document.documentElement.lang = next === 'bn' ? 'bn' : 'en';
  }, []);

  const toggleLang = useCallback(() => {
    setLang(lang === 'en' ? 'bn' : 'en');
  }, [lang, setLang]);

  const navigate = useCallback((to: PageRoute, opts?: { department?: string }) => {
    if (opts?.department) {
      setSelectedDepartmentId(opts.department);
    }
    if (window.location.pathname !== to) {
      window.history.pushState({}, '', to);
    }
    setRoute(to);
    setSearchOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onPop = () => {
      setRoute(normalizePath(window.location.pathname));
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const refreshPublicData = useCallback(async () => {
    setDataLoading(true);
    try {
      const [{ content, exists }, depts, evs, arts, gal, albums, nots, tm, ach] = await Promise.all([
        fetchSiteContentWithStatus(),
        fetchPublishedDepartments(),
        fetchPublishedEvents(),
        fetchPublishedArticles(),
        fetchPublishedGallery(),
        fetchPublishedGalleryAlbums(),
        fetchPublishedNotices(),
        fetchPublishedTeam(),
        fetchPublishedAchievements(),
      ]);
      setSiteContent(content);
      // Keep default 6 departments until at least one Firestore department is published/seeded
      // so existing deployments never show an empty Departments page before seeding.
      if (depts.length > 0) setDepartments(depts);
      if (exists || evs.length > 0) setEvents(evs);
      if (exists || arts.length > 0) setArticles(arts);
      if (exists || gal.length > 0) setGallery(gal);
      if (albums.length > 0) setGalleryAlbums(albums);
      else if (exists && gal.length === 0) setGalleryAlbums([]);
      if (exists || nots.length > 0) setNotices(nots);
      if (exists || tm.length > 0) setTeam(tm);
      if (exists || ach.length > 0) setAchievements(ach);
    } finally {
      setDataLoading(false);
    }
  }, []);

  useEffect(() => {
    document.title = 'Avilash';
    testConnection().then(() => {
      refreshPublicData();
    });
  }, [refreshPublicData]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (!currentUser) {
        setIsAdmin(false);
        setAdminRole(null);
        setAdminDisplayId(null);
        setAuthReady(true);
        return;
      }

      const emailLower = (currentUser.email || '').toLowerCase();
      const isPrimary = emailLower === PRIMARY_ADMIN_AUTH_EMAIL.toLowerCase();

      if (isPrimary) {
        setIsAdmin(true);
        setAdminRole('owner');
        setAdminDisplayId(PRIMARY_ADMIN_ID);
        setAuthReady(true);
        return;
      }

      const rec = await fetchAdminRecord(currentUser.uid);
      if (rec) {
        setIsAdmin(true);
        setAdminRole(rec.role);
        setAdminDisplayId(rec.displayName || authEmailToAdminId(rec.email));
      } else {
        setIsAdmin(false);
        setAdminRole(null);
        setAdminDisplayId(null);
      }
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const signInWithAdminId = useCallback(async (adminId: string, password: string) => {
    const authEmail = normalizeAdminIdToEmail(adminId);
    if (!authEmail) {
      throw new Error('auth/invalid-email');
    }
    if (!password) {
      throw new Error('auth/invalid-credential');
    }
    await signInWithEmailAndPassword(auth, authEmail, password);
  }, []);

  const logout = useCallback(async () => {
    await signOut(auth);
  }, []);

  return (
    <AppContext.Provider
      value={{
        lang,
        setLang,
        toggleLang,
        route,
        navigate,
        selectedDepartmentId,
        setSelectedDepartmentId,
        searchOpen,
        setSearchOpen,
        siteContent,
        departments,
        events,
        articles,
        gallery,
        galleryAlbums,
        notices,
        team,
        achievements,
        dataLoading,
        refreshPublicData,
        user,
        authReady,
        isAdmin,
        adminRole,
        adminDisplayId,
        signInWithAdminId,
        logout,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
