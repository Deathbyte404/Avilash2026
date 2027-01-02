import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Drama,
  Film,
  Headphones,
  Music,
  Mic2,
  Palette,
  Play,
  Presentation,
  Sparkles,
  Calendar,
  Bell,
  User,
  UserCheck,
  UserCircle2,
  Users,
  Images,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { sanitizeInternalRoute } from '../utils/validation';
import { mergeDisplayImages } from '../utils/imageUrls';
import {
  buildHeroSlides,
  clampHeroSlideDuration,
  filterPublishedVideos,
  getYouTubeThumbnailUrl,
} from '../utils/media';
import { RulebookDivider, SafeImage } from '../components/HeritageOrnament';
import { MediaVideoSection } from '../components/MediaVideoSection';
import {
  CulturalEdgeCurve,
  ParchmentTopCorners,
  SectionCornerDecor,
} from '../components/CulturalAtmosphere';
import type { PageRoute } from '../types';

const ACTIVITY_ITEMS = [
  {
    key: 'acting',
    en: 'Acting & Theatre',
    bn: 'অভিনয় ও নাটক',
    descEn: 'Stage drama, dialogue craft, and expressive characterization.',
    descBn: 'মঞ্চনাটক, সংলাপ ও চরিত্রায়নের সৃজনশীল চর্চা।',
    Icon: Drama,
    deptId: 'acting-theatre',
  },
  {
    key: 'dance',
    en: 'Dance',
    bn: 'নৃত্যকলা',
    descEn: 'Classical, folk, Rabindra-Nazrul, and group choreography.',
    descBn: 'শাস্ত্রীয়, লোকনৃত্য ও সমবেত নৃত্য পরিবেশনা।',
    Icon: Sparkles,
    deptId: 'dance',
  },
  {
    key: 'music',
    en: 'Music & Singing',
    bn: 'সংগীত ও গান',
    descEn: 'Vocal harmonies, traditional songs, and classical instruments.',
    descBn: 'কণ্ঠসংগীত, লোকগীতি ও বাদ্যযন্ত্র অনুশীলন।',
    Icon: Music,
    deptId: 'music',
  },
  {
    key: 'recitation',
    en: 'Recitation',
    bn: 'আবৃত্তি',
    descEn: 'Poetry recitation, pronunciation precision, and voice modulation.',
    descBn: 'কবিতা আবৃত্তি, প্রমিত উচ্চারণ ও কণ্ঠশিল্প।',
    Icon: Mic2,
    deptId: 'recitation',
  },
  {
    key: 'anchoring',
    en: 'Anchoring & Presentation',
    bn: 'উপস্থাপনা ও সঞ্চালনা',
    descEn: 'Articulate stage hosting, scripting, and ceremony composure.',
    descBn: 'মঞ্চ সঞ্চালনা, স্ক্রিপ্ট রচনা ও বাগ্মিতা।',
    Icon: Presentation,
    deptId: 'presentation-anchoring',
  },
  {
    key: 'arts',
    en: 'Creative Arts',
    bn: 'চারুকলা ও সৃজনশীল শিল্প',
    descEn: 'Alpona, stage backdrops, posters, and handcrafted props.',
    descBn: 'আলপনা, মঞ্চসজ্জা, পোস্টার ও চিত্রকলা।',
    Icon: Palette,
    deptId: 'creative-arts',
  },
  {
    key: 'cultural',
    en: 'Cultural Performances',
    bn: 'সাংস্কৃতিক পরিবেশনা',
    descEn: 'Collaborative festivals honoring heritage and school traditions.',
    descBn: 'বিদ্যালয়ের সকল জাতীয় ও সাংস্কৃতিক অনুষ্ঠান।',
    Icon: BookOpen,
    deptId: 'acting-theatre',
  },
];

