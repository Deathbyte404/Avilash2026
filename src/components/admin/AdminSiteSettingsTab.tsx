import React, { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { saveSiteContent } from '../../lib/firestoreService';
import { IMAGE_PRESET_OPTIONS } from '../../data/seedData';
import { formatErrorForUser, isValidSafeUrl } from '../../utils/validation';
import type { SiteContent } from '../../types';

export function AdminSiteSettingsTab({
  siteContent,
  uid,
  onPublished,
  onFeedback,
}: {
  siteContent: SiteContent;
  uid: string;
  onPublished: () => Promise<void>;
  onFeedback: (msg: string, isError?: boolean) => void;
}) {
  const [draft, setDraft] = useState<SiteContent>(siteContent);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDraft(siteContent);
  }, [siteContent]);

  const setField = (key: keyof SiteContent, value: string) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidSafeUrl(draft.heroImageUrl)) {
      onFeedback('Hero image URL must be a valid relative or HTTPS URL.', true);
      return;
    }
    if (!isValidSafeUrl(draft.facebookUrl) || !isValidSafeUrl(draft.instagramUrl) || !isValidSafeUrl(draft.youtubeUrl)) {
      onFeedback('Social media URLs must start with https:// or be left blank.', true);
      return;
    }
    setSaving(true);
    try {
      await saveSiteContent(draft, uid);
      await onPublished();
      onFeedback('Website content saved and published live to the public site.');
    } catch (err) {
      onFeedback(formatErrorForUser(err), true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handlePublish} className="space-y-6">
      <div className="bg-[#FCF9F2] border border-[#7B1E13]/25 p-5 rounded-sm flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif-display text-lg font-semibold text-[#3D1425]">
            Live Website Content Editor (CMS)
          </h2>
          <p className="text-xs text-[#5A4A42]">
            Changes saved here immediately update the public website in both English and Bengali.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-1.5 px-5 py-2.5 text-xs font-semibold bg-[#641E32] text-[#F8F3E9] hover:bg-[#3D1425] disabled:opacity-60 rounded-md cursor-pointer"
        >
          <Save className="w-3.5 h-3.5" />
          {saving ? 'Publishing...' : 'Save & Publish Live'}
        </button>
      </div>

      {/* Hero Section */}
      <section className="bg-[#FCF9F2] border border-[#7B1E13]/25 p-6 rounded-sm space-y-4">
        <h3 className="font-serif-display text-base font-semibold text-[#641E32] border-b border-[#7B1E13]/15 pb-2">
          Homepage Hero Section
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field label="Hero Headline (English)" value={draft.heroTitleEn} onChange={(v) => setField('heroTitleEn', v)} />
          <Field label="Hero Headline (বাংলা)" value={draft.heroTitleBn} onChange={(v) => setField('heroTitleBn', v)} />
          <Field label="Hero Subtitle (বাংলা)" value={draft.heroSubtitleBn} onChange={(v) => setField('heroSubtitleBn', v)} />
          <Field label="Hero Subtitle (English)" value={draft.heroSubtitleEn} onChange={(v) => setField('heroSubtitleEn', v)} />
          <Field label="Hero Description (English)" type="textarea" value={draft.heroDescriptionEn} onChange={(v) => setField('heroDescriptionEn', v)} />
          <Field label="Hero Description (বাংলা)" type="textarea" value={draft.heroDescriptionBn} onChange={(v) => setField('heroDescriptionBn', v)} />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#3D1425] mb-1">Hero Background Image URL</label>
          <input
            type="text"
            value={draft.heroImageUrl}
            onChange={(e) => setField('heroImageUrl', e.target.value)}
            className="w-full px-3 py-2 text-sm bg-white border border-[#7B1E13]/25 rounded-md mb-2"
          />
          <div className="flex flex-wrap gap-1.5">
            {IMAGE_PRESET_OPTIONS.map((p) => (
              <button
                key={p.url}
                type="button"
                onClick={() => setField('heroImageUrl', p.url)}
                className="px-2 py-1 text-[11px] bg-[#F3EAD7] hover:bg-[#E7D8BA] text-[#3D1425] rounded cursor-pointer"
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Welcome, Story & Pledge */}
      <section className="bg-[#FCF9F2] border border-[#7B1E13]/25 p-6 rounded-sm space-y-4">
        <h3 className="font-serif-display text-base font-semibold text-[#641E32] border-b border-[#7B1E13]/15 pb-2">
          Welcome, Story, Vision, Mission &amp; Pledge
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field label="Welcome Heading (বাংলা)" value={draft.welcomeHeadingBn} onChange={(v) => setField('welcomeHeadingBn', v)} />
          <Field label="Welcome Heading (English)" value={draft.welcomeHeadingEn} onChange={(v) => setField('welcomeHeadingEn', v)} />
          <Field label="Welcome Body (বাংলা)" type="textarea" value={draft.welcomeBodyBn} onChange={(v) => setField('welcomeBodyBn', v)} />
          <Field label="Welcome Body (English)" type="textarea" value={draft.welcomeBodyEn} onChange={(v) => setField('welcomeBodyEn', v)} />
          <Field label="Our Story (English)" type="textarea" value={draft.storyBodyEn} onChange={(v) => setField('storyBodyEn', v)} />
          <Field label="Our Story (বাংলা)" type="textarea" value={draft.storyBodyBn} onChange={(v) => setField('storyBodyBn', v)} />
          <Field label="Vision (English)" type="textarea" value={draft.visionEn} onChange={(v) => setField('visionEn', v)} />
          <Field label="Vision (বাংলা)" type="textarea" value={draft.visionBn} onChange={(v) => setField('visionBn', v)} />
          <Field label="Mission (English)" type="textarea" value={draft.missionEn} onChange={(v) => setField('missionEn', v)} />
          <Field label="Mission (বাংলা)" type="textarea" value={draft.missionBn} onChange={(v) => setField('missionBn', v)} />
          <Field label="Core Pledge (বাংলা)" type="textarea" value={draft.pledgeBn} onChange={(v) => setField('pledgeBn', v)} />
          <Field label="Core Pledge (English)" type="textarea" value={draft.pledgeEn} onChange={(v) => setField('pledgeEn', v)} />
          <Field label="Join CTA Heading (English)" value={draft.ctaHeadingEn} onChange={(v) => setField('ctaHeadingEn', v)} />
          <Field label="Join CTA Subtitle (বাংলা)" value={draft.ctaSubtitleBn} onChange={(v) => setField('ctaSubtitleBn', v)} />
        </div>
      </section>

      {/* Contact & Social */}
      <section className="bg-[#FCF9F2] border border-[#7B1E13]/25 p-5 sm:p-6 rounded-sm space-y-4">
        <h3 className="font-serif-display text-base font-semibold text-[#641E32] border-b border-[#7B1E13]/15 pb-2">
          Contact Details &amp; Social Media Links
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field label="Official Email" value={draft.officialEmail} onChange={(v) => setField('officialEmail', v)} />
          <Field label="Official Contact Number" value={draft.officialPhone} onChange={(v) => setField('officialPhone', v)} />
          <Field label="Address (English)" value={draft.addressEn} onChange={(v) => setField('addressEn', v)} />
          <Field label="Address (বাংলা)" value={draft.addressBn} onChange={(v) => setField('addressBn', v)} />
          <Field label="Facebook Page URL" value={draft.facebookUrl} onChange={(v) => setField('facebookUrl', v)} />
          <Field label="Instagram URL" value={draft.instagramUrl} onChange={(v) => setField('instagramUrl', v)} />
          <Field label="YouTube URL" value={draft.youtubeUrl} onChange={(v) => setField('youtubeUrl', v)} />
        </div>
      </section>

      {/* Sticky Bottom Action Bar so Save & Publish stays accessible on long forms */}
      <div className="sticky bottom-3 z-20 bg-[#FCF9F2]/95 backdrop-blur-sm border border-[#7B1E13]/35 shadow-lg rounded-md px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-[#3D1425] font-medium">
          Ready to apply your Website Settings live?
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={saving}
            onClick={() => setDraft(siteContent)}
            className="px-3.5 py-2 text-xs font-medium bg-white text-[#3D1425] border border-[#7B1E13]/30 hover:bg-[#F3EAD7] rounded-md cursor-pointer"
          >
            Reset Changes
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-semibold bg-[#641E32] text-[#F8F3E9] hover:bg-[#3D1425] disabled:opacity-60 rounded-md cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            {saving ? 'Publishing...' : 'Save & Publish Live'}
          </button>
        </div>
      </div>
    </form>
  );
}

function Field({
  label,
  value,
  onChange,
  type = 'text',
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: 'text' | 'textarea';
}) {
  return (
    <div>
      <label className="block text-xs font-semibold text-[#3D1425] mb-1.5">{label}</label>
      {type === 'textarea' ? (
        <textarea
          rows={3}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full px-3 py-2 text-sm bg-white text-[#202020] placeholder:text-[#5A4A42]/70 border border-[#7B1E13]/35 rounded-md focus:outline-none focus:border-[#641E32]"
        />
      ) : (
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full px-3 py-2 text-sm bg-white text-[#202020] placeholder:text-[#5A4A42]/70 border border-[#7B1E13]/35 rounded-md focus:outline-none focus:border-[#641E32]"
        />
      )}
    </div>
  );
}
