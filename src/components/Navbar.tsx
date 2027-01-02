import React, { useState } from 'react';
import { Menu, Search, X, Globe, ShieldCheck, UserCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { AvilashCircularLogo } from './HeritageOrnament';
import type { PageRoute } from '../types';

const NAV_ITEMS: { route: PageRoute; labelEn: string; labelBn: string }[] = [
  { route: '/', labelEn: 'Home', labelBn: 'হোম' },
  { route: '/about', labelEn: 'About', labelBn: 'পরিচিতি' },
  { route: '/team', labelEn: 'Team', labelBn: 'দল' },
  { route: '/departments', labelEn: 'Departments', labelBn: 'বিভাগসমূহ' },
  { route: '/simulator', labelEn: 'Simulator', labelBn: 'সিমুলেটর' },
  { route: '/gallery', labelEn: 'Gallery', labelBn: 'গ্যালারি' },
  { route: '/notices', labelEn: 'Notices', labelBn: 'নোটিশ' },
  { route: '/official-things', labelEn: 'Official Things', labelBn: 'অফিসিয়াল' },
  { route: '/articles', labelEn: 'Articles', labelBn: 'প্রবন্ধ' },
  { route: '/events', labelEn: 'Events', labelBn: 'অনুষ্ঠান' },
  { route: '/achievements', labelEn: 'Achievements', labelBn: 'অর্জন' },
  { route: '/contact', labelEn: 'Contact', labelBn: 'যোগাযোগ' },
];

export function Navbar() {
  const { lang, toggleLang, route, navigate, setSearchOpen, memberSession } = useApp();
  const isApprovedMember = memberSession?.status === 'approved' && Boolean(memberSession.displayName);
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (to: PageRoute) => {
    navigate(to);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#F8F3E9]/95 backdrop-blur-md border-b border-[#7B1E13]/20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-[72px] flex items-center justify-between gap-4">
        {/* Left: Official Logo + Name */}
        <button
          type="button"
          onClick={() => handleNav('/')}
          className="flex items-center gap-2.5 text-left shrink-0 focus-visible:outline-2 focus-visible:outline-[#C6A15B] cursor-pointer"
          aria-label="Go to Avilash Home"
        >
          <AvilashCircularLogo sizeClass="w-10 h-10 sm:w-11 sm:h-11" alt="Avilash Official Logo" />
          <div className="flex flex-col leading-tight">
            <span className="font-serif-display font-bold text-base sm:text-lg tracking-wide text-[#641E32] whitespace-nowrap">
              Avilash
            </span>
            <span className="font-bengali-serif text-xs text-[#7B1E13] whitespace-nowrap">
              অভিলাষ
            </span>
          </div>
        </button>

        {/* Center: Navigation Links */}
        <nav
          className="hidden xl:flex items-center gap-2.5 2xl:gap-3.5 text-[12px] 2xl:text-[13px] font-medium text-[#3D1425]"
          aria-label="Primary Navigation"
        >
          {NAV_ITEMS.map((item) => {
            const active = route === item.route;
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => handleNav(item.route)}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'text-[#641E32] font-semibold'
                    : 'text-[#3D1425]/80 hover:text-[#641E32]'
                } ${lang === 'bn' ? 'font-bengali-sans text-[13px] 2xl:text-[14px]' : ''}`}
              >
                {lang === 'bn' ? item.labelBn : item.labelEn}
                {active ? (
                  <span
                    className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#C6A15B]"
                    aria-hidden="true"
                  />
                ) : null}
              </button>
            );
          })}
        </nav>

        {/* Right: Utilities & Primary Action */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="p-2 text-[#3D1425] hover:text-[#641E32] hover:bg-[#641E32]/5 rounded-md transition-colors cursor-pointer"
            aria-label="Search site"
          >
            <Search className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={toggleLang}
            className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#3D1425] border border-[#7B1E13]/30 hover:border-[#641E32] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            aria-label={lang === 'en' ? 'Switch language to Bengali' : 'Switch language to English'}
          >
            <Globe className="w-3.5 h-3.5 text-[#7B1E13]" />
            <span>{lang === 'en' ? 'বাংলা' : 'EN'}</span>
          </button>

          <button
            type="button"
            onClick={() => handleNav('/join')}
            title={isApprovedMember ? memberSession!.displayName : undefined}
            className="hidden sm:inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#641E32] text-[#F8F3E9] hover:bg-[#3D1425] border border-[#C6A15B]/50 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isApprovedMember ? (
              <>
                <UserCheck className="w-3.5 h-3.5 text-[#E7CD91] shrink-0" />
                <span className="truncate max-w-[140px]">{memberSession!.displayName}</span>
              </>
            ) : (
              lang === 'bn' ? 'সদস্য হোন' : 'Become a Member'
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="xl:hidden p-2 text-[#3D1425] hover:text-[#641E32] rounded-md transition-colors cursor-pointer"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile / Tablet Drawer */}
      {mobileOpen ? (
        <div className="xl:hidden bg-[#FCF9F2] border-t border-[#7B1E13]/20 shadow-lg">
          <nav
            className="max-w-7xl mx-auto px-5 py-4 flex flex-col gap-1"
            aria-label="Mobile Navigation"
          >
            {NAV_ITEMS.map((item) => {
              const active = route === item.route;
              return (
                <button
                  key={item.route}
                  type="button"
                  onClick={() => handleNav(item.route)}
                  className={`w-full text-left px-3 py-2.5 rounded-md text-sm transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#641E32] text-[#F8F3E9] font-semibold'
                      : 'text-[#3D1425] hover:bg-[#F3EAD7]'
                  } ${lang === 'bn' ? 'font-bengali-sans' : ''}`}
                >
                  {lang === 'bn' ? item.labelBn : item.labelEn}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => handleNav('/videos')}
              className={`w-full text-left px-3 py-2.5 rounded-md text-sm transition-colors cursor-pointer ${
                route === '/videos'
                  ? 'bg-[#641E32] text-[#F8F3E9] font-semibold'
                  : 'text-[#3D1425] hover:bg-[#F3EAD7]'
              }`}
            >
              {lang === 'bn' ? 'ভিডিও' : 'Videos'}
            </button>
            <button
              type="button"
              onClick={() => handleNav('/activities')}
              className={`w-full text-left px-3 py-2.5 rounded-md text-sm transition-colors cursor-pointer ${
                route === '/activities'
                  ? 'bg-[#641E32] text-[#F8F3E9] font-semibold'
                  : 'text-[#3D1425] hover:bg-[#F3EAD7]'
              }`}
            >
              {lang === 'bn' ? 'কার্যক্রম' : 'Activities'}
            </button>
            <button
              type="button"
              onClick={() => handleNav('/rulebook')}
              className={`w-full text-left px-3 py-2.5 rounded-md text-sm transition-colors cursor-pointer ${
                route === '/rulebook'
                  ? 'bg-[#641E32] text-[#F8F3E9] font-semibold'
                  : 'text-[#3D1425] hover:bg-[#F3EAD7]'
              }`}
            >
              {lang === 'bn' ? 'অফিসিয়াল রুলবুক' : 'Official Rulebook'}
            </button>
            <div className="pt-3 mt-2 border-t border-[#7B1E13]/15 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => handleNav('/join')}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold bg-[#641E32] text-[#F8F3E9] rounded-md text-center cursor-pointer"
              >
                {isApprovedMember ? (
                  <>
                    <UserCheck className="w-4 h-4 text-[#E7CD91] shrink-0" />
                    <span className="truncate">{memberSession!.displayName}</span>
                  </>
                ) : (
                  lang === 'bn' ? 'সদস্যপদের জন্য আবেদন করুন' : 'Become a Member'
                )}
              </button>
              <button
                type="button"
                onClick={() => handleNav('/admin')}
                className="w-full flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium text-[#641E32] border border-[#7B1E13]/30 rounded-md cursor-pointer"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                {lang === 'bn' ? 'অ্যাডমিন প্যানেল' : 'Admin Portal'}
              </button>
            </div>
          </nav>
        </div>
      ) : null}
    </header>
  );
}
