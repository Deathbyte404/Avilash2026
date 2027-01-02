import React, { useState } from 'react';
import {
  Award,
  ExternalLink,
  FileText,
  Mail,
  MapPin,
  Phone,
  Pin,
  Send,
  UserCircle2,
  CheckCircle2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { submitContactMessage } from '../lib/firestoreService';
import { formatErrorForUser, isValidEmail } from '../utils/validation';
import {
  PageHeroBanner,
  RulebookChapterHeader,
  SafeImage,
} from '../components/HeritageOrnament';
import { mergeDisplayImages } from '../utils/imageUrls';
import { MediaVideoSection } from '../components/MediaVideoSection';
import { TeamMemberModal } from '../components/TeamMemberModal';
import { AppModal } from '../components/ui/AppModal';
import type { AchievementItem, NoticeCategory, TeamGroup } from '../types';

export function TeamPage() {
  const { lang, team } = useApp();
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);

  // Derive live record from `team` so Admin Panel updates appear automatically even if open.
  const selectedMember = selectedMemberId
    ? team.find((m) => m.id === selectedMemberId) ?? null
    : null;

  const sections: { key: TeamGroup; titleEn: string; titleBn: string }[] = [
    { key: 'Authority', titleEn: 'School Authority', titleBn: 'বিদ্যালয় কর্তৃপক্ষ' },
    { key: 'Advisors', titleEn: 'Faculty Advisors & Cultural Guidance', titleBn: 'শিক্ষক উপদেষ্টা ও দিকনির্দেশনা' },
    { key: 'Leadership', titleEn: 'Executive Leadership', titleBn: 'পরিচালনা পর্ষদ' },
    { key: 'Coordinators', titleEn: 'Department Coordinators', titleBn: 'বিভাগীয় সমন্বয়কারী' },
    { key: 'Executive', titleEn: 'Executive Members', titleBn: 'কার্যনির্বাহী সদস্যবৃন্দ' },
  ];

  return (
    <div className="relative z-10">
      <PageHeroBanner
        kicker={lang === 'bn' ? 'আমাদের দল' : 'Our Team'}
        title={lang === 'bn' ? 'নেতৃত্ব ও পরামর্শক পরিষদ' : 'Leadership & Advisors'}
        subtitle={
          lang === 'bn'
            ? 'অভিলাষের কর্তৃপক্ষ, শিক্ষক উপদেষ্টা, পরিচালনা পর্ষদ ও বিভাগীয় সমন্বয়কারীবৃন্দ।'
            : 'School authority, faculty advisors, executive leadership, and coordinators of Avilash.'
        }
      />

      <div className="max-w-6xl mx-auto px-5 sm:px-8 py-14 space-y-12">
        {team.length === 0 ? (
          <div className="max-w-xl mx-auto text-center bg-[#FCF9F2]/95 border border-[#7B1E13]/25 p-10 rounded-sm">
            <p className="font-serif-display text-lg text-[#3D1425] mb-1">
              {lang === 'bn' ? 'কোনো সদস্য প্রোফাইল প্রকাশিত নেই' : 'No team profiles published yet'}
            </p>
            <p className="text-xs text-[#5A4A42]">
              {lang === 'bn'
                ? 'অ্যাডমিন প্যানেল থেকে যাচাইকৃত সদস্যদের তথ্য প্রকাশ করলে এখানে দেখাবে।'
                : 'Verified leadership and committee profiles added from the Admin Panel will appear here.'}
            </p>
          </div>
        ) : null}
        {sections.map((sec) => {
          const members = team.filter((m) => m.group === sec.key);
          if (members.length === 0) return null;
          return (
            <section
              key={sec.key}
              className="bg-[#FCF9F2]/95 border border-[#7B1E13]/25 rounded-sm overflow-hidden"
            >
              <RulebookChapterHeader
                title={lang === 'bn' ? sec.titleBn : sec.titleEn}
              />
              <div className="p-6 sm:p-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {members.map((m) => (
                  <article
                    key={m.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => setSelectedMemberId(m.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedMemberId(m.id);
                      }
                    }}
                    aria-label={`${lang === 'bn' ? 'প্রোফাইল দেখুন:' : 'View profile:'} ${lang === 'bn' ? m.nameBn || m.nameEn : m.nameEn || m.nameBn}`}
                    className="group border border-[#7B1E13]/20 hover:border-[#641E32] hover:shadow-md bg-[#F8F3E9]/70 hover:bg-[#FCF9F2] p-5 rounded-sm flex flex-col cursor-pointer transition-all focus-visible:ring-2 focus-visible:ring-[#C6A15B]"
                  >
                    <div className="flex items-center gap-3.5 mb-4">
                      {m.photoUrl ? (
                        <SafeImage
                          src={m.photoUrl}
                          alt={m.nameEn}
                          className="w-14 h-14 rounded-full object-cover object-top border border-[#C6A15B]/60 group-hover:border-[#641E32] shrink-0 transition-colors"
                          fallbackTitle={m.roleEn}
                        />
                      ) : (
                        <div className="w-14 h-14 rounded-full bg-[#641E32]/10 border border-[#7B1E13]/25 group-hover:border-[#641E32] flex items-center justify-center shrink-0 transition-colors">
                          <UserCircle2 className="w-8 h-8 text-[#641E32]/65" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-[#7B1E13]">
                          {lang === 'bn' ? m.roleBn : m.roleEn}
                        </p>
                        <h3 className="text-sm font-serif-display font-semibold text-[#202020] group-hover:text-[#641E32] leading-snug transition-colors">
                          {lang === 'bn' ? m.nameBn : m.nameEn}
                        </h3>
                      </div>
                    </div>
                    {m.department ? (
                      <p className="text-xs text-[#5A4A42] mb-2">{m.department}</p>
                    ) : null}
                    <p className="text-xs text-[#4A3B35] leading-relaxed line-clamp-3 flex-1">
                      {lang === 'bn' ? m.bioBn : m.bioEn}
                    </p>
                    {(() => {
                      const extra = mergeDisplayImages(m.photoUrl, m.images).slice(
                        m.photoUrl ? 1 : 0
                      );
                      if (extra.length === 0) return null;
                      return (
                        <div className="mt-3 pt-3 border-t border-[#7B1E13]/15 grid grid-cols-3 gap-1.5">
                          {extra.slice(0, 3).map((img, i) => (
                            <figure
                              key={`${m.id}-extra-${i}`}
                              className="aspect-square overflow-hidden rounded-sm border border-[#7B1E13]/20 bg-[#3D1425]"
                              title={img.caption || `${m.nameEn} photo ${i + 1}`}
                            >
                              <SafeImage
                                src={img.url}
                                alt={img.caption || `${m.nameEn} photo ${i + 1}`}
                                className="w-full h-full object-cover"
                                fallbackTitle=""
                              />
                            </figure>
                          ))}
                        </div>
                      );
                    })()}
                    <p className="mt-3.5 pt-2.5 border-t border-[#7B1E13]/12 text-[11px] font-semibold text-[#641E32] group-hover:underline underline-offset-4">
                      {lang === 'bn' ? 'বিস্তারিত প্রোফাইল দেখুন →' : 'View Full Profile →'}
                    </p>
                  </article>
                ))}
              </div>
            </section>
          );
        })}
      </div>

      <TeamMemberModal
        member={selectedMember}
        lang={lang}
        onClose={() => setSelectedMemberId(null)}
      />
    </div>
  );
}