export function HomePage() {
  const {
    lang,
    navigate,
    siteContent,
    departments,
    events,
    articles,
    notices,
    team,
    officialThings,
    videos,
    siteContentLoaded,
    dataLoading,
    memberSession,
  } = useApp();
  const isApprovedMember = memberSession?.status === 'approved' && Boolean(memberSession.displayName);

  const featuredEvents = events.slice(0, 3);
  const featuredArticles = articles.slice(0, 3);
  const latestNotice = notices[0];

  // Compact homepage previews using real Firestore records only
  const previewTeam = useMemo(() => {
    const flagged = team.filter((m) => m.featured);
    const list = flagged.length > 0 ? flagged : team;
    return list.slice(0, 4);
  }, [team]);

  const previewOfficialThings = useMemo(() => {
    const flagged = officialThings.filter((item) => item.featured);
    const list = flagged.length > 0 ? flagged : officialThings;
    return list.slice(0, 3);
  }, [officialThings]);

  const previewVideos = useMemo(() => {
    const flagged = videos.filter((vid) => vid.featured);
    const list = flagged.length > 0 ? flagged : videos;
    return list.slice(0, 3);
  }, [videos]);

  const primaryRoute = sanitizeInternalRoute(siteContent.heroPrimaryBtnRoute, '/join') as PageRoute;
  const secondaryRoute = sanitizeInternalRoute(siteContent.heroSecondaryBtnRoute, '/about') as PageRoute;
  const ctaRoute = sanitizeInternalRoute(siteContent.ctaBtnRoute, '/join') as PageRoute;

  const promoText = lang === 'bn' ? siteContent.promoTextBn : siteContent.promoTextEn;

  // Image-only hero slides (no AI default image flash)
  const heroSlides = useMemo(
    () => buildHeroSlides(siteContent.heroImageUrl, siteContent.heroImages),
    [siteContent.heroImageUrl, siteContent.heroImages]
  );
  const slideshowEnabled = siteContent.heroSlideshowEnabled !== false;
  const slideDurationMs = clampHeroSlideDuration(siteContent.heroSlideDurationSec) * 1000;

  const [heroSlideIdx, setHeroSlideIdx] = useState(0);
  const [loadedHeroUrls, setLoadedHeroUrls] = useState<Record<string, boolean>>({});
  const safeHeroIdx = heroSlides.length > 0 ? heroSlideIdx % heroSlides.length : 0;

  // Preload configured hero images so crossfades are smooth and flicker-free
  useEffect(() => {
    if (heroSlides.length === 0) return;
    let active = true;
    heroSlides.forEach((slide) => {
      if (!slide.url) return;
      const img = new Image();
      img.onload = () => {
        if (!active) return;
        setLoadedHeroUrls((prev) => (prev[slide.url] ? prev : { ...prev, [slide.url]: true }));
      };
      img.src = slide.url;
    });
    return () => {
      active = false;
    };
  }, [heroSlides]);

  // Automatic continuous slideshow when enabled and multiple images exist
  useEffect(() => {
    if (!slideshowEnabled || heroSlides.length <= 1) return;
    const timer = window.setInterval(() => {
      setHeroSlideIdx((prev) => (prev + 1) % heroSlides.length);
    }, slideDurationMs);
    return () => window.clearInterval(timer);
  }, [slideshowEnabled, heroSlides.length, slideDurationMs]);

  const aboutPreviewExtras = useMemo(
    () =>
      mergeDisplayImages(
        siteContent.aboutPreviewImageUrl || '',
        siteContent.aboutPreviewImages
      ).slice(1),
    [siteContent.aboutPreviewImageUrl, siteContent.aboutPreviewImages]
  );

  const publishedHomeVideos = useMemo(
    () => filterPublishedVideos(siteContent.homeVideos),
    [siteContent.homeVideos]
  );

  return (
    <div className="relative z-10">
      {/* 1. Cinematic Hero Section (Automatic Image Slideshow Only) */}
      <section className="relative min-h-[76vh] sm:min-h-[82vh] flex items-center bg-[#2A0E19] text-[#F8F3E9] overflow-hidden border-b-2 border-[#C6A15B]/70">
        {heroSlides.length > 0 ? (
          <div className="absolute inset-0" aria-hidden="true">
            {heroSlides.map((slide, idx) => {
              const isActive = idx === safeHeroIdx;
              const isLoaded = Boolean(loadedHeroUrls[slide.url]);
              return (
                <img
                  key={`${slide.url}-${idx}`}
                  src={slide.url}
                  alt={slide.caption || 'Avilash Cultural Club stage'}
                  loading={idx === 0 ? 'eager' : 'lazy'}
                  fetchPriority={idx === 0 ? 'high' : 'auto'}
                  decoding="async"
                  onLoad={() =>
                    setLoadedHeroUrls((prev) =>
                      prev[slide.url] ? prev : { ...prev, [slide.url]: true }
                    )
                  }
                  className={`absolute inset-0 w-full h-full object-cover object-center transition-opacity duration-1000 ease-in-out ${
                    isActive && isLoaded ? 'opacity-55' : 'opacity-0'
                  }`}
                />
              );
            })}
          </div>
        ) : null}
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#260B15]/95 via-[#3D1425]/65 to-[#260B15]/50"
          aria-hidden="true"
        />
        {heroSlides.length > 1 ? (
          <>
            <button
              type="button"
              onClick={() =>
                setHeroSlideIdx((prev) => (prev - 1 + heroSlides.length) % heroSlides.length)
              }
              className="hidden sm:flex absolute left-4 top-1/2 -translate-y-1/2 z-20 p-2 rounded-full bg-[#260B15]/60 hover:bg-[#641E32] text-[#F8F3E9] border border-[#C6A15B]/45 cursor-pointer"
              aria-label="Previous hero image"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => setHeroSlideIdx((prev) => (prev + 1) % heroSlides.length)}
              className="hidden sm:flex absolute right-4 top-1/2 -translate-y-1/2 z-20 p-2 rounded-full bg-[#260B15]/60 hover:bg-[#641E32] text-[#F8F3E9] border border-[#C6A15B]/45 cursor-pointer"
              aria-label="Next hero image"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
            <div className="absolute bottom-5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2">
              {heroSlides.map((slide, idx) => (
                <button
                  key={`dot-${slide.url}-${idx}`}
                  type="button"
                  onClick={() => setHeroSlideIdx(idx)}
                  aria-label={`Show hero image ${idx + 1}`}
                  className={`h-2 rounded-full transition-all cursor-pointer ${
                    idx === safeHeroIdx ? 'w-6 bg-[#C6A15B]' : 'w-2 bg-[#F8F3E9]/50 hover:bg-[#F8F3E9]/80'
                  }`}
                />
              ))}
            </div>
          </>
        ) : null}

        <div className="relative max-w-6xl mx-auto px-5 sm:px-8 py-20 w-full text-center">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
          >
            <p className="text-[11px] sm:text-sm tracking-[0.1em] sm:tracking-[0.2em] text-[#C6A15B] font-medium mb-5">
              {lang === 'bn'
                ? siteContent.heroKickerBn || 'দিনাজপুর জিলা স্কুল · দিনাজপুর, বাংলাদেশ'
                : siteContent.heroKickerEn || 'Dinajpur Zilla School · Dinajpur, Bangladesh'}
            </p>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-serif-display font-semibold tracking-tight leading-[1.12] max-w-4xl mx-auto text-[#F8F3E9]">
              {lang === 'bn' ? siteContent.heroTitleBn : siteContent.heroTitleEn}
            </h1>

            <p className="mt-5 text-lg sm:text-2xl font-bengali-serif text-[#E7CD91] max-w-3xl mx-auto leading-relaxed">
              {lang === 'bn' ? siteContent.heroSubtitleBn : siteContent.heroSubtitleEn || siteContent.heroSubtitleBn}
            </p>

            <p className="mt-5 text-sm sm:text-base text-[#F3EAD7]/90 max-w-2xl mx-auto leading-relaxed">
              {lang === 'bn' ? siteContent.heroDescriptionBn : siteContent.heroDescriptionEn}
            </p>

            <div className="mt-9 flex flex-wrap items-center justify-center gap-3 sm:gap-4">
              <button
                type="button"
                onClick={() => navigate(primaryRoute)}
                title={isApprovedMember && primaryRoute === '/join' ? memberSession!.displayName : undefined}
                className="inline-flex items-center justify-center gap-2 px-6 sm:px-7 py-3.5 text-sm font-semibold bg-[#C6A15B] text-[#260B15] hover:bg-[#D8B673] rounded-md transition-colors cursor-pointer whitespace-nowrap"
              >
                {isApprovedMember && primaryRoute === '/join' ? (
                  <>
                    <UserCheck className="w-4 h-4 shrink-0" />
                    <span className="truncate max-w-[180px]">{memberSession!.displayName}</span>
                  </>
                ) : (
                  <>
                    {lang === 'bn'
                      ? siteContent.heroPrimaryBtnBn || 'সদস্য হোন'
                      : siteContent.heroPrimaryBtnEn || 'Become a Member'}
                    <ArrowRight className="w-4 h-4 shrink-0" />
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => navigate(secondaryRoute)}
                className="inline-flex items-center justify-center gap-2 px-6 sm:px-7 py-3.5 text-sm font-medium bg-[#3D1425]/70 text-[#F8F3E9] border border-[#C6A15B]/60 hover:bg-[#641E32] rounded-md transition-colors cursor-pointer whitespace-nowrap"
              >
                {lang === 'bn'
                  ? siteContent.heroSecondaryBtnBn || 'অভিলাষকে জানুন'
                  : siteContent.heroSecondaryBtnEn || 'Explore Avilash'}
              </button>
              <button
                type="button"
                onClick={() => navigate('/team')}
                className="inline-flex items-center justify-center gap-2 px-6 sm:px-7 py-3.5 text-sm font-medium bg-[#3D1425]/70 text-[#F8F3E9] border border-[#C6A15B]/60 hover:bg-[#641E32] rounded-md transition-colors cursor-pointer whitespace-nowrap"
              >
                <Users className="w-4 h-4 text-[#E7CD91] shrink-0" />
                {lang === 'bn' ? 'সদস্য ও দল' : 'Team Members'}
              </button>
              <button
                type="button"
                onClick={() => navigate('/gallery')}
                className="inline-flex items-center justify-center gap-2 px-6 sm:px-7 py-3.5 text-sm font-medium bg-[#3D1425]/70 text-[#F8F3E9] border border-[#C6A15B]/60 hover:bg-[#641E32] rounded-md transition-colors cursor-pointer whitespace-nowrap"
              >
                <Images className="w-4 h-4 text-[#E7CD91] shrink-0" />
                {lang === 'bn' ? 'গ্যালারি' : 'Gallery'}
              </button>
              <button
                type="button"
                onClick={() => navigate('/simulator')}
                className="inline-flex items-center justify-center gap-2 px-6 sm:px-7 py-3.5 text-sm font-medium bg-[#3D1425]/70 text-[#F8F3E9] border border-[#C6A15B]/60 hover:bg-[#641E32] rounded-md transition-colors cursor-pointer whitespace-nowrap"
              >
                <Music className="w-4 h-4 text-[#E7CD91] shrink-0" />
                {lang === 'bn' ? 'সিমুলেটর' : 'Simulator'}
              </button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Operational Notice Strip */}
      {latestNotice ? (
        <div className="bg-[#641E32] text-[#F8F3E9] border-b border-[#C6A15B]/40">
          <div className="max-w-7xl mx-auto px-5 sm:px-8 py-3 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs sm:text-sm">
            <div className="flex items-center gap-2.5 min-w-0">
              <Bell className="w-4 h-4 text-[#C6A15B] shrink-0" />
              <span className="truncate font-bengali-sans">
                {lang === 'bn' ? latestNotice.titleBn : latestNotice.titleEn}
              </span>
            </div>
            <button
              type="button"
              onClick={() => navigate('/notices')}
              className="text-[#E7CD91] hover:text-white underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {lang === 'bn' ? 'সকল নোটিশ দেখুন' : 'View Notice Board'}
            </button>
          </div>
        </div>
      ) : null}

      {/* Optional Editable Promotional Banner */}
      {promoText && promoText.trim() ? (
        <div className="bg-[#C6A15B]/20 border-b border-[#7B1E13]/20">
          <div className="max-w-5xl mx-auto px-5 sm:px-8 py-3 text-center text-xs sm:text-sm font-medium text-[#3D1425]">
            {promoText}
          </div>
        </div>
      ) : null}

      {/* Top parchment corner motifs framing the Welcome band below the hero */}
      <div className="relative">
        <ParchmentTopCorners subtle />
        {/* 2. Welcome Section (Rulebook-framed) */}
        <section className="relative z-10 max-w-5xl mx-auto px-5 sm:px-8 py-16 sm:py-20">
        <div className="relative overflow-hidden bg-[#FCF9F2]/94 rulebook-outer-frame p-8 sm:p-12 text-center rounded-sm">
          <SectionCornerDecor corner="floral-tr" className="hidden sm:block opacity-[0.22]" />
          <SectionCornerDecor corner="art-bl" className="hidden sm:block opacity-[0.16] w-[140px] lg:w-[190px]" />
          <div className="relative z-10">
            <p className="text-xs tracking-[0.18em] text-[#7B1E13] font-medium mb-2">
              {lang === 'bn'
                ? 'সংস্কৃতি · শৃঙ্খলা · সৌহার্দ্য · ন্যায়বিচার'
                : 'Culture · Discipline · Harmony · Justice'}
            </p>
            <h2 className="text-3xl sm:text-4xl font-bengali-serif font-semibold text-[#641E32]">
              {lang === 'bn' ? siteContent.welcomeHeadingBn : siteContent.welcomeHeadingEn}
            </h2>
            <RulebookDivider />
            <p className="text-base sm:text-lg text-[#2D2420] max-w-3xl mx-auto leading-[1.8] font-bengali-sans">
              {lang === 'bn' ? siteContent.welcomeBodyBn : siteContent.welcomeBodyEn}
            </p>
            <div className="mt-6 flex justify-center">
              <CulturalEdgeCurve className="max-w-[260px]" />
            </div>
          </div>
        </div>
        </section>
      </div>

      {/* 3. About Preview (Asymmetric Editorial Split) */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col gap-2.5">
            <div className="flex-1 overflow-hidden rounded-sm border border-[#7B1E13]/30 bg-[#3D1425]">
              <SafeImage
                src={siteContent.aboutPreviewImageUrl || ''}
                alt="Avilash cultural rehearsal"
                loading="eager"
                fetchPriority="high"
                pending={!siteContentLoaded}
                className="w-full h-full min-h-[300px] lg:min-h-[420px] object-cover"
                fallbackTitle="Avilash Story"
              />
            </div>
            {aboutPreviewExtras.length > 0 ? (
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                {aboutPreviewExtras.map((img, i) => (
                  <figure
                    key={`about-prev-${i}`}
                    className="aspect-[4/3] overflow-hidden rounded-sm border border-[#7B1E13]/25 bg-[#3D1425]"
                    title={img.caption || `Avilash preview photo ${i + 2}`}
                  >
                    <SafeImage
                      src={img.url}
                      alt={img.caption || `Avilash preview photo ${i + 2}`}
                      className="w-full h-full object-cover"
                      fallbackTitle=""
                    />
                  </figure>
                ))}
              </div>
            ) : null}
          </div>
          <div className="lg:col-span-6 flex flex-col justify-center bg-[#FCF9F2]/92 border border-[#7B1E13]/20 p-8 sm:p-10 rounded-sm">
            <p className="text-xs tracking-[0.18em] text-[#7B1E13] font-medium mb-3">
              {lang === 'bn'
                ? siteContent.aboutPreviewKickerBn || 'আমাদের পরিচয়'
                : siteContent.aboutPreviewKickerEn || 'About Avilash'}
            </p>
            <h2 className="text-2xl sm:text-3xl font-serif-display font-semibold text-[#3D1425] leading-snug">
              {lang === 'bn'
                ? siteContent.aboutPreviewHeadingBn || '“অভিলাষ” — যেখানে স্বপ্ন, শৃঙ্খলা ও সৃজনশীলতা একসাথে পথ চলে'
                : siteContent.aboutPreviewHeadingEn || 'A Cultural Institution Grounded in Heritage & Fairness'}
            </h2>
            <p className="mt-4 text-sm sm:text-base text-[#4A3B35] leading-relaxed">
              {lang === 'bn' ? siteContent.storyBodyBn : siteContent.storyBodyEn}
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => navigate('/about')}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold bg-[#641E32] text-[#F8F3E9] hover:bg-[#3D1425] rounded-md transition-colors cursor-pointer"
              >
                {lang === 'bn' ? 'আমাদের গল্প জানুন' : 'Discover Our Story'}
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => navigate('/rulebook')}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-[#641E32] border border-[#7B1E13]/35 hover:bg-[#F3EAD7] rounded-md transition-colors cursor-pointer"
              >
                <BookOpen className="w-4 h-4" />
                {lang === 'bn' ? 'অফিসিয়াল রুলবুক' : 'Read Rulebook'}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 3a. Optional Homepage Section Videos (separate from Hero image slideshow) */}
      {publishedHomeVideos.length > 0 ? (
        <section className="max-w-7xl mx-auto px-5 sm:px-8 pb-20">
          <div className="mb-8">
            <p className="text-xs tracking-[0.18em] text-[#7B1E13] font-medium mb-2">
              {lang === 'bn' ? 'ভিডিও ঝলক' : 'Featured Clips'}
            </p>
            <h2 className="text-3xl sm:text-4xl font-serif-display font-semibold text-[#3D1425]">
              {lang === 'bn' ? 'অভিলাষের ভিডিও' : 'Watch Avilash'}
            </h2>
          </div>
          <MediaVideoSection videos={publishedHomeVideos} lang={lang} />
        </section>
      ) : null}

      {/* 3b. Compact Team Preview (real Firestore records only: photo, name, position) */}
      {siteContent.showTeamPreview !== false && previewTeam.length > 0 ? (
        <section className="max-w-7xl mx-auto px-5 sm:px-8 pb-20">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs tracking-[0.18em] text-[#7B1E13] font-medium mb-2">
                {lang === 'bn' ? 'নেতৃত্ব ও সদস্য' : 'People Behind Avilash'}
              </p>
              <h2 className="text-3xl sm:text-4xl font-serif-display font-semibold text-[#3D1425]">
                {lang === 'bn'
                  ? siteContent.teamPreviewHeadingBn || 'আমাদের দল'
                  : siteContent.teamPreviewHeadingEn || 'Meet Our Team'}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('/team')}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold bg-[#641E32] text-[#F8F3E9] hover:bg-[#3D1425] rounded-md transition-colors cursor-pointer self-start sm:self-auto"
            >
              {lang === 'bn' ? 'আমাদের দল দেখুন' : 'Meet Our Team'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
            {previewTeam.map((member) => (
              <button
                key={member.id}
                type="button"
                onClick={() => navigate('/team')}
                className="text-center bg-[#FCF9F2]/95 border border-[#7B1E13]/20 hover:border-[#641E32] rounded-sm overflow-hidden transition-colors cursor-pointer group flex flex-col"
              >
                <div className="aspect-[4/4] w-full bg-[#3D1425] overflow-hidden flex items-center justify-center">
                  {member.photoUrl ? (
                    <SafeImage
                      src={member.photoUrl}
                      alt={member.nameEn}
                      className="w-full h-full object-cover object-top group-hover:scale-[1.03] transition-transform duration-300"
                      fallbackTitle={member.nameEn}
                    />
                  ) : (
                    <UserCircle2 className="w-16 h-16 text-[#E7CD91]/60" />
                  )}
                </div>
                <div className="p-4 flex-1 flex flex-col justify-center">
                  <h3 className="text-base font-serif-display font-semibold text-[#202020] leading-snug">
                    {lang === 'bn' ? member.nameBn : member.nameEn}
                  </h3>
                  <p className="mt-1 text-xs font-medium text-[#7B1E13]">
                    {lang === 'bn' ? member.roleBn : member.roleEn}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </section>
      ) : null}

      {/* 4. Activities Preview */}
      <section className="relative overflow-hidden watercolor-band border-y border-[#7B1E13]/20 py-16 sm:py-20">
        <SectionCornerDecor corner="music-tl" className="hidden lg:block opacity-[0.18] w-[280px]" />
        <SectionCornerDecor corner="floral-tr" className="hidden lg:block opacity-[0.26] w-[220px]" />
        <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <p className="text-xs tracking-[0.18em] text-[#7B1E13] font-medium mb-2">
              {lang === 'bn'
                ? siteContent.activitiesKickerBn || 'শিল্পচর্চার ক্ষেত্র'
                : siteContent.activitiesKickerEn || 'Cultural Disciplines'}
            </p>
            <h2 className="text-3xl sm:text-4xl font-serif-display font-semibold text-[#3D1425]">
              {lang === 'bn'
                ? siteContent.activitiesHeadingBn || 'আমাদের কার্যক্রম ও বিভাগ'
                : siteContent.activitiesHeadingEn || 'Explore Our Activities'}
            </h2>
            <RulebookDivider className="my-4" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {ACTIVITY_ITEMS.map(({ key, en, bn, descEn, descBn, Icon, deptId }) => (
              <button
                key={key}
                type="button"
                onClick={() => navigate('/departments', { department: deptId })}
                className="text-left bg-[#FCF9F2] border border-[#7B1E13]/20 hover:border-[#641E32] p-6 rounded-sm transition-colors group cursor-pointer flex flex-col justify-between"
              >
                <div>
                  <Icon className="w-6 h-6 text-[#641E32] mb-4 group-hover:text-[#7B1E13] transition-colors" />
                  <h3 className="text-lg font-serif-display font-semibold text-[#202020] mb-2">
                    {lang === 'bn' ? bn : en}
                  </h3>
                  <p className="text-sm text-[#5A4A42] leading-relaxed">
                    {lang === 'bn' ? descBn : descEn}
                  </p>
                </div>
                <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#641E32]">
                  {lang === 'bn' ? 'বিস্তারিত দেখুন' : 'Learn more'}
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 4b. Compact Official Things Preview */}
      {siteContent.showOfficialThingsPreview !== false && previewOfficialThings.length > 0 ? (
        <section className="max-w-7xl mx-auto px-5 sm:px-8 pt-16 sm:pt-20">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs tracking-[0.18em] text-[#7B1E13] font-medium mb-2">
                {lang === 'bn' ? 'দাপ্তরিক প্রকাশনা ও সংগীত' : 'Official Archive'}
              </p>
              <h2 className="text-3xl sm:text-4xl font-serif-display font-semibold text-[#3D1425]">
                {lang === 'bn'
                  ? siteContent.officialThingsPreviewHeadingBn || 'অফিশিয়াল বিষয়সমূহ'
                  : siteContent.officialThingsPreviewHeadingEn || 'Official Things'}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('/official-things')}
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#641E32] hover:text-[#3D1425] cursor-pointer"
            >
              {lang === 'bn' ? 'সবগুলো দেখুন' : 'View All Official Things'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {previewOfficialThings.map((item) => (
              <article
                key={item.id}
                className="bg-[#FCF9F2]/95 border border-[#7B1E13]/20 rounded-sm overflow-hidden flex flex-col"
              >
                <div className="aspect-[16/10] bg-[#3D1425] overflow-hidden flex items-center justify-center">
                  {item.imageUrl ? (
                    <SafeImage
                      src={item.imageUrl}
                      alt={item.titleEn}
                      className="w-full h-full object-cover"
                      fallbackTitle={item.titleEn}
                    />
                  ) : (
                    <Music className="w-12 h-12 text-[#E7CD91]/65" />
                  )}
                </div>
                <div className="p-5 flex-1 flex flex-col">
                  <p className="text-xs text-[#7B1E13] font-medium mb-1.5">{item.category}</p>
                  <h3 className="text-lg font-serif-display font-semibold text-[#202020] mb-2 leading-snug">
                    {lang === 'bn' ? item.titleBn : item.titleEn}
                  </h3>
                  <p className="text-sm text-[#4A3B35] leading-relaxed line-clamp-2 flex-1">
                    {lang === 'bn' ? item.descriptionBn : item.descriptionEn}
                  </p>
                  <div className="mt-4 pt-3 border-t border-[#7B1E13]/15">
                    <button
                      type="button"
                      onClick={() => navigate('/official-things')}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#641E32] hover:text-[#3D1425] cursor-pointer"
                    >
                      {item.audioUrl ? (
                        <Headphones className="w-3.5 h-3.5" />
                      ) : (
                        <BookOpen className="w-3.5 h-3.5" />
                      )}
                      {item.audioUrl
                        ? lang === 'bn'
                          ? 'এখনই শুনুন'
                          : 'Listen Now'
                        : lang === 'bn'
                        ? 'বিস্তারিত দেখুন'
                        : 'View Details'}
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      ) : null}

      {/* 4c. Compact Videos Preview (Separate from Hero Slideshow) */}
      {siteContent.showVideosPreview !== false && previewVideos.length > 0 ? (
        <section className="max-w-7xl mx-auto px-5 sm:px-8 pt-16 sm:pt-20">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs tracking-[0.18em] text-[#7B1E13] font-medium mb-2">
                {lang === 'bn' ? 'মঞ্চ পরিবেশনা ও রেকর্ড' : 'Performances & Highlights'}
              </p>
              <h2 className="text-3xl sm:text-4xl font-serif-display font-semibold text-[#3D1425]">
                {lang === 'bn'
                  ? siteContent.videosPreviewHeadingBn || 'নির্বাচিত ভিডিওসমূহ'
                  : siteContent.videosPreviewHeadingEn || 'Featured Videos'}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('/videos')}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold bg-[#641E32] text-[#F8F3E9] hover:bg-[#3D1425] rounded-md transition-colors cursor-pointer self-start sm:self-auto"
            >
              {lang === 'bn' ? 'সকল ভিডিও দেখুন' : 'Explore All Videos'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {previewVideos.map((vid) => {
              const thumb = vid.thumbnailUrl || getYouTubeThumbnailUrl(vid.videoUrl);
              return (
                <button
                  key={vid.id}
                  type="button"
                  onClick={() => navigate('/videos')}
                  className="text-left bg-[#FCF9F2]/95 border border-[#7B1E13]/20 hover:border-[#641E32] rounded-sm overflow-hidden flex flex-col group cursor-pointer transition-colors"
                >
                  <div className="relative aspect-video bg-[#260B15] overflow-hidden flex items-center justify-center">
                    {thumb ? (
                      <SafeImage
                        src={thumb}
                        alt={vid.titleEn}
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                        fallbackTitle={vid.titleEn}
                      />
                    ) : (
                      <Film className="w-12 h-12 text-[#E7CD91]/60" />
                    )}
                    <div
                      className="absolute inset-0 bg-[#260B15]/35 group-hover:bg-[#260B15]/45 transition-colors flex items-center justify-center"
                      aria-hidden="true"
                    >
                      <span className="w-12 h-12 rounded-full bg-[#C6A15B] text-[#260B15] flex items-center justify-center shadow-lg group-hover:scale-105 transition-transform">
                        <Play className="w-5 h-5 fill-current ml-0.5" />
                      </span>
                    </div>
                  </div>
                  <div className="p-5 flex-1 flex flex-col">
                    <h3 className="text-lg font-serif-display font-semibold text-[#202020] mb-1.5 leading-snug">
                      {lang === 'bn' ? vid.titleBn : vid.titleEn}
                    </h3>
                    <p className="text-sm text-[#4A3B35] leading-relaxed line-clamp-2 flex-1">
                      {lang === 'bn' ? vid.descriptionBn : vid.descriptionEn}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      ) : null}

      {/* 5. Featured Events Preview */}
      {siteContent.showFeaturedEvents !== false && featuredEvents.length > 0 ? (
        <section className="max-w-7xl mx-auto px-5 sm:px-8 py-16 sm:py-20">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs tracking-[0.18em] text-[#7B1E13] font-medium mb-2">
                {lang === 'bn'
                  ? siteContent.featuredEventsKickerBn || 'অনুষ্ঠান ও আয়োজন'
                  : siteContent.featuredEventsKickerEn || 'Events & Programs'}
              </p>
              <h2 className="text-3xl sm:text-4xl font-serif-display font-semibold text-[#3D1425]">
                {lang === 'bn'
                  ? siteContent.featuredEventsHeadingBn || 'নির্বাচিত অনুষ্ঠানসমূহ'
                  : siteContent.featuredEventsHeadingEn || 'Featured Events'}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('/events')}
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#641E32] hover:text-[#3D1425] cursor-pointer"
            >
              {lang === 'bn' ? 'সব অনুষ্ঠান দেখুন' : 'View All Events'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {featuredEvents.map((ev) => (
              <article
                key={ev.id}
                className="bg-[#FCF9F2]/95 border border-[#7B1E13]/20 rounded-sm overflow-hidden flex flex-col"
              >
                <div className="aspect-[4/3] bg-[#3D1425] overflow-hidden">
                  <SafeImage
                    src={ev.imageUrl}
                    alt={ev.titleEn}
                    className="w-full h-full object-cover"
                    fallbackTitle={ev.titleEn}
                  />
                </div>
                <div className="p-6 flex-1 flex flex-col">
                  <p className="text-xs text-[#7B1E13] mb-2">
                    <span>{ev.category}</span>
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    <span>{ev.status}</span>
                    {ev.isSample ? (
                      <>
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span className="italic">Sample</span>
                      </>
                    ) : null}
                  </p>
                  <h3 className="text-lg font-serif-display font-semibold text-[#202020] mb-2">
                    {lang === 'bn' ? ev.titleBn : ev.titleEn}
                  </h3>
                  <p className="text-xs text-[#5A4A42] flex items-center gap-1.5 mb-3">
                    <Calendar className="w-3.5 h-3.5 text-[#C6A15B]" />
                    {ev.dateLabel}
                  </p>
                  <p className="text-sm text-[#4A3B35] leading-relaxed line-clamp-3 flex-1">
                    {lang === 'bn' ? ev.descriptionBn : ev.descriptionEn}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </section>
      ) : null}

      {/* 5b. Featured Articles Preview */}
      {siteContent.showFeaturedArticles !== false && featuredArticles.length > 0 ? (
        <section className="max-w-7xl mx-auto px-5 sm:px-8 pb-20">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs tracking-[0.18em] text-[#7B1E13] font-medium mb-2">
                {lang === 'bn'
                  ? siteContent.featuredArticlesKickerBn || 'প্রবন্ধ ও প্রকাশনা'
                  : siteContent.featuredArticlesKickerEn || 'Editorial & Stories'}
              </p>
              <h2 className="text-3xl sm:text-4xl font-serif-display font-semibold text-[#3D1425]">
                {lang === 'bn'
                  ? siteContent.featuredArticlesHeadingBn || 'নির্বাচিত প্রবন্ধসমূহ'
                  : siteContent.featuredArticlesHeadingEn || 'Featured Articles'}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('/articles')}
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#641E32] hover:text-[#3D1425] cursor-pointer"
            >
              {lang === 'bn' ? 'সব প্রবন্ধ পড়ুন' : 'View All Articles'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {featuredArticles.map((art) => (
              <article
                key={art.id}
                className="bg-[#FCF9F2]/95 border border-[#7B1E13]/20 rounded-sm overflow-hidden flex flex-col"
              >
                <div className="aspect-[16/10] bg-[#3D1425] overflow-hidden">
                  <SafeImage
                    src={art.imageUrl}
                    alt={art.titleEn}
                    className="w-full h-full object-cover"
                    fallbackTitle={art.titleEn}
                  />
                </div>
                <div className="p-5 flex-1 flex flex-col">
                  <p className="text-xs text-[#7B1E13] mb-1.5">
                    {art.category} · {art.dateLabel}
                  </p>
                  <h3 className="text-lg font-serif-display font-semibold text-[#202020] mb-2 leading-snug">
                    {lang === 'bn' ? art.titleBn : art.titleEn}
                  </h3>
                  <p className="text-sm text-[#4A3B35] leading-relaxed line-clamp-2 flex-1">
                    {lang === 'bn' ? art.summaryBn : art.summaryEn}
                  </p>
                  <div className="mt-4 pt-3 border-t border-[#7B1E13]/15 flex items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-1 text-[#5A4A42]">
                      <User className="w-3.5 h-3.5 text-[#7B1E13]" />
                      {art.author}
                    </span>
                    <button
                      type="button"
                      onClick={() => navigate('/articles')}
                      className="font-semibold text-[#641E32] hover:underline cursor-pointer"
                    >
                      {lang === 'bn' ? 'পড়ুন' : 'Read'}
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      ) : null}

      {/* 6. Rulebook Pledge Quote */}
      <section className="max-w-5xl mx-auto px-5 sm:px-8 pb-20">
        <div className="relative overflow-hidden bg-[#FCF9F2]/95 rulebook-outer-frame px-6 py-10 sm:px-12 sm:py-12 text-center rounded-sm">
          <SectionCornerDecor corner="music-tl" className="hidden sm:block opacity-[0.13] w-[160px] lg:w-[210px]" />
          <SectionCornerDecor corner="dance-br" className="hidden sm:block opacity-[0.13] w-[160px] lg:w-[220px]" />
          <div className="relative z-10">
            <p className="text-sm font-bengali-serif font-semibold text-[#7B1E13] mb-4">
              {lang === 'bn' ? 'অভিলাষ সাংস্কৃতিক ক্লাবের মূল অঙ্গীকার' : 'Our Core Pledge'}
            </p>
            <blockquote className="text-xl sm:text-2xl lg:text-3xl font-bengali-serif font-medium text-[#3D1425] leading-relaxed max-w-3xl mx-auto">
              {lang === 'bn' ? siteContent.pledgeBn : siteContent.pledgeEn}
            </blockquote>
            <p className="mt-5 text-xs sm:text-sm text-[#7B1E13] tracking-wide font-bengali-sans">
              {lang === 'bn'
                ? 'সংস্কৃতি • ঐক্য • শৃঙ্খলা • ন্যায়বিচার'
                : 'Culture • Unity • Discipline • Justice'}
            </p>
          </div>
        </div>
      </section>

      {/* 7. Departments Highlight Strip */}
      {siteContent.showFeaturedDepartments !== false && departments.length > 0 ? (
        <section className="max-w-7xl mx-auto px-5 sm:px-8 pb-20">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <h2 className="text-2xl sm:text-3xl font-serif-display font-semibold text-[#3D1425]">
              {lang === 'bn'
                ? siteContent.featuredDepartmentsHeadingBn || 'আমাদের বিভাগসমূহ'
                : siteContent.featuredDepartmentsHeadingEn || 'Six Dedicated Departments'}
            </h2>
            <button
              type="button"
              onClick={() => navigate('/departments')}
              className="text-sm font-semibold text-[#641E32] hover:underline underline-offset-4 cursor-pointer"
            >
              {lang === 'bn' ? 'সব বিভাগ দেখুন' : 'Explore All Departments'}
            </button>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {departments.map((dept) => (
              <button
                key={dept.id}
                type="button"
                onClick={() => navigate('/departments', { department: dept.id })}
                className="text-center bg-[#FCF9F2]/92 border border-[#7B1E13]/20 hover:border-[#641E32] p-4 rounded-sm transition-colors cursor-pointer"
              >
                <div className="aspect-[4/3] mb-3 overflow-hidden rounded-sm bg-[#3D1425]">
                  <SafeImage
                    src={dept.imageUrl}
                    alt={dept.nameEn}
                    loading="lazy"
                    pending={dataLoading && !dept.imageUrl}
                    className="w-full h-full object-cover"
                    fallbackTitle={dept.nameEn}
                  />
                </div>
                <p className="text-xs font-semibold text-[#3D1425] leading-snug">
                  {lang === 'bn' ? dept.nameBn.replace(' বিভাগ', '') : dept.nameEn.replace(' Department', '')}
                </p>
              </button>
            ))}
          </div>
        </section>
      ) : null}

      {/* 8. Join Avilash CTA */}
      <section className="relative overflow-hidden bg-[#641E32] text-[#F8F3E9] py-20 border-t-2 border-[#C6A15B]/70">
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            backgroundImage:
              'radial-gradient(ellipse 46% 85% at 8% 18%, rgba(162, 46, 98, 0.34), transparent 70%), radial-gradient(ellipse 44% 85% at 92% 85%, rgba(198, 161, 91, 0.24), transparent 68%)',
          }}
          aria-hidden="true"
        />
        <svg
          viewBox="0 0 260 120"
          fill="none"
          aria-hidden="true"
          className="hidden sm:block pointer-events-none absolute -top-2 -left-2 w-48 opacity-[0.24]"
        >
          <path d="M0 16C58 22 104 42 152 88" stroke="#E7CD91" strokeWidth="1.2" />
          <path d="M0 34C50 40 94 58 134 102" stroke="#C6A15B" strokeWidth="0.9" strokeDasharray="4 4" />
        </svg>
        <svg
          viewBox="0 0 260 120"
          fill="none"
          aria-hidden="true"
          className="hidden sm:block pointer-events-none absolute -bottom-2 -right-2 w-48 opacity-[0.24]"
        >
          <path d="M260 104C202 98 156 78 108 32" stroke="#E7CD91" strokeWidth="1.2" />
          <path d="M260 86C210 80 166 62 126 18" stroke="#C6A15B" strokeWidth="0.9" strokeDasharray="4 4" />
        </svg>
        <div className="relative z-10 max-w-4xl mx-auto px-5 sm:px-8 text-center">
          <p className="text-xs tracking-[0.2em] text-[#E7CD91] mb-4">
            {lang === 'bn'
              ? siteContent.ctaKickerBn || 'সদস্যপদ আবেদন'
              : siteContent.ctaKickerEn || 'Membership Admission'}
          </p>
          <h2 className="text-3xl sm:text-5xl font-serif-display font-semibold text-[#F8F3E9] leading-tight">
            {lang === 'bn' ? siteContent.ctaHeadingBn || siteContent.ctaHeadingEn : siteContent.ctaHeadingEn}
          </h2>
          <p className="mt-4 text-lg sm:text-xl font-bengali-serif text-[#F3EAD7]">
            {lang === 'bn' ? siteContent.ctaSubtitleBn : siteContent.ctaSubtitleEn || siteContent.ctaSubtitleBn}
          </p>
          <div className="mt-9">
            <button
              type="button"
              onClick={() => navigate(ctaRoute)}
              title={isApprovedMember && ctaRoute === '/join' ? memberSession!.displayName : undefined}
              className="inline-flex items-center gap-2 px-8 py-4 text-sm font-semibold bg-[#C6A15B] text-[#260B15] hover:bg-[#D8B673] rounded-md transition-colors cursor-pointer"
            >
              {isApprovedMember && ctaRoute === '/join' ? (
                <>
                  <UserCheck className="w-4 h-4 shrink-0" />
                  <span className="truncate max-w-[200px]">{memberSession!.displayName}</span>
                </>
              ) : (
                <>
                  {lang === 'bn'
                    ? siteContent.ctaBtnBn || 'সদস্যপদের জন্য আবেদন করুন'
                    : siteContent.ctaBtnEn || 'Apply for Membership'}
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
