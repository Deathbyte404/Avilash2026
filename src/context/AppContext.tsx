import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithEmailAndPassword, signOut, type User } from 'firebase/auth';
import { auth, PRIMARY_ADMIN_AUTH_EMAIL, PRIMARY_ADMIN_ID } from '../lib/firebase';
import { authEmailToAdminId, normalizeAdminIdToEmail } from '../utils/validation';
import {
  fetchAdminRecord,
  fetchMemberRegistry,
  fetchPublishedAchievements,
  fetchPublishedArticles,
  fetchPublishedDepartments,
  fetchPublishedEvents,
  fetchPublishedGallery,
  fetchPublishedGalleryAlbums,
  fetchPublishedNotices,
  fetchPublishedOfficialThings,
  fetchPublishedSimulatorSongs,
  fetchPublishedTeam,
  fetchPublishedVideos,
  fetchSiteContentWithStatus,
} from '../lib/firestoreService';
import {
  readStoredMemberKey,
  writeStoredMemberKey,
  type MemberRegistryRecord,
} from '../utils/membership';
import { buildHeroSlides, clearHeroCache, syncHeroPreloadLink } from '../utils/media';
import {
  DEFAULT_SITE_CONTENT,
  DEPARTMENTS,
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
  OfficialThingItem,
  PageRoute,
  SimulatorSong,
  SiteContent,
  TeamProfile,
  VideoItem,
} from '../types';

const VALID_ROUTES = new Set<string>([
  '/',
  '/about',
  '/activities',
  '/departments',
  '/simulator',
  '/events',
  '/articles',
  '/gallery',
  '/official-things',
  '/videos',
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
  officialThings: OfficialThingItem[];
  videos: VideoItem[];
  simulatorSongs: SimulatorSong[];
  heroReady: boolean;
  siteContentLoaded: boolean;
  dataLoading: boolean;
  refreshPublicData: () => Promise<void>;
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  adminRole: 'owner' | 'admin' | null;
  adminDisplayId: string | null;
  signInWithAdminId: (adminId: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  memberSession: MemberRegistryRecord | null;
  memberSessionLoading: boolean;
  refreshMemberSession: (overrideKey?: string | null) => Promise<MemberRegistryRecord | null>;
  bindMemberSession: (studentKey: string) => Promise<MemberRegistryRecord | null>;
  clearMemberSession: () => void;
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
  // Departments metadata is preserved as starter entries with empty imageUrl so no AI images flash.
  const [departments, setDepartments] = useState<Department[]>(DEPARTMENTS);
  const [events, setEvents] = useState<CulturalEvent[]>([]);
  const [articles, setArticles] = useState<ArticleItem[]>([]);
  const [gallery, setGallery] = useState<GalleryItem[]>([]);
  const [galleryAlbums, setGalleryAlbums] = useState<GalleryAlbum[]>([]);
  const [notices, setNotices] = useState<NoticeItem[]>([]);
  const [team, setTeam] = useState<TeamProfile[]>([]);
  const [achievements, setAchievements] = useState<AchievementItem[]>([]);
  const [officialThings, setOfficialThings] = useState<OfficialThingItem[]>([]);
  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [simulatorSongs, setSimulatorSongs] = useState<SimulatorSong[]>([]);
  const [heroReady, setHeroReady] = useState<boolean>(false);
  const [siteContentLoaded, setSiteContentLoaded] = useState<boolean>(false);
  const [dataLoading, setDataLoading] = useState(true);

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminRole, setAdminRole] = useState<'owner' | 'admin' | null>(null);
  const [adminDisplayId, setAdminDisplayId] = useState<string | null>(null);

  const [memberSession, setMemberSession] = useState<MemberRegistryRecord | null>(null);
  const [memberSessionLoading, setMemberSessionLoading] = useState(false);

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
    // Stream each Firestore query independently so critical images (hero, about, departments)
    // render the instant their own query resolves instead of waiting on the slowest collection.
    const sitePromise = fetchSiteContentWithStatus().then(({ content }) => {
      setSiteContent(content);
      clearHeroCache();
      setHeroReady(true);
      setSiteContentLoaded(true);
    });

    const deptPromise = fetchPublishedDepartments().then((depts) => {
      if (depts.length > 0) setDepartments(depts);
    });

    const evPromise = fetchPublishedEvents().then((evs) => setEvents(evs));
    const artPromise = fetchPublishedArticles().then((arts) => setArticles(arts));
    const galPromise = fetchPublishedGallery().then((gal) => setGallery(gal));
    const albumPromise = fetchPublishedGalleryAlbums().then((albums) => setGalleryAlbums(albums));
    const noticePromise = fetchPublishedNotices().then((nots) => setNotices(nots));
    const teamPromise = fetchPublishedTeam().then((tm) => setTeam(tm));
    const achPromise = fetchPublishedAchievements().then((ach) => setAchievements(ach));
    const offPromise = fetchPublishedOfficialThings().then((offItems) => setOfficialThings(offItems));
    const vidPromise = fetchPublishedVideos().then((vids) => setVideos(vids));
    const simSongsPromise = fetchPublishedSimulatorSongs().then((songs) => setSimulatorSongs(songs));

    try {
      await Promise.allSettled([
        sitePromise,
        deptPromise,
        evPromise,
        artPromise,
        galPromise,
        albumPromise,
        noticePromise,
        teamPromise,
        achPromise,
        offPromise,
        vidPromise,
        simSongsPromise,
      ]);
    } finally {
      setHeroReady(true);
      setSiteContentLoaded(true);
      setDataLoading(false);
    }
  }, []);

  const refreshMemberSession = useCallback(async (overrideKey?: string | null) => {
    const key = overrideKey !== undefined ? overrideKey : readStoredMemberKey();
    if (!key) {
      setMemberSession(null);
      return null;
    }
    setMemberSessionLoading(true);
    try {
      const rec = await fetchMemberRegistry(key);
      if (!rec) {
        writeStoredMemberKey(null);
        setMemberSession(null);
        return null;
      }
      setMemberSession(rec);
      return rec;
    } finally {
      setMemberSessionLoading(false);
    }
  }, []);

  const bindMemberSession = useCallback(
    async (studentKey: string) => {
      writeStoredMemberKey(studentKey);
      return refreshMemberSession(studentKey);
    },
    [refreshMemberSession]
  );

  const clearMemberSession = useCallback(() => {
    writeStoredMemberKey(null);
    setMemberSession(null);
  }, []);

  useEffect(() => {
    document.title = 'Avilash';
    clearHeroCache();
    refreshPublicData();
    refreshMemberSession();
  }, [refreshPublicData, refreshMemberSession]);

  useEffect(() => {
    if (route === '/') {
      const slides = buildHeroSlides(siteContent.heroImageUrl, siteContent.heroImages);
      syncHeroPreloadLink(slides[0]?.url || '');
    } else {
      syncHeroPreloadLink('');
    }
  }, [route, siteContent.heroImageUrl, siteContent.heroImages]);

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
        officialThings,
        videos,
        simulatorSongs,
        heroReady,
        siteContentLoaded,
        dataLoading,
        refreshPublicData,
        user,
        authReady,
        isAdmin,
        adminRole,
        adminDisplayId,
        signInWithAdminId,
        logout,
        memberSession,
        memberSessionLoading,
        refreshMemberSession,
        bindMemberSession,
        clearMemberSession,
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
