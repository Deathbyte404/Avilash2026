import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Search, X, ArrowRight } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { RULEBOOK_CHAPTERS } from '../data/rulebookData';
import type { PageRoute } from '../types';

interface SearchResult {
  title: string;
  subtitle: string;
  category: string;
  route: PageRoute;
  department?: string;
}

export function SearchModal() {
  const { searchOpen, setSearchOpen, navigate, departments, events, articles, notices, achievements, officialThings, videos, simulatorSongs, lang } = useApp();
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!searchOpen || typeof document === 'undefined') return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSearchOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [searchOpen, setSearchOpen]);

  const results = useMemo<SearchResult[]>(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const items: SearchResult[] = [];

    departments.forEach((d) => {
      if (
        d.nameEn.toLowerCase().includes(q) ||
        d.nameBn.includes(q) ||
        d.shortDescEn.toLowerCase().includes(q) ||
        d.shortDescBn.includes(q)
      ) {
        items.push({
          title: lang === 'bn' ? d.nameBn : d.nameEn,
          subtitle: lang === 'bn' ? d.shortDescBn : d.shortDescEn,
          category: lang === 'bn' ? 'বিভাগ' : 'Department',
          route: '/departments',
          department: d.id,
        });
      }
    });

    events.forEach((ev) => {
      if (
        ev.titleEn.toLowerCase().includes(q) ||
        ev.titleBn.includes(q) ||
        ev.descriptionEn.toLowerCase().includes(q) ||
        ev.category.toLowerCase().includes(q)
      ) {
        items.push({
          title: lang === 'bn' ? ev.titleBn : ev.titleEn,
          subtitle: ev.dateLabel,
          category: lang === 'bn' ? 'অনুষ্ঠান' : 'Event',
          route: '/events',
        });
      }
    });

    articles.forEach((art) => {
      if (
        art.titleEn.toLowerCase().includes(q) ||
        art.titleBn.includes(q) ||
        art.summaryEn.toLowerCase().includes(q) ||
        art.contentEn.toLowerCase().includes(q) ||
        art.category.toLowerCase().includes(q)
      ) {
        items.push({
          title: lang === 'bn' ? art.titleBn : art.titleEn,
          subtitle: `${art.category} · ${art.dateLabel}`,
          category: lang === 'bn' ? 'প্রবন্ধ' : 'Article',
          route: '/articles',
        });
      }
    });

    notices.forEach((n) => {
      if (
        n.titleEn.toLowerCase().includes(q) ||
        n.titleBn.includes(q) ||
        n.bodyEn.toLowerCase().includes(q)
      ) {
        items.push({
          title: lang === 'bn' ? n.titleBn : n.titleEn,
          subtitle: n.category,
          category: lang === 'bn' ? 'নোটিশ' : 'Notice',
          route: '/notices',
        });
      }
    });

    achievements.forEach((a) => {
      if (
        a.titleEn.toLowerCase().includes(q) ||
        a.titleBn.includes(q) ||
        a.descriptionEn.toLowerCase().includes(q)
      ) {
        items.push({
          title: lang === 'bn' ? a.titleBn : a.titleEn,
          subtitle: a.dateLabel,
          category: lang === 'bn' ? 'অর্জন' : 'Achievement',
          route: '/achievements',
        });
      }
    });

    officialThings.forEach((item) => {
      if (
        item.titleEn.toLowerCase().includes(q) ||
        item.titleBn.includes(q) ||
        item.descriptionEn.toLowerCase().includes(q) ||
        (item.lyricsOrContentEn || '').toLowerCase().includes(q) ||
        (item.lyricsOrContentBn || '').includes(q) ||
        item.category.toLowerCase().includes(q)
      ) {
        items.push({
          title: lang === 'bn' ? item.titleBn : item.titleEn,
          subtitle: `${item.category} · ${item.dateLabel}`,
          category: lang === 'bn' ? 'অফিসিয়াল' : 'Official Things',
          route: '/official-things',
        });
      }
    });

    videos.forEach((vid) => {
      if (
        vid.titleEn.toLowerCase().includes(q) ||
        vid.titleBn.includes(q) ||
        vid.descriptionEn.toLowerCase().includes(q) ||
        vid.category.toLowerCase().includes(q)
      ) {
        items.push({
          title: lang === 'bn' ? vid.titleBn : vid.titleEn,
          subtitle: vid.category,
          category: lang === 'bn' ? 'ভিডিও' : 'Video',
          route: '/videos',
        });
      }
    });

    if (
      'simulator'.includes(q) ||
      'harmonium'.includes(q) ||
      'সিমুলেটর'.includes(q) ||
      'হারমোনিয়াম'.includes(q) ||
      'sargam'.includes(q) ||
      'স্বরলিপি'.includes(q)
    ) {
      items.push({
        title: lang === 'bn' ? 'অভিলাষ সিমুলেটর (হারমোনিয়াম)' : 'AVILASH Simulator (Harmonium)',
        subtitle: lang === 'bn' ? 'ভার্চুয়াল হারমোনিয়াম ও স্বরলিপি অনুশীলন' : 'Interactive virtual harmonium & Sargam practice',
        category: lang === 'bn' ? 'সিমুলেটর' : 'Simulator',
        route: '/simulator',
      });
    }

    simulatorSongs.forEach((song) => {
      if (
        song.titleEn.toLowerCase().includes(q) ||
        song.titleBn.includes(q) ||
        song.composerEn.toLowerCase().includes(q) ||
        song.composerBn.includes(q) ||
        song.ragaLabel.toLowerCase().includes(q)
      ) {
        items.push({
          title: lang === 'bn' ? song.titleBn : song.titleEn,
          subtitle: `${lang === 'bn' ? song.composerBn : song.composerEn} · ${song.ragaLabel}`,
          category: lang === 'bn' ? 'সিমুলেটর গান' : 'Simulator Song',
          route: '/simulator',
        });
      }
    });

    RULEBOOK_CHAPTERS.forEach((ch) => {
      ch.rules.forEach((r) => {
        if (r.textBn.includes(q) || r.textEn.toLowerCase().includes(q)) {
          items.push({
            title: `${lang === 'bn' ? 'নিয়ম' : 'Rule'} ${lang === 'bn' ? r.numBn : r.numEn} · ${lang === 'bn' ? ch.chapterBn : ch.chapterEn}`,
            subtitle: (lang === 'bn' ? r.textBn : r.textEn).slice(0, 110) + '...',
            category: lang === 'bn' ? 'রুলবুক' : 'Rulebook',
            route: '/rulebook',
          });
        }
      });
    });

    return items.slice(0, 14);
  }, [query, departments, events, articles, notices, achievements, officialThings, videos, simulatorSongs, lang]);

  if (!searchOpen || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="app-modal-backdrop fixed inset-0 z-[1000] bg-[#1E0A12]/70 backdrop-blur-[2px] flex items-start justify-center pt-16 sm:pt-20 px-3 sm:px-4"
      role="dialog"
      aria-modal="true"
      aria-label="Search Avilash"
      onClick={(e) => {
        if (e.target === e.currentTarget) setSearchOpen(false);
      }}
    >
      <div className="w-full max-w-2xl max-h-[calc(100dvh-88px)] flex flex-col bg-[#FCF9F2] border border-[#7B1E13]/45 shadow-2xl rounded-lg overflow-hidden">
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[#7B1E13]/20 bg-[#F8F3E9]">
          <Search className="w-5 h-5 text-[#641E32] shrink-0" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              lang === 'bn'
                ? 'বিভাগ, অনুষ্ঠান, নোটিশ বা রুলবুক খুঁজুন...'
                : 'Search departments, events, notices, or rulebook...'
            }
            className="w-full bg-transparent text-sm sm:text-base text-[#202020] placeholder:text-[#5A4A42]/70 focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setSearchOpen(false)}
            className="p-1.5 text-[#3D1425] hover:bg-[#641E32]/10 rounded-md cursor-pointer"
            aria-label="Close search"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-3">
          {!query.trim() ? (
            <p className="text-xs text-[#5A4A42] py-8 text-center">
              {lang === 'bn'
                ? 'যেকোনো বাংলা বা ইংরেজি শব্দ লিখে খুঁজুন (যেমন: নাটক, সংগীত, রুলবুক, অডিশন)।'
                : 'Type a keyword in English or Bengali (e.g., Theatre, Music, Audition, Rulebook).'}
            </p>
          ) : results.length === 0 ? (
            <p className="text-sm text-[#5A4A42] py-8 text-center">
              {lang === 'bn' ? 'কোনো ফলাফল পাওয়া যায়নি।' : 'No matching entries found.'}
            </p>
          ) : (
            <div className="divide-y divide-[#7B1E13]/15">
              {results.map((item, i) => (
                <button
                  key={`${item.route}-${i}`}
                  type="button"
                  onClick={() => {
                    navigate(item.route, item.department ? { department: item.department } : undefined);
                    setQuery('');
                  }}
                  className="w-full text-left px-3 py-3 hover:bg-[#F3EAD7] flex items-center justify-between gap-3 transition-colors rounded cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="text-xs text-[#7B1E13] mb-0.5">{item.category}</p>
                    <p className="text-sm font-semibold text-[#202020] truncate">{item.title}</p>
                    <p className="text-xs text-[#5A4A42] truncate">{item.subtitle}</p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[#641E32] shrink-0" />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
