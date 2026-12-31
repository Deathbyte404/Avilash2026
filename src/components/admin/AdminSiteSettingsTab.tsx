import React, { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { saveSiteContent } from '../../lib/firestoreService';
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
    const cleaned: SiteContent = {
      ...draft,
      facebookUrl: (draft.facebookUrl || '').trim(),
      instagramUrl: (draft.instagramUrl || '').trim(),
      youtubeUrl: (draft.youtubeUrl || '').trim(),
      officialEmail: (draft.officialEmail || '').trim(),
      officialPhone: (draft.officialPhone || '').trim(),
    };
    if (!isValidSafeUrl(cleaned.facebookUrl) || !isValidSafeUrl(cleaned.instagramUrl) || !isValidSafeUrl(cleaned.youtubeUrl)) {
      onFeedback('Social media URLs must start with https:// or be left blank.', true);
      return;
    }
    setSaving(true);
    try {
      await saveSiteContent(cleaned, uid);
      await onPublished();
      onFeedback('Contact, social links, and club pledge saved and published live.');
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
            Website Settings, Pledge &amp; Contact Info
          </h2>
          <p className="text-xs text-[#5A4A42]">
            Use the dedicated <strong>Home Page</strong> and <strong>About Us</strong> tabs in the sidebar to edit page headings, text, and images.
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

      {/* Core Pledge */}
      <section className="bg-[#FCF9F2] border border-[#7B1E13]/25 p-5 sm:p-6 rounded-sm space-y-4">
        <h3 className="font-serif-display text-base font-semibold text-[#641E32] border-b border-[#7B1E13]/15 pb-2">
          Core Club Pledge
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field label="Core Pledge (বাংলা)" type="textarea" value={draft.pledgeBn} onChange={(v) => setField('pledgeBn', v)} />
          <Field label="Core Pledge (English)" type="textarea" value={draft.pledgeEn} onChange={(v) => setField('pledgeEn', v)} />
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

      {/* Sticky Bottom Action Bar */}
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
