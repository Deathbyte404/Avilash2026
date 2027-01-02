import React, { useEffect, useState } from 'react';
import { Eye, Save } from 'lucide-react';
import { safelyDeleteUnusedBlobs } from '../../lib/blobClient';
import { saveSiteContent } from '../../lib/firestoreService';
import { isVercelBlobUrl } from '../../utils/blobUpload';
import {
  buildMediaImageListPayload,
  findInvalidImageUrlError,
  normalizeImageUrlEntries,
  validateImageUrlValue,
} from '../../utils/imageUrls';
import {
  buildMediaVideoListPayload,
  clampHeroSlideDuration,
  DEFAULT_MAX_MULTI_VIDEOS,
  findInvalidVideoUrlError,
  normalizeVideoEntries,
} from '../../utils/media';
import { EDITABLE_LINK_ROUTES, formatErrorForUser } from '../../utils/validation';
import { SafeImage } from '../HeritageOrnament';
import { AppModal } from '../ui/AppModal';
import { ImageUploadField } from './ImageUploadField';
import { MultiImageUploadField } from './MultiImageUploadField';
import { MultiVideoUrlField } from './MultiVideoUrlField';
import type { SiteContent } from '../../types';

export function AdminHomeAboutTab({
  mode,
  siteContent,
  uid,
  onPublished,
  onFeedback,
}: {
  mode: 'home' | 'about';
  siteContent: SiteContent;
  uid: string;
  onPublished: () => Promise<void>;
  onFeedback: (msg: string, isError?: boolean) => void;
}) {
  const [draft, setDraft] = useState<SiteContent>(siteContent);
  const [saving, setSaving] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);

  useEffect(() => {
    setDraft(siteContent);
  }, [siteContent]);

  const setField = <K extends keyof SiteContent>(key: K, value: SiteContent[K]) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.heroTitleEn.trim() || !draft.heroTitleBn.trim()) {
      onFeedback('Hero headlines in both English and Bengali are required.', true);
      return;
    }

    const singleChecks: Array<[string, string | undefined, string | undefined]> = [
      ['Hero Background Image', draft.heroImageUrl, siteContent.heroImageUrl],
      ['About Preview Image', draft.aboutPreviewImageUrl, siteContent.aboutPreviewImageUrl],
      ['About Page Story Image', draft.aboutImageUrl, siteContent.aboutImageUrl],
    ];
    for (const [label, url, origUrl] of singleChecks) {
      const check = validateImageUrlValue(url || '', { allowLegacyUnchanged: origUrl });
      if (!check.valid) {
        onFeedback(`${label}: ${check.error}`, true);
        return;
      }
    }

    const legacyHeroUrls = new Set((siteContent.heroImages || []).map((i) => (i?.url || '').trim()).filter(Boolean));
    const legacyAboutPrevUrls = new Set((siteContent.aboutPreviewImages || []).map((i) => (i?.url || '').trim()).filter(Boolean));
    const legacyAboutUrls = new Set((siteContent.aboutImages || []).map((i) => (i?.url || '').trim()).filter(Boolean));

    const heroEntries = normalizeImageUrlEntries(draft.heroImages);
    const aboutPreviewEntries = normalizeImageUrlEntries(draft.aboutPreviewImages);
    const aboutEntries = normalizeImageUrlEntries(draft.aboutImages);
    const homeVideoEntries = normalizeVideoEntries(draft.homeVideos);
    const aboutVideoEntries = normalizeVideoEntries(draft.aboutVideos);

    const multiErr =
      findInvalidImageUrlError(heroEntries, 'Additional Hero Images', legacyHeroUrls) ||
      findInvalidImageUrlError(aboutPreviewEntries, 'About Preview Gallery', legacyAboutPrevUrls) ||
      findInvalidImageUrlError(aboutEntries, 'About Page Gallery', legacyAboutUrls) ||
      findInvalidVideoUrlError(homeVideoEntries, 'Homepage Section Videos') ||
      findInvalidVideoUrlError(aboutVideoEntries, 'About Page Videos');
    if (multiErr) {
      onFeedback(multiErr, true);
      return;
    }

    const cleanedContent: SiteContent = {
      ...draft,
      heroImageUrl: (draft.heroImageUrl || '').trim(),
      heroImagePathname: isVercelBlobUrl(draft.heroImageUrl) ? (draft.heroImagePathname || '').trim() : '',
      aboutPreviewImageUrl: (draft.aboutPreviewImageUrl || '').trim(),
      aboutPreviewImagePathname: isVercelBlobUrl(draft.aboutPreviewImageUrl) ? (draft.aboutPreviewImagePathname || '').trim() : '',
      aboutImageUrl: (draft.aboutImageUrl || '').trim(),
      aboutImagePathname: isVercelBlobUrl(draft.aboutImageUrl) ? (draft.aboutImagePathname || '').trim() : '',
      heroImages: buildMediaImageListPayload(heroEntries, 20),
      aboutPreviewImages: buildMediaImageListPayload(aboutPreviewEntries, 20),
      aboutImages: buildMediaImageListPayload(aboutEntries, 20),
      homeVideos: buildMediaVideoListPayload(homeVideoEntries, DEFAULT_MAX_MULTI_VIDEOS),
      aboutVideos: buildMediaVideoListPayload(aboutVideoEntries, DEFAULT_MAX_MULTI_VIDEOS),
      heroSlideshowEnabled: draft.heroSlideshowEnabled !== false,
      heroSlideDurationSec: clampHeroSlideDuration(draft.heroSlideDurationSec),
    };

    const previousBlobs: Array<{ url: string; pathname?: string }> = [
      { url: siteContent.heroImageUrl || '', pathname: siteContent.heroImagePathname },
      { url: siteContent.aboutPreviewImageUrl || '', pathname: siteContent.aboutPreviewImagePathname },
      { url: siteContent.aboutImageUrl || '', pathname: siteContent.aboutImagePathname },
      ...(siteContent.heroImages || []).map((i) => ({ url: i.url, pathname: i.pathname })),
      ...(siteContent.aboutPreviewImages || []).map((i) => ({ url: i.url, pathname: i.pathname })),
      ...(siteContent.aboutImages || []).map((i) => ({ url: i.url, pathname: i.pathname })),
    ].filter((it) => isVercelBlobUrl(it.url));

    const nextBlobUrls = new Set<string>([
      cleanedContent.heroImageUrl,
      cleanedContent.aboutPreviewImageUrl || '',
      cleanedContent.aboutImageUrl || '',
      ...(cleanedContent.heroImages || []).map((i) => i.url),
      ...(cleanedContent.aboutPreviewImages || []).map((i) => i.url),
      ...(cleanedContent.aboutImages || []).map((i) => i.url),
    ].filter(Boolean));

    const removedBlobs = previousBlobs.filter((b) => !nextBlobUrls.has(b.url));

    setSaving(true);
    try {
      await saveSiteContent(cleanedContent, uid);
      if (removedBlobs.length > 0) {
        void safelyDeleteUnusedBlobs(removedBlobs);
      }
      await onPublished();
      onFeedback(
        `${mode === 'home' ? 'Home Page' : 'About Page'} content saved and published live.`
      );
    } catch (err) {
      onFeedback(formatErrorForUser(err), true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="bg-[#FCF9F2] border border-[#7B1E13]/25 p-5 rounded-sm flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif-display text-lg font-semibold text-[#3D1425]">
            {mode === 'home' ? 'Home Page Management' : 'About Page Management'}
          </h2>
          <p className="text-xs text-[#5A4A42]">
            Edit headings, descriptions, images, and links directly. Changes reflect live on the public website.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-white text-[#3D1425] border border-[#7B1E13]/30 hover:bg-[#F3EAD7] rounded-md cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
            Preview
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-semibold bg-[#641E32] text-[#F8F3E9] hover:bg-[#3D1425] disabled:opacity-60 rounded-md cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            {saving ? 'Saving...' : 'Save & Publish Live'}
          </button>
        </div>
      </div>

      {mode === 'home' ? (
        <>
          {/* Hero Section */}
          <section className="bg-[#FCF9F2] border border-[#7B1E13]/25 p-5 sm:p-6 rounded-sm space-y-4">
            <h3 className="font-serif-display text-base font-semibold text-[#641E32] border-b border-[#7B1E13]/15 pb-2">
              Hero Banner &amp; Buttons
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <TextField label="Top Kicker (English)" value={draft.heroKickerEn || ''} onChange={(v) => setField('heroKickerEn', v)} />
              <TextField label="Top Kicker (বাংলা)" value={draft.heroKickerBn || ''} onChange={(v) => setField('heroKickerBn', v)} />
              <TextField label="Main Hero Heading (English) *" value={draft.heroTitleEn} onChange={(v) => setField('heroTitleEn', v)} />
              <TextField label="Main Hero Heading (বাংলা) *" value={draft.heroTitleBn} onChange={(v) => setField('heroTitleBn', v)} />
              <TextField label="Hero Subtitle (বাংলা) *" value={draft.heroSubtitleBn} onChange={(v) => setField('heroSubtitleBn', v)} />
              <TextField label="Hero Subtitle (English) *" value={draft.heroSubtitleEn} onChange={(v) => setField('heroSubtitleEn', v)} />
              <TextField label="Hero Description (English)" type="textarea" value={draft.heroDescriptionEn} onChange={(v) => setField('heroDescriptionEn', v)} />
              <TextField label="Hero Description (বাংলা)" type="textarea" value={draft.heroDescriptionBn} onChange={(v) => setField('heroDescriptionBn', v)} />
            </div>

            <ImageUploadField
              label="Primary Hero Background Image"
              folder="images/home"
              value={draft.heroImageUrl}
              pathname={draft.heroImagePathname}
              onChange={(url, meta) => {
                setField('heroImageUrl', url);
                setField('heroImagePathname', meta?.pathname || '');
              }}
              helperText="Drag and drop your hero background image. It uploads permanently to Vercel Blob storage."
            />

            <MultiImageUploadField
              label="Additional Hero / Slideshow Images"
              folder="images/home"
              maxImages={20}
              value={normalizeImageUrlEntries(draft.heroImages)}
              onChange={(next) =>
                setField('heroImages', buildMediaImageListPayload(next, 20))
              }
              helperText="Drag and drop multiple images for the automatic Homepage hero slideshow. You can reorder or remove them anytime."
            />

            <div className="bg-[#F8F3E9] border border-[#7B1E13]/20 rounded-md p-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <ToggleBox
                  label="Enable Automatic Hero Slideshow"
                  checked={draft.heroSlideshowEnabled !== false}
                  onChange={(v) => setField('heroSlideshowEnabled', v)}
                />
                <div className="flex items-center gap-2.5">
                  <label
                    htmlFor="hero-slide-duration"
                    className="text-xs font-semibold text-[#3D1425] whitespace-nowrap"
                  >
                    Slide Duration (sec)
                  </label>
                  <input
                    id="hero-slide-duration"
                    type="number"
                    min={2}
                    max={15}
                    step={0.5}
                    value={draft.heroSlideDurationSec ?? 3}
                    onChange={(e) => {
                      const raw = Number(e.target.value);
                      setField(
                        'heroSlideDurationSec',
                        Number.isFinite(raw) ? raw : 3
                      );
                    }}
                    className="w-20 px-2.5 py-1.5 text-sm bg-white text-[#202020] border border-[#7B1E13]/35 rounded-md focus:outline-none focus:border-[#641E32]"
                  />
                </div>
              </div>
              <p className="text-[11px] text-[#5A4A42]">
                Images only: the first configured image appears immediately without any placeholder flash, then cycles automatically with a smooth crossfade (2–15 seconds per slide, default 3 seconds). Manage club videos separately in the Videos tab.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-[#7B1E13]/15">
              <TextField label="Primary Button Label (English)" value={draft.heroPrimaryBtnEn || ''} onChange={(v) => setField('heroPrimaryBtnEn', v)} />
              <TextField label="Primary Button Label (বাংলা)" value={draft.heroPrimaryBtnBn || ''} onChange={(v) => setField('heroPrimaryBtnBn', v)} />
              <RouteSelect label="Primary Button Link" value={draft.heroPrimaryBtnRoute || '/join'} onChange={(v) => setField('heroPrimaryBtnRoute', v)} />
              <TextField label="Secondary Button Label (English)" value={draft.heroSecondaryBtnEn || ''} onChange={(v) => setField('heroSecondaryBtnEn', v)} />
              <TextField label="Secondary Button Label (বাংলা)" value={draft.heroSecondaryBtnBn || ''} onChange={(v) => setField('heroSecondaryBtnBn', v)} />
              <RouteSelect label="Secondary Button Link" value={draft.heroSecondaryBtnRoute || '/about'} onChange={(v) => setField('heroSecondaryBtnRoute', v)} />
            </div>
          </section>

          {/* Welcome Intro & Promo Text */}
          <section className="bg-[#FCF9F2] border border-[#7B1E13]/25 p-5 sm:p-6 rounded-sm space-y-4">
            <h3 className="font-serif-display text-base font-semibold text-[#641E32] border-b border-[#7B1E13]/15 pb-2">
              Homepage Introduction &amp; Promotional Banner
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <TextField label="Intro Heading (বাংলা)" value={draft.welcomeHeadingBn} onChange={(v) => setField('welcomeHeadingBn', v)} />
              <TextField label="Intro Heading (English)" value={draft.welcomeHeadingEn} onChange={(v) => setField('welcomeHeadingEn', v)} />
              <TextField label="Intro Body (বাংলা)" type="textarea" value={draft.welcomeBodyBn} onChange={(v) => setField('welcomeBodyBn', v)} />
              <TextField label="Intro Body (English)" type="textarea" value={draft.welcomeBodyEn} onChange={(v) => setField('welcomeBodyEn', v)} />
              <TextField label="Optional Promotional Text (English)" placeholder="Leave blank to hide" value={draft.promoTextEn || ''} onChange={(v) => setField('promoTextEn', v)} />
              <TextField label="Optional Promotional Text (বাংলা)" placeholder="খালি রাখলে দেখাবে না" value={draft.promoTextBn || ''} onChange={(v) => setField('promoTextBn', v)} />
            </div>
          </section>

          {/* About Preview on Home */}
          <section className="bg-[#FCF9F2] border border-[#7B1E13]/25 p-5 sm:p-6 rounded-sm space-y-4">
            <h3 className="font-serif-display text-base font-semibold text-[#641E32] border-b border-[#7B1E13]/15 pb-2">
              About Preview Section (Homepage)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <TextField label="Section Kicker (English)" value={draft.aboutPreviewKickerEn || ''} onChange={(v) => setField('aboutPreviewKickerEn', v)} />
              <TextField label="Section Kicker (বাংলা)" value={draft.aboutPreviewKickerBn || ''} onChange={(v) => setField('aboutPreviewKickerBn', v)} />
              <TextField label="Preview Heading (English)" value={draft.aboutPreviewHeadingEn || ''} onChange={(v) => setField('aboutPreviewHeadingEn', v)} />
              <TextField label="Preview Heading (বাংলা)" value={draft.aboutPreviewHeadingBn || ''} onChange={(v) => setField('aboutPreviewHeadingBn', v)} />
            </div>
            <ImageUploadField
              label="Primary About Preview Image"
              folder="images/home"
              value={draft.aboutPreviewImageUrl || ''}
              pathname={draft.aboutPreviewImagePathname}
              onChange={(url, meta) => {
                setField('aboutPreviewImageUrl', url);
                setField('aboutPreviewImagePathname', meta?.pathname || '');
              }}
            />
            <MultiImageUploadField
              label="Additional About Preview Images"
              folder="images/home"
              maxImages={20}
              value={normalizeImageUrlEntries(draft.aboutPreviewImages)}
              onChange={(next) =>
                setField('aboutPreviewImages', buildMediaImageListPayload(next, 20))
              }
              helperText="Optional extra images displayed below the About preview photo on the Homepage."
            />
          </section>

          {/* Optional Homepage Section Videos (separate from Hero image slideshow) */}
          <section className="bg-[#FCF9F2] border border-[#7B1E13]/25 p-5 sm:p-6 rounded-sm space-y-4">
            <h3 className="font-serif-display text-base font-semibold text-[#641E32] border-b border-[#7B1E13]/15 pb-2">
              Homepage Section Videos (Optional)
            </h3>
            <MultiVideoUrlField
              label="Featured Homepage Videos (URL-Based)"
              value={normalizeVideoEntries(draft.homeVideos)}
              onChange={(next) =>
                setField('homeVideos', next)
              }
              helperText="Optional videos shown in a dedicated section below the welcome area (Hero background remains image-only slideshow). Leave empty to hide."
            />
          </section>

          {/* Featured Sections Toggles & Headings */}
          <section className="bg-[#FCF9F2] border border-[#7B1E13]/25 p-5 sm:p-6 rounded-sm space-y-4">
            <h3 className="font-serif-display text-base font-semibold text-[#641E32] border-b border-[#7B1E13]/15 pb-2">
              Homepage Preview Sections &amp; Headings
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <ToggleBox
                label="Show Team Preview"
                checked={draft.showTeamPreview !== false}
                onChange={(v) => setField('showTeamPreview', v)}
              />
              <ToggleBox
                label="Show Official Things Preview"
                checked={draft.showOfficialThingsPreview !== false}
                onChange={(v) => setField('showOfficialThingsPreview', v)}
              />
              <ToggleBox
                label="Show Videos Preview"
                checked={draft.showVideosPreview !== false}
                onChange={(v) => setField('showVideosPreview', v)}
              />
              <ToggleBox
                label="Show Featured Events"
                checked={draft.showFeaturedEvents !== false}
                onChange={(v) => setField('showFeaturedEvents', v)}
              />
              <ToggleBox
                label="Show Featured Articles"
                checked={draft.showFeaturedArticles !== false}
                onChange={(v) => setField('showFeaturedArticles', v)}
              />
              <ToggleBox
                label="Show Featured Departments"
                checked={draft.showFeaturedDepartments !== false}
                onChange={(v) => setField('showFeaturedDepartments', v)}
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <TextField label="Team Preview Heading (English)" value={draft.teamPreviewHeadingEn || ''} onChange={(v) => setField('teamPreviewHeadingEn', v)} />
              <TextField label="Team Preview Heading (বাংলা)" value={draft.teamPreviewHeadingBn || ''} onChange={(v) => setField('teamPreviewHeadingBn', v)} />
              <TextField label="Official Things Heading (English)" value={draft.officialThingsPreviewHeadingEn || ''} onChange={(v) => setField('officialThingsPreviewHeadingEn', v)} />
              <TextField label="Official Things Heading (বাংলা)" value={draft.officialThingsPreviewHeadingBn || ''} onChange={(v) => setField('officialThingsPreviewHeadingBn', v)} />
              <TextField label="Videos Preview Heading (English)" value={draft.videosPreviewHeadingEn || ''} onChange={(v) => setField('videosPreviewHeadingEn', v)} />
              <TextField label="Videos Preview Heading (বাংলা)" value={draft.videosPreviewHeadingBn || ''} onChange={(v) => setField('videosPreviewHeadingBn', v)} />
              <TextField label="Activities Heading (English)" value={draft.activitiesHeadingEn || ''} onChange={(v) => setField('activitiesHeadingEn', v)} />
              <TextField label="Activities Heading (বাংলা)" value={draft.activitiesHeadingBn || ''} onChange={(v) => setField('activitiesHeadingBn', v)} />
              <TextField label="Featured Events Heading (English)" value={draft.featuredEventsHeadingEn || ''} onChange={(v) => setField('featuredEventsHeadingEn', v)} />
              <TextField label="Featured Events Heading (বাংলা)" value={draft.featuredEventsHeadingBn || ''} onChange={(v) => setField('featuredEventsHeadingBn', v)} />
              <TextField label="Featured Articles Heading (English)" value={draft.featuredArticlesHeadingEn || ''} onChange={(v) => setField('featuredArticlesHeadingEn', v)} />
              <TextField label="Featured Articles Heading (বাংলা)" value={draft.featuredArticlesHeadingBn || ''} onChange={(v) => setField('featuredArticlesHeadingBn', v)} />
              <TextField label="Departments Strip Heading (English)" value={draft.featuredDepartmentsHeadingEn || ''} onChange={(v) => setField('featuredDepartmentsHeadingEn', v)} />
              <TextField label="Departments Strip Heading (বাংলা)" value={draft.featuredDepartmentsHeadingBn || ''} onChange={(v) => setField('featuredDepartmentsHeadingBn', v)} />
            </div>
          </section>

          {/* Bottom Join Call to Action */}
          <section className="bg-[#FCF9F2] border border-[#7B1E13]/25 p-5 sm:p-6 rounded-sm space-y-4">
            <h3 className="font-serif-display text-base font-semibold text-[#641E32] border-b border-[#7B1E13]/15 pb-2">
              Bottom Call-to-Action Section
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <TextField label="CTA Kicker (English)" value={draft.ctaKickerEn || ''} onChange={(v) => setField('ctaKickerEn', v)} />
              <TextField label="CTA Kicker (বাংলা)" value={draft.ctaKickerBn || ''} onChange={(v) => setField('ctaKickerBn', v)} />
              <TextField label="CTA Heading (English)" value={draft.ctaHeadingEn} onChange={(v) => setField('ctaHeadingEn', v)} />
              <TextField label="CTA Heading (বাংলা)" value={draft.ctaHeadingBn || ''} onChange={(v) => setField('ctaHeadingBn', v)} />
              <TextField label="CTA Subtitle (English)" value={draft.ctaSubtitleEn || ''} onChange={(v) => setField('ctaSubtitleEn', v)} />
              <TextField label="CTA Subtitle (বাংলা)" value={draft.ctaSubtitleBn} onChange={(v) => setField('ctaSubtitleBn', v)} />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <TextField label="CTA Button (English)" value={draft.ctaBtnEn || ''} onChange={(v) => setField('ctaBtnEn', v)} />
              <TextField label="CTA Button (বাংলা)" value={draft.ctaBtnBn || ''} onChange={(v) => setField('ctaBtnBn', v)} />
              <RouteSelect label="CTA Button Link" value={draft.ctaBtnRoute || '/join'} onChange={(v) => setField('ctaBtnRoute', v)} />
            </div>
          </section>
        </>
      ) : (
        <>
          {/* About Page Hero */}
          <section className="bg-[#FCF9F2] border border-[#7B1E13]/25 p-5 sm:p-6 rounded-sm space-y-4">
            <h3 className="font-serif-display text-base font-semibold text-[#641E32] border-b border-[#7B1E13]/15 pb-2">
              About Page Banner &amp; Introduction
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <TextField label="Banner Kicker (English)" value={draft.aboutHeroKickerEn || ''} onChange={(v) => setField('aboutHeroKickerEn', v)} />
              <TextField label="Banner Kicker (বাংলা)" value={draft.aboutHeroKickerBn || ''} onChange={(v) => setField('aboutHeroKickerBn', v)} />
              <TextField label="About Heading (English)" value={draft.aboutHeroTitleEn || ''} onChange={(v) => setField('aboutHeroTitleEn', v)} />
              <TextField label="About Heading (বাংলা)" value={draft.aboutHeroTitleBn || ''} onChange={(v) => setField('aboutHeroTitleBn', v)} />
              <TextField label="Intro Subtitle (English)" type="textarea" value={draft.aboutHeroSubtitleEn || ''} onChange={(v) => setField('aboutHeroSubtitleEn', v)} />
              <TextField label="Intro Subtitle (বাংলা)" type="textarea" value={draft.aboutHeroSubtitleBn || ''} onChange={(v) => setField('aboutHeroSubtitleBn', v)} />
            </div>
          </section>

          {/* Our Story */}
          <section className="bg-[#FCF9F2] border border-[#7B1E13]/25 p-5 sm:p-6 rounded-sm space-y-4">
            <h3 className="font-serif-display text-base font-semibold text-[#641E32] border-b border-[#7B1E13]/15 pb-2">
              Our Story &amp; Featured Image
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <TextField label="Story Heading (English)" value={draft.storyHeadingEn || ''} onChange={(v) => setField('storyHeadingEn', v)} />
              <TextField label="Story Heading (বাংলা)" value={draft.storyHeadingBn || ''} onChange={(v) => setField('storyHeadingBn', v)} />
              <TextField label="Story Paragraph 1 (English)" type="textarea" rows={4} value={draft.storyBodyEn} onChange={(v) => setField('storyBodyEn', v)} />
              <TextField label="Story Paragraph 1 (বাংলা)" type="textarea" rows={4} value={draft.storyBodyBn} onChange={(v) => setField('storyBodyBn', v)} />
              <TextField label="Story Paragraph 2 (English)" type="textarea" rows={4} value={draft.storyExtraEn || ''} onChange={(v) => setField('storyExtraEn', v)} />
              <TextField label="Story Paragraph 2 (বাংলা)" type="textarea" rows={4} value={draft.storyExtraBn || ''} onChange={(v) => setField('storyExtraBn', v)} />
            </div>
            <ImageUploadField
              label="Primary About Page Story Image"
              folder="images/about"
              value={draft.aboutImageUrl || ''}
              pathname={draft.aboutImagePathname}
              onChange={(url, meta) => {
                setField('aboutImageUrl', url);
                setField('aboutImagePathname', meta?.pathname || '');
              }}
            />
            <MultiImageUploadField
              label="Additional About Page Images"
              folder="images/about"
              maxImages={20}
              value={normalizeImageUrlEntries(draft.aboutImages)}
              onChange={(next) =>
                setField('aboutImages', buildMediaImageListPayload(next, 20))
              }
              helperText="Optional extra images shown in a responsive gallery grid on the About page."
            />
            <div className="pt-3 border-t border-[#7B1E13]/15">
              <MultiVideoUrlField
                label="About Page Videos (Optional — Multiple URLs)"
                value={normalizeVideoEntries(draft.aboutVideos)}
                onChange={(next) => setField('aboutVideos', next)}
                helperText="Add optional introduction or club documentary videos (YouTube, Vimeo, Google Drive, or MP4). Hidden when empty."
              />
            </div>
          </section>

          {/* Vision & Mission */}
          <section className="bg-[#FCF9F2] border border-[#7B1E13]/25 p-5 sm:p-6 rounded-sm space-y-4">
            <h3 className="font-serif-display text-base font-semibold text-[#641E32] border-b border-[#7B1E13]/15 pb-2">
              Our Vision &amp; Mission
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <TextField label="Vision Heading (English)" value={draft.visionHeadingEn || ''} onChange={(v) => setField('visionHeadingEn', v)} />
              <TextField label="Vision Heading (বাংলা)" value={draft.visionHeadingBn || ''} onChange={(v) => setField('visionHeadingBn', v)} />
              <TextField label="Vision Statement (English)" type="textarea" value={draft.visionEn} onChange={(v) => setField('visionEn', v)} />
              <TextField label="Vision Statement (বাংলা)" type="textarea" value={draft.visionBn} onChange={(v) => setField('visionBn', v)} />
              <TextField label="Mission Heading (English)" value={draft.missionHeadingEn || ''} onChange={(v) => setField('missionHeadingEn', v)} />
              <TextField label="Mission Heading (বাংলা)" value={draft.missionHeadingBn || ''} onChange={(v) => setField('missionHeadingBn', v)} />
              <TextField label="Mission Statement (English)" type="textarea" value={draft.missionEn} onChange={(v) => setField('missionEn', v)} />
              <TextField label="Mission Statement (বাংলা)" type="textarea" value={draft.missionBn} onChange={(v) => setField('missionBn', v)} />
            </div>
          </section>

          {/* Objectives */}
          <section className="bg-[#FCF9F2] border border-[#7B1E13]/25 p-5 sm:p-6 rounded-sm space-y-4">
            <h3 className="font-serif-display text-base font-semibold text-[#641E32] border-b border-[#7B1E13]/15 pb-2">
              Our Objectives (One Objective Per Line)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <TextField label="Objectives Heading (English)" value={draft.objectivesHeadingEn || ''} onChange={(v) => setField('objectivesHeadingEn', v)} />
              <TextField label="Objectives Heading (বাংলা)" value={draft.objectivesHeadingBn || ''} onChange={(v) => setField('objectivesHeadingBn', v)} />
              <TextField label="Objectives List (English — one per line)" type="textarea" rows={7} value={draft.objectivesEn || ''} onChange={(v) => setField('objectivesEn', v)} />
              <TextField label="Objectives List (বাংলা — প্রতি লাইনে একটি)" type="textarea" rows={7} value={draft.objectivesBn || ''} onChange={(v) => setField('objectivesBn', v)} />
            </div>
          </section>

          {/* Why Avilash & Our Journey */}
          <section className="bg-[#FCF9F2] border border-[#7B1E13]/25 p-5 sm:p-6 rounded-sm space-y-4">
            <h3 className="font-serif-display text-base font-semibold text-[#641E32] border-b border-[#7B1E13]/15 pb-2">
              Why Avilash &amp; Our Journey
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <TextField label="Why Heading (English)" value={draft.whyHeadingEn || ''} onChange={(v) => setField('whyHeadingEn', v)} />
              <TextField label="Why Heading (বাংলা)" value={draft.whyHeadingBn || ''} onChange={(v) => setField('whyHeadingBn', v)} />
              <TextField label="Why Body (English)" type="textarea" rows={4} value={draft.whyBodyEn || ''} onChange={(v) => setField('whyBodyEn', v)} />
              <TextField label="Why Body (বাংলা)" type="textarea" rows={4} value={draft.whyBodyBn || ''} onChange={(v) => setField('whyBodyBn', v)} />
              <TextField label="Journey Heading (English)" value={draft.journeyHeadingEn || ''} onChange={(v) => setField('journeyHeadingEn', v)} />
              <TextField label="Journey Heading (বাংলা)" value={draft.journeyHeadingBn || ''} onChange={(v) => setField('journeyHeadingBn', v)} />
              <TextField label="Journey Body (English)" type="textarea" rows={4} value={draft.journeyBodyEn || ''} onChange={(v) => setField('journeyBodyEn', v)} />
              <TextField label="Journey Body (বাংলা)" type="textarea" rows={4} value={draft.journeyBodyBn || ''} onChange={(v) => setField('journeyBodyBn', v)} />
            </div>
          </section>
        </>
      )}

      {/* Sticky Bottom Save Bar */}
      <div className="sticky bottom-3 z-20 bg-[#FCF9F2]/95 backdrop-blur-sm border border-[#7B1E13]/35 shadow-lg rounded-md px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-[#3D1425] font-medium">
          Ready to publish your {mode === 'home' ? 'Home Page' : 'About Page'} updates live?
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={saving}
            onClick={() => setDraft(siteContent)}
            className="px-3.5 py-2 text-xs font-medium bg-white text-[#3D1425] border border-[#7B1E13]/30 hover:bg-[#F3EAD7] rounded-md cursor-pointer"
          >
            Cancel / Reset
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-semibold bg-[#641E32] text-[#F8F3E9] hover:bg-[#3D1425] disabled:opacity-60 rounded-md cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            {saving ? 'Publishing...' : 'Save Changes'}
          </button>
        </div>
      </div>

      {/* Live Preview Modal */}
      <AppModal
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        size="lg"
        headerVariant="maroon"
        subtitle="Preview before publishing"
        title={mode === 'home' ? 'Home Page Summary Preview' : 'About Page Summary Preview'}
        footer={
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setPreviewOpen(false)}
              className="px-4 py-2 text-xs font-semibold bg-[#641E32] text-[#F8F3E9] rounded-md cursor-pointer"
            >
              Close Preview
            </button>
          </div>
        }
      >
        {mode === 'home' ? (
          <div className="space-y-4">
            <div className="relative rounded-sm overflow-hidden bg-[#2A0E19] text-[#F8F3E9] p-6 text-center">
              {draft.heroImageUrl || draft.heroImages?.[0]?.url ? (
                <SafeImage
                  src={draft.heroImageUrl || draft.heroImages?.[0]?.url || ''}
                  alt="Hero preview"
                  className="absolute inset-0 w-full h-full object-cover opacity-35"
                />
              ) : null}
              <div className="relative space-y-2">
                <p className="text-[11px] text-[#E7CD91]">{draft.heroKickerEn}</p>
                <h3 className="text-2xl font-serif-display font-semibold">{draft.heroTitleEn}</h3>
                <p className="text-sm font-bengali-serif text-[#E7CD91]">{draft.heroSubtitleBn}</p>
                <p className="text-xs text-[#F3EAD7]/90 max-w-lg mx-auto">{draft.heroDescriptionEn}</p>
              </div>
            </div>
            <div className="p-4 bg-[#FCF9F2] border border-[#7B1E13]/20 rounded-sm">
              <p className="text-xs font-semibold text-[#7B1E13] mb-1">Introduction</p>
              <h4 className="font-bengali-serif font-semibold text-[#641E32]">{draft.welcomeHeadingBn}</h4>
              <p className="text-xs text-[#4A3B35] mt-1">{draft.welcomeBodyEn}</p>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="p-4 bg-[#3D1425] text-[#F8F3E9] rounded-sm text-center">
              <p className="text-[11px] text-[#E7CD91]">{draft.aboutHeroKickerEn}</p>
              <h3 className="text-2xl font-serif-display font-semibold">{draft.aboutHeroTitleEn}</h3>
              <p className="text-xs text-[#F3EAD7]/85 mt-1">{draft.aboutHeroSubtitleEn}</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3 bg-[#FCF9F2] border border-[#7B1E13]/20 rounded">
                <p className="font-semibold text-[#641E32] mb-1">{draft.visionHeadingEn}</p>
                <p className="text-[#4A3B35]">{draft.visionEn}</p>
              </div>
              <div className="p-3 bg-[#FCF9F2] border border-[#7B1E13]/20 rounded">
                <p className="font-semibold text-[#641E32] mb-1">{draft.missionHeadingEn}</p>
                <p className="text-[#4A3B35]">{draft.missionEn}</p>
              </div>
            </div>
          </div>
        )}
      </AppModal>
    </form>
  );
}

function TextField({
  label,
  value,
  onChange,
  type = 'text',
  rows = 3,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: 'text' | 'textarea';
  rows?: number;
  placeholder?: string;
}) {
  return (
    <div>
      <label className="block text-xs font-semibold text-[#3D1425] mb-1.5">{label}</label>
      {type === 'textarea' ? (
        <textarea
          rows={rows}
          value={value}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
          className="w-full px-3 py-2 text-sm bg-white text-[#202020] placeholder:text-[#5A4A42]/70 border border-[#7B1E13]/35 rounded-md focus:outline-none focus:border-[#641E32]"
        />
      ) : (
        <input
          type="text"
          value={value}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
          className="w-full px-3 py-2 text-sm bg-white text-[#202020] placeholder:text-[#5A4A42]/70 border border-[#7B1E13]/35 rounded-md focus:outline-none focus:border-[#641E32]"
        />
      )}
    </div>
  );
}

function RouteSelect({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div>
      <label className="block text-xs font-semibold text-[#3D1425] mb-1.5">{label}</label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full px-3 py-2 text-sm bg-white text-[#202020] border border-[#7B1E13]/35 rounded-md"
      >
        {EDITABLE_LINK_ROUTES.map((r) => (
          <option key={r.value} value={r.value}>
            {r.label}
          </option>
        ))}
      </select>
    </div>
  );
}

function ToggleBox({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex items-center gap-2.5 px-3 py-2.5 text-xs font-semibold text-[#202020] bg-[#F8F3E9] border border-[#7B1E13]/20 rounded-md cursor-pointer">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="w-4 h-4 accent-[#641E32]"
      />
      <span>{label}</span>
    </label>
  );
}