export function AchievementsPage() {
  const { lang, achievements } = useApp();
  const [selectedAchievementId, setSelectedAchievementId] = useState<string | null>(null);
  const selectedAchievement: AchievementItem | null = selectedAchievementId
    ? achievements.find((a) => a.id === selectedAchievementId) ?? null
    : null;

  return (
    <div className="relative z-10">
      <PageHeroBanner
        kicker={lang === 'bn' ? 'গৌরব ও স্বীকৃতি' : 'Achievements'}
        title={lang === 'bn' ? 'অর্জন ও সম্মাননা' : 'Awards & Recognitions'}
        subtitle={
          lang === 'bn'
            ? 'এখানে কেবল যাচাইকৃত পুরস্কার, প্রতিযোগিতা ও বিশেষ স্বীকৃতি প্রকাশ করা হয়।'
            : 'Only verified awards, competitions, and cultural recognitions are published here.'
        }
      />

      <div className="max-w-6xl mx-auto px-5 sm:px-8 py-14">
        {achievements.length === 0 ? (
          <div className="max-w-xl mx-auto text-center bg-[#FCF9F2]/95 border border-[#7B1E13]/25 p-10 rounded-sm">
            <Award className="w-8 h-8 text-[#C6A15B] mx-auto mb-3" />
            <p className="font-serif-display text-lg text-[#3D1425] mb-1">
              {lang === 'bn' ? 'কোনো অর্জন এখনো প্রকাশিত হয়নি' : 'No achievements published yet'}
            </p>
            <p className="text-xs text-[#5A4A42]">
              {lang === 'bn'
                ? 'অ্যাডমিন প্যানেল থেকে যাচাইকৃত পুরস্কার ও স্বীকৃতি যুক্ত করলে এখানে দেখাবে।'
                : 'Verified awards and recognitions added from the Admin Panel will appear here.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {achievements.map((ach) => (
              <article
                key={ach.id}
                role="button"
                tabIndex={0}
                onClick={() => setSelectedAchievementId(ach.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedAchievementId(ach.id);
                  }
                }}
                className="group bg-[#FCF9F2]/95 border border-[#7B1E13]/25 hover:border-[#641E32] hover:shadow-md rounded-sm overflow-hidden flex flex-col cursor-pointer transition-all"
              >
                <div className="aspect-[16/10] bg-[#3D1425] overflow-hidden">
                  <SafeImage
                    src={ach.imageUrl}
                    alt={ach.titleEn}
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                    fallbackTitle={ach.titleEn}
                  />
                </div>
                <div className="p-5 flex-1 flex flex-col">
                  <div className="flex items-center gap-2 text-xs text-[#7B1E13] mb-2">
                    <Award className="w-4 h-4 text-[#C6A15B]" />
                    <span>{ach.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{ach.dateLabel}</span>
                  </div>
                  <h2 className="text-lg font-serif-display font-semibold text-[#202020] group-hover:text-[#641E32] transition-colors mb-2 leading-snug">
                    {lang === 'bn' ? ach.titleBn : ach.titleEn}
                  </h2>
                  <p className="text-sm text-[#4A3B35] leading-relaxed line-clamp-3 flex-1">
                    {lang === 'bn' ? ach.descriptionBn : ach.descriptionEn}
                  </p>
                  <p className="mt-4 pt-3 border-t border-[#7B1E13]/15 text-xs font-semibold text-[#641E32] group-hover:underline underline-offset-4">
                    {lang === 'bn' ? 'বিস্তারিত দেখুন →' : 'View Full Details →'}
                  </p>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      <AppModal
        open={Boolean(selectedAchievement)}
        onClose={() => setSelectedAchievementId(null)}
        size="lg"
        headerVariant="maroon"
        subtitle={
          selectedAchievement
            ? `${selectedAchievement.category} · ${selectedAchievement.dateLabel}`
            : undefined
        }
        title={
          selectedAchievement
            ? lang === 'bn'
              ? selectedAchievement.titleBn
              : selectedAchievement.titleEn
            : ''
        }
        footer={
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setSelectedAchievementId(null)}
              className="px-5 py-2 text-xs font-semibold bg-[#641E32] text-[#F8F3E9] hover:bg-[#3D1425] rounded-md cursor-pointer"
            >
              {lang === 'bn' ? 'বন্ধ করুন' : 'Close'}
            </button>
          </div>
        }
      >
        {selectedAchievement ? (
          <div className="space-y-5">
            {selectedAchievement.imageUrl ? (
              <div className="overflow-hidden rounded-sm border border-[#7B1E13]/25 bg-[#3D1425]">
                <SafeImage
                  src={selectedAchievement.imageUrl}
                  alt={selectedAchievement.titleEn}
                  className="w-full max-h-[380px] object-contain bg-[#260B15]"
                  fallbackTitle={selectedAchievement.titleEn}
                />
              </div>
            ) : null}

            <div className="space-y-3 text-sm sm:text-base text-[#2D2420] leading-[1.85] whitespace-pre-line">
              <p>
                {lang === 'bn'
                  ? selectedAchievement.fullDetailsBn || selectedAchievement.descriptionBn
                  : selectedAchievement.fullDetailsEn || selectedAchievement.descriptionEn}
              </p>
            </div>

            {(() => {
              const extra = mergeDisplayImages(
                selectedAchievement.imageUrl,
                selectedAchievement.images
              ).slice(selectedAchievement.imageUrl ? 1 : 0);
              if (extra.length === 0) return null;
              return (
                <div className="space-y-2 pt-3 border-t border-[#7B1E13]/15">
                  <p className="text-xs font-semibold text-[#7B1E13] uppercase tracking-wider">
                    {lang === 'bn' ? 'সংযুক্ত ছবি ও সনদপত্র' : 'Related Photos & Certificates'}
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {extra.map((img, i) => (
                      <figure
                        key={`${selectedAchievement.id}-extra-${i}`}
                        className="overflow-hidden rounded-sm border border-[#7B1E13]/20 bg-[#FCF9F2]"
                        title={img.caption || `${selectedAchievement.titleEn} photo ${i + 1}`}
                      >
                        <div className="aspect-[4/3] bg-[#3D1425]">
                          <SafeImage
                            src={img.url}
                            alt={img.caption || `${selectedAchievement.titleEn} photo ${i + 1}`}
                            className="w-full h-full object-cover"
                            fallbackTitle=""
                          />
                        </div>
                        {img.caption ? (
                          <figcaption className="p-2 text-[11px] text-[#4A3B35]">
                            {img.caption}
                          </figcaption>
                        ) : null}
                      </figure>
                    ))}
                  </div>
                </div>
              );
            })()}

            <MediaVideoSection
              videos={selectedAchievement.videos}
              lang={lang}
              heading={lang === 'bn' ? 'সম্পর্কিত ভিডিও' : 'Achievement Videos'}
              compact
              className="pt-3 border-t border-[#7B1E13]/15"
            />
          </div>
        ) : null}
      </AppModal>
    </div>
  );
}

export function NoticesPage() {
  const { lang, notices } = useApp();
  const [catFilter, setCatFilter] = useState<'All' | NoticeCategory>('All');

  const categories: ('All' | NoticeCategory)[] = [
    'All',
    'Membership',
    'Audition',
    'Event',
    'Rehearsal',
    'Important',
  ];

  const filtered = notices.filter((n) => catFilter === 'All' || n.category === catFilter);

  return (
    <div className="relative z-10">
      <PageHeroBanner
        kicker={lang === 'bn' ? 'বিজ্ঞপ্তি' : 'Notice Board'}
        title={lang === 'bn' ? 'অফিসিয়াল নোটিশ বোর্ড' : 'Announcements & Updates'}
        subtitle={
          lang === 'bn'
            ? 'সদস্যপদ, অডিশন, মহড়া ও অনুষ্ঠানের সর্বশেষ তথ্য।'
            : 'Official announcements regarding membership, auditions, rehearsals, and events.'
        }
      />

      <div className="max-w-5xl mx-auto px-5 sm:px-8 py-14 space-y-8">
        <div className="flex flex-wrap justify-center gap-2">
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCatFilter(c)}
              className={`px-3.5 py-1.5 text-xs sm:text-sm font-medium rounded-md border transition-colors cursor-pointer ${
                catFilter === c
                  ? 'bg-[#641E32] text-[#F8F3E9] border-[#641E32]'
                  : 'bg-[#FCF9F2] text-[#3D1425] border-[#7B1E13]/25 hover:border-[#641E32]'
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        <div className="space-y-5">
          {filtered.length === 0 ? (
            <p className="text-center text-sm text-[#5A4A42] py-10 bg-[#FCF9F2] border border-[#7B1E13]/20 rounded-sm">
              {lang === 'bn' ? 'কোনো নোটিশ পাওয়া যায়নি।' : 'No notices available in this category.'}
            </p>
          ) : (
            filtered.map((n) => (
              <article
                key={n.id}
                className="bg-[#FCF9F2]/95 border border-[#7B1E13]/25 rounded-sm overflow-hidden"
              >
                <div className="px-6 py-3 bg-[#F3EAD7] border-b border-[#7B1E13]/15 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs text-[#7B1E13] font-medium">
                    {n.pinned ? <Pin className="w-3.5 h-3.5 text-[#641E32]" /> : null}
                    <span>{n.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{n.dateLabel}</span>
                  </div>
                </div>
                <div className="p-6">
                  <h2 className="text-lg sm:text-xl font-serif-display font-semibold text-[#202020] mb-2">
                    {lang === 'bn' ? n.titleBn : n.titleEn}
                  </h2>
                  <p className="text-sm text-[#4A3B35] leading-relaxed whitespace-pre-line">
                    {lang === 'bn' ? n.bodyBn : n.bodyEn}
                  </p>
                  {n.attachmentUrl ? (
                    <a
                      href={n.attachmentUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-4 inline-flex items-center gap-2 text-xs font-semibold text-[#641E32] hover:underline underline-offset-4"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      {n.attachmentLabel || 'View Attachment'}
                    </a>
                  ) : null}
                  <MediaVideoSection
                    videos={n.videos}
                    lang={lang}
                    heading={lang === 'bn' ? 'সংযুক্ত ভিডিও' : 'Related Videos'}
                    compact
                    className="mt-4 pt-4 border-t border-[#7B1E13]/15"
                  />
                </div>
              </article>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export function ContactPage() {
  const { lang, siteContent } = useApp();
  const [senderName, setSenderName] = useState('');
  const [senderEmail, setSenderEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (senderName.trim().length < 2) {
      setError(lang === 'bn' ? 'আপনার নাম লিখুন।' : 'Please enter your name.');
      return;
    }
    if (!senderEmail.trim() || !isValidEmail(senderEmail)) {
      setError(lang === 'bn' ? 'সঠিক ইমেইল ঠিকানা লিখুন।' : 'Please enter a valid email address.');
      return;
    }
    if (subject.trim().length < 2) {
      setError(lang === 'bn' ? 'বিষয় লিখুন।' : 'Please enter a subject.');
      return;
    }
    if (message.trim().length < 5) {
      setError(lang === 'bn' ? 'আপনার বার্তা লিখুন।' : 'Please enter your message.');
      return;
    }

    setSubmitting(true);
    try {
      await submitContactMessage({ senderName, senderEmail, subject, message });
      setSent(true);
      setSenderName('');
      setSenderEmail('');
      setSubject('');
      setMessage('');
    } catch (err) {
      setError(formatErrorForUser(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative z-10">
      <PageHeroBanner
        kicker={lang === 'bn' ? 'যোগাযোগ' : 'Contact Us'}
        title={lang === 'bn' ? 'অভিলাষের সাথে যোগাযোগ করুন' : 'Get in Touch'}
        subtitle={
          lang === 'bn'
            ? 'দিনাজপুর জিলা স্কুল, দিনাজপুর, বাংলাদেশ।'
            : 'Dinajpur Zilla School, Dinajpur, Bangladesh.'
        }
      />

      <div className="max-w-6xl mx-auto px-5 sm:px-8 py-14 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* School Info & Map Card */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-[#FCF9F2]/95 border border-[#7B1E13]/25 rounded-sm overflow-hidden">
            <RulebookChapterHeader
              title={lang === 'bn' ? 'ঠিকানা ও তথ্য' : 'Official Information'}
            />
            <div className="p-6 space-y-4 text-sm text-[#3D1425]">
              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-[#C6A15B] shrink-0 mt-1" />
                <div>
                  <p className="font-semibold">Dinajpur Zilla School</p>
                  <p className="text-xs text-[#5A4A42]">
                    {lang === 'bn' ? siteContent.addressBn : siteContent.addressEn}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Mail className="w-4 h-4 text-[#C6A15B] shrink-0 mt-1" />
                <div>
                  <p className="font-semibold">{lang === 'bn' ? 'অফিসিয়াল ইমেইল' : 'Official Email'}</p>
                  <p className="text-xs text-[#5A4A42]">
                    {siteContent.officialEmail || 'Configurable via Admin Panel → Settings'}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Phone className="w-4 h-4 text-[#C6A15B] shrink-0 mt-1" />
                <div>
                  <p className="font-semibold">{lang === 'bn' ? 'যোগাযোগ নম্বর' : 'Contact Number'}</p>
                  <p className="text-xs text-[#5A4A42]">
                    {siteContent.officialPhone || 'Configurable via Admin Panel → Settings'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-[#FCF9F2]/95 border border-[#7B1E13]/25 p-6 rounded-sm">
            <h3 className="font-serif-display font-semibold text-[#3D1425] mb-2">
              {lang === 'bn' ? 'মানচিত্রে অবস্থান' : 'Campus Location'}
            </h3>
            <p className="text-xs text-[#5A4A42] mb-4 leading-relaxed">
              Dinajpur Zilla School, Dinajpur Sadar, Rangpur Division, Bangladesh.
            </p>
            <div className="aspect-[16/9] bg-[#F3EAD7] border border-[#7B1E13]/20 rounded-sm flex flex-col items-center justify-center p-4 text-center">
              <MapPin className="w-8 h-8 text-[#641E32] mb-2" />
              <p className="text-sm font-serif-display font-semibold text-[#3D1425]">
                Dinajpur Zilla School
              </p>
              <a
                href="https://www.google.com/maps/search/?api=1&query=Dinajpur+Zilla+School,+Dinajpur,+Bangladesh"
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#641E32] text-[#F8F3E9] hover:bg-[#3D1425] rounded-md transition-colors"
              >
                Open in Google Maps
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>

        {/* Contact Form */}
        <div className="lg:col-span-7 bg-[#FCF9F2]/95 border border-[#7B1E13]/25 rounded-sm overflow-hidden">
          <RulebookChapterHeader
            title={lang === 'bn' ? 'বার্তা পাঠান' : 'Send a Message'}
          />
          <div className="p-6 sm:p-8">
            {sent ? (
              <div className="text-center py-8 space-y-3">
                <CheckCircle2 className="w-10 h-10 text-[#641E32] mx-auto" />
                <h3 className="text-xl font-serif-display font-semibold text-[#3D1425]">
                  {lang === 'bn' ? 'বার্তাটি সফলভাবে পাঠানো হয়েছে' : 'Message Received'}
                </h3>
                <p className="text-sm text-[#5A4A42]">
                  {lang === 'bn'
                    ? 'আপনার বার্তাটি সংরক্ষিত হয়েছে। সংশ্লিষ্ট দায়িত্বশীল ব্যক্তি শীঘ্রই যোগাযোগ করবেন।'
                    : 'Your inquiry has been saved securely for review by Avilash administrators.'}
                </p>
                <button
                  type="button"
                  onClick={() => setSent(false)}
                  className="mt-2 px-5 py-2 text-xs font-semibold bg-[#641E32] text-[#F8F3E9] rounded-md cursor-pointer"
                >
                  {lang === 'bn' ? 'আরেকটি বার্তা পাঠান' : 'Send Another Message'}
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                {error ? (
                  <p className="text-xs text-[#7B1E13] bg-[#7B1E13]/10 border border-[#7B1E13]/30 px-3.5 py-2.5 rounded-md">
                    {error}
                  </p>
                ) : null}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="contact-name" className="block text-xs font-semibold text-[#3D1425] mb-1.5">
                      {lang === 'bn' ? 'আপনার নাম *' : 'Full Name *'}
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      value={senderName}
                      onChange={(e) => setSenderName(e.target.value)}
                      maxLength={120}
                      required
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#7B1E13]/25 rounded-md focus:outline-none focus:border-[#641E32]"
                    />
                  </div>
                  <div>
                    <label htmlFor="contact-email" className="block text-xs font-semibold text-[#3D1425] mb-1.5">
                      {lang === 'bn' ? 'ইমেইল ঠিকানা *' : 'Email Address *'}
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      value={senderEmail}
                      onChange={(e) => setSenderEmail(e.target.value)}
                      maxLength={180}
                      required
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#7B1E13]/25 rounded-md focus:outline-none focus:border-[#641E32]"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="contact-subject" className="block text-xs font-semibold text-[#3D1425] mb-1.5">
                    {lang === 'bn' ? 'বিষয় *' : 'Subject *'}
                  </label>
                  <input
                    id="contact-subject"
                    type="text"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    maxLength={180}
                    required
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#7B1E13]/25 rounded-md focus:outline-none focus:border-[#641E32]"
                  />
                </div>
                <div>
                  <label htmlFor="contact-message" className="block text-xs font-semibold text-[#3D1425] mb-1.5">
                    {lang === 'bn' ? 'বার্তা *' : 'Message *'}
                  </label>
                  <textarea
                    id="contact-message"
                    rows={5}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    maxLength={2000}
                    required
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#7B1E13]/25 rounded-md focus:outline-none focus:border-[#641E32]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold bg-[#641E32] text-[#F8F3E9] hover:bg-[#3D1425] disabled:opacity-60 rounded-md transition-colors cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  {submitting
                    ? lang === 'bn'
                      ? 'পাঠানো হচ্ছে...'
                      : 'Sending...'
                    : lang === 'bn'
                    ? 'বার্তা পাঠান'
                    : 'Submit Message'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
