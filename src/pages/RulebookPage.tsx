import React, { useMemo, useState } from 'react';
import { Download, Search } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  RULEBOOK_CHAPTERS,
  RULEBOOK_INTRO,
  RULEBOOK_PDF_URL,
  RULEBOOK_PLEDGE,
} from '../data/rulebookData';
import {
  PageHeroBanner,
  RulebookChapterHeader,
  RulebookDivider,
} from '../components/HeritageOrnament';

export function RulebookPage() {
  const { lang } = useApp();
  const [selectedChapter, setSelectedChapter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredChapters = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return RULEBOOK_CHAPTERS.filter((ch) => selectedChapter === 'all' || ch.id === selectedChapter)
      .map((ch) => ({
        ...ch,
        rules: ch.rules.filter(
          (r) => !q || r.textBn.includes(q) || r.textEn.toLowerCase().includes(q)
        ),
      }))
      .filter((ch) => ch.rules.length > 0);
  }, [selectedChapter, searchQuery]);

  return (
    <div className="relative z-10">
      <PageHeroBanner
        kicker={lang === 'bn' ? 'অফিসিয়াল দলিল' : 'Official Constitution & Guidelines'}
        title={lang === 'bn' ? RULEBOOK_INTRO.titleBn : RULEBOOK_INTRO.titleEn}
        subtitle={lang === 'bn' ? RULEBOOK_INTRO.subtitleBn : RULEBOOK_INTRO.subtitleEn}
      />

      <div className="max-w-5xl mx-auto px-5 sm:px-8 py-14 space-y-10">
        {/* Rulebook Cover Box mirroring the uploaded PDF Page 1 */}
        <section className="bg-[#FCF9F2]/95 rulebook-outer-frame p-8 sm:p-10 text-center rounded-sm">
          <p className="text-xl sm:text-3xl font-bengali-serif font-bold text-[#7B1E13] mb-2">
            {RULEBOOK_INTRO.titleBn}
          </p>
          <p className="text-sm sm:text-base font-bengali-sans text-[#3D1425] font-medium">
            {RULEBOOK_INTRO.subtitleBn}
          </p>
          <p className="mt-2 text-xs sm:text-sm text-[#7B1E13]">
            {lang === 'bn' ? RULEBOOK_INTRO.mottoBn : RULEBOOK_INTRO.mottoEn}
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <a
              href={RULEBOOK_PDF_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold bg-[#641E32] text-[#F8F3E9] hover:bg-[#3D1425] rounded-md transition-colors"
            >
              <Download className="w-4 h-4" />
              {lang === 'bn' ? 'মূল রুলবুক PDF ডাউনলোড করুন' : 'Open Original Rulebook PDF'}
            </a>
          </div>
        </section>

        {/* Search & Chapter Filter */}
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#7B1E13] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                lang === 'bn' ? 'নিয়ম অনুসন্ধান করুন...' : 'Search rules in English or Bengali...'
              }
              className="w-full pl-9 pr-3 py-2 text-sm bg-[#FCF9F2] border border-[#7B1E13]/30 rounded-md focus:outline-none focus:border-[#641E32]"
            />
          </div>
          <select
            value={selectedChapter}
            onChange={(e) => setSelectedChapter(e.target.value)}
            aria-label="Filter by chapter"
            className="px-3 py-2 text-sm bg-[#FCF9F2] border border-[#7B1E13]/30 rounded-md text-[#3D1425] focus:outline-none focus:border-[#641E32]"
          >
            <option value="all">
              {lang === 'bn' ? 'সকল অধ্যায় (০–১১)' : 'All Chapters (0–11)'}
            </option>
            {RULEBOOK_CHAPTERS.map((ch) => (
              <option key={ch.id} value={ch.id}>
                {lang === 'bn' ? ch.chapterBn : ch.chapterEn}
              </option>
            ))}
          </select>
        </div>

        {/* Chapters */}
        <div className="space-y-8">
          {filteredChapters.length === 0 ? (
            <p className="text-center text-sm text-[#5A4A42] py-10 bg-[#FCF9F2] border border-[#7B1E13]/20 rounded-sm">
              {lang === 'bn' ? 'কোনো নিয়ম খুঁজে পাওয়া যায়নি।' : 'No matching rules found.'}
            </p>
          ) : (
            filteredChapters.map((ch) => (
              <section
                key={ch.id}
                className="bg-[#FCF9F2]/95 border border-[#7B1E13]/30 rounded-sm overflow-hidden"
              >
                <RulebookChapterHeader
                  title={lang === 'bn' ? ch.chapterBn : ch.chapterEn}
                  meta={ch.rangeBn}
                />
                <ul className="divide-y divide-[#7B1E13]/15 px-5 sm:px-7 py-2">
                  {ch.rules.map((r) => (
                    <li key={`${ch.id}-${r.numEn}`} className="py-3.5 flex items-start gap-3">
                      <span
                        className="w-6 h-6 rounded-full bg-[#C6A15B]/20 border border-[#C6A15B] text-[#7B1E13] text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5 tabular-nums"
                        aria-hidden="true"
                      >
                        {lang === 'bn' ? r.numBn : r.numEn}
                      </span>
                      <div className="text-sm sm:text-base text-[#202020] leading-[1.75]">
                        <p className={lang === 'bn' ? 'font-bengali-sans' : ''}>
                          {lang === 'bn' ? r.textBn : r.textEn}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            ))
          )}
        </div>

        <RulebookDivider />

        {/* Core Pledge mirroring PDF Page 4 */}
        <section className="bg-[#FCF9F2]/95 rulebook-outer-frame p-8 sm:p-10 text-center rounded-sm">
          <p className="text-sm sm:text-base font-bengali-serif font-semibold text-[#7B1E13] mb-3">
            {lang === 'bn' ? RULEBOOK_PLEDGE.titleBn : RULEBOOK_PLEDGE.titleEn}
          </p>
          <blockquote className="text-xl sm:text-2xl font-bengali-serif font-semibold text-[#641E32] max-w-2xl mx-auto leading-relaxed">
            {lang === 'bn' ? RULEBOOK_PLEDGE.quoteBn : RULEBOOK_PLEDGE.quoteEn}
          </blockquote>
          <p className="mt-4 text-xs sm:text-sm text-[#7B1E13]">
            {lang === 'bn' ? RULEBOOK_PLEDGE.pillarsBn : RULEBOOK_PLEDGE.pillarsEn}
          </p>
        </section>
      </div>
    </div>
  );
}
