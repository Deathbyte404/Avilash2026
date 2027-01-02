import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Headphones,
  Music2,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { parseSongLineTokens, type ParsedNoteEvent } from '../../utils/harmoniumTheory';
import { parseAudioSource } from '../../utils/media';
import type { SimulatorSong, SimulatorSongCategory } from '../../types';

const SONG_CATEGORIES: Array<'All' | SimulatorSongCategory> = [
  'All',
  'Rabindra Sangeet',
  'Nazrul Geeti',
  'Baul & Folk',
  'Raga Practice',
  'Alankar & Basics',
  'Patriotic & Cultural',
];

interface HarmoniumSongLibraryProps {
  songs: SimulatorSong[];
  selectedSongId: string | null;
  selectedLineIdx: number;
  activeTokenIdx: number | null;
  isPlaying: boolean;
  isPaused: boolean;
  practiceMode: 'demo' | 'practice';
  playbackSpeed: number;
  transpose: number;
  lang: 'en' | 'bn';
  onSelectSong: (song: SimulatorSong) => void;
  onSelectLine: (idx: number) => void;
  onPlay: () => void;
  onPause: () => void;
  onRestart: () => void;
  onChangePracticeMode: (mode: 'demo' | 'practice') => void;
  onChangeSpeed: (speed: number) => void;
  onAuditionNote: (midi: number) => void;
}

export function HarmoniumSongLibrary({
  songs,
  selectedSongId,
  selectedLineIdx,
  activeTokenIdx,
  isPlaying,
  isPaused,
  practiceMode,
  playbackSpeed,
  transpose,
  lang,
  onSelectSong,
  onSelectLine,
  onPlay,
  onPause,
  onRestart,
  onChangePracticeMode,
  onChangeSpeed,
  onAuditionNote,
}: HarmoniumSongLibraryProps) {
  const [categoryFilter, setCategoryFilter] = useState<'All' | SimulatorSongCategory>('All');

  const filteredSongs = useMemo(() => {
    if (categoryFilter === 'All') return songs;
    return songs.filter((s) => s.category === categoryFilter);
  }, [songs, categoryFilter]);

  const activeSong = useMemo(
    () => songs.find((s) => s.id === selectedSongId) || null,
    [songs, selectedSongId]
  );

  const parsedLines = useMemo<ParsedNoteEvent[][]>(() => {
    if (!activeSong || !Array.isArray(activeSong.lines)) return [];
    return activeSong.lines.map((line) => parseSongLineTokens(line.notation, transpose));
  }, [activeSong, transpose]);

  const demoAudio = useMemo(
    () => (activeSong?.demoAudioUrl ? parseAudioSource(activeSong.demoAudioUrl) : null),
    [activeSong?.demoAudioUrl]
  );

  const hasNotation = Boolean(
    activeSong && parsedLines.some((line) => line.some((ev) => ev.isNote))
  );

  return (
    <section className="bg-[#FCF9F2]/95 rulebook-outer-frame p-5 sm:p-8 rounded-sm space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-[#7B1E13]/15 pb-4">
        <div>
          <p className="text-xs tracking-[0.16em] text-[#7B1E13] font-medium mb-1">
            {lang === 'bn' ? 'সঙ্গীত শিক্ষার আসর' : 'Guided Learning Library'}
          </p>
          <h2 className="text-2xl sm:text-3xl font-serif-display font-semibold text-[#3D1425]">
            {lang === 'bn' ? 'নির্বাচিত বাংলা গান ও অনুশীলন' : 'Preset Songs & Practice'}
          </h2>
        </div>
        <p className="text-xs text-[#5A4A42] max-w-sm">
          {lang === 'bn'
            ? 'একটি গান নির্বাচন করে লাইন ধরে স্বরলিপি দেখে হারমোনিয়ামে বাজানো শিখুন।'
            : 'Choose a song to follow its Sargam notation line by line on the keyboard.'}
        </p>
      </div>

      {/* Category Filters */}
      <div className="flex flex-wrap gap-1.5">
        {SONG_CATEGORIES.map((cat) => {
          const count = cat === 'All' ? songs.length : songs.filter((s) => s.category === cat).length;
          if (cat !== 'All' && count === 0) return null;
          const active = categoryFilter === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-[#641E32] text-[#F8F3E9] border-[#641E32]'
                  : 'bg-[#F8F3E9] text-[#3D1425] border-[#7B1E13]/25 hover:bg-[#F3EAD7]'
              }`}
            >
              {cat} ({count})
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Song List */}
        <div className="lg:col-span-5 space-y-2 max-h-[500px] overflow-y-auto pr-1">
          {filteredSongs.length === 0 ? (
            <div className="p-6 text-center text-sm text-[#5A4A42] border border-dashed border-[#7B1E13]/25 rounded-md bg-[#F8F3E9]/60">
              {lang === 'bn' ? 'এই বিভাগে এখনো কোনো গান নেই।' : 'No songs in this category yet.'}
            </div>
          ) : (
            filteredSongs.map((song) => {
              const selected = song.id === selectedSongId;
              const isReady = Array.isArray(song.lines) && song.lines.some((l) => l.notation.trim().length > 0);
              return (
                <button
                  key={song.id}
                  type="button"
                  onClick={() => onSelectSong(song)}
                  className={`w-full text-left p-4 rounded-sm border transition-colors cursor-pointer ${
                    selected
                      ? 'bg-[#641E32] text-[#F8F3E9] border-[#C6A15B]'
                      : 'bg-[#F8F3E9]/80 text-[#202020] border-[#7B1E13]/20 hover:border-[#641E32]'
                  }`}
                >
                  <p
                    className={`text-[11px] mb-1 ${
                      selected ? 'text-[#E7CD91]' : 'text-[#7B1E13]'
                    }`}
                  >
                    {song.category}
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    {song.difficulty}
                    {!isReady ? (
                      <>
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span>{lang === 'bn' ? 'স্বরলিপি অপেক্ষমান' : 'Notation pending'}</span>
                      </>
                    ) : null}
                  </p>
                  <h3
                    className={`text-base font-semibold leading-snug ${
                      lang === 'bn' ? 'font-bengali-serif' : 'font-serif-display'
                    }`}
                  >
                    {lang === 'bn' ? song.titleBn : song.titleEn}
                  </h3>
                  <p
                    className={`text-xs mt-1 ${
                      selected ? 'text-[#F3EAD7]/85' : 'text-[#5A4A42]'
                    }`}
                  >
                    {lang === 'bn' ? song.composerBn : song.composerEn}
                    {song.ragaLabel ? ` · ${song.ragaLabel}` : ''}
                  </p>
                </button>
              );
            })
          )}
        </div>

        {/* Active Song Player & Sargam Sheet */}
        <div className="lg:col-span-7 bg-[#F8F3E9]/90 border border-[#7B1E13]/25 rounded-sm p-5 sm:p-6 space-y-5">
          {!activeSong ? (
            <div className="py-12 text-center space-y-2">
              <Music2 className="w-10 h-10 text-[#641E32]/45 mx-auto" />
              <p className="text-sm font-serif-display font-semibold text-[#3D1425]">
                {lang === 'bn' ? 'বাম তালিকা থেকে একটি গান নির্বাচন করুন' : 'Select a song to start learning'}
              </p>
              <p className="text-xs text-[#5A4A42]">
                {lang === 'bn'
                  ? 'রবীন্দ্রসংগীত, বাউল-লোকগান, রাগ অনুশীলন ও নজরুল গীতি তালিকাভুক্ত রয়েছে।'
                  : 'Explore Rabindra Sangeet, Baul-Folk, Raga exercises, and Nazrul Geeti entries.'}
              </p>
            </div>
          ) : (
            <>
              <div className="space-y-1.5 border-b border-[#7B1E13]/15 pb-4">
                <p className="text-xs text-[#7B1E13] font-medium">
                  {activeSong.category}
                  {activeSong.ragaLabel ? ` · ${activeSong.ragaLabel}` : ''}
                  {activeSong.taalLabel ? ` · ${activeSong.taalLabel}` : ''}
                  {` · ${activeSong.tempoBpm} BPM`}
                </p>
                <h3 className="text-xl sm:text-2xl font-bengali-serif font-semibold text-[#3D1425]">
                  {lang === 'bn' ? activeSong.titleBn : activeSong.titleEn}
                </h3>
                <p className="text-xs text-[#5A4A42]">
                  {lang === 'bn' ? activeSong.composerBn : activeSong.composerEn}
                </p>
              </div>

              {/* Learning Instructions */}
              {(activeSong.instructionsEn || activeSong.instructionsBn) ? (
                <p className="text-xs sm:text-sm text-[#3D1425] leading-relaxed bg-[#FCF9F2] border border-[#C6A15B]/45 p-3.5 rounded-sm">
                  <span className="font-semibold text-[#641E32] mr-1.5 inline-flex items-center gap-1">
                    <BookOpen className="w-3.5 h-3.5" />
                    {lang === 'bn' ? 'নির্দেশনা:' : 'Tip:'}
                  </span>
                  {lang === 'bn'
                    ? activeSong.instructionsBn || activeSong.instructionsEn
                    : activeSong.instructionsEn || activeSong.instructionsBn}
                </p>
              ) : null}

              {/* Optional Authorized Demo Audio */}
              {demoAudio && demoAudio.kind !== 'invalid' ? (
                <div className="bg-[#FCF9F2] border border-[#7B1E13]/20 p-3.5 rounded-sm space-y-2">
                  <p className="text-xs font-semibold text-[#641E32] inline-flex items-center gap-1.5">
                    <Headphones className="w-3.5 h-3.5" />
                    {lang === 'bn' ? 'অনুমোদিত ডেমো অডিও' : 'Authorized Demo Audio'}
                  </p>
                  {demoAudio.kind === 'audio' ? (
                    <audio controls preload="none" src={demoAudio.src} className="w-full h-9" />
                  ) : demoAudio.kind === 'youtube' || demoAudio.kind === 'drive' ? (
                    <div className="aspect-video w-full rounded overflow-hidden bg-[#260B15]">
                      <iframe
                        src={demoAudio.embedUrl}
                        title={activeSong.titleEn}
                        loading="lazy"
                        allow="encrypted-media"
                        className="w-full h-full border-0"
                      />
                    </div>
                  ) : (
                    <a
                      href={demoAudio.src}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-semibold text-[#641E32] underline"
                    >
                      {lang === 'bn' ? 'ডেমো অডিও খুলুন' : 'Open demo audio link'}
                    </a>
                  )}
                </div>
              ) : null}

              {!hasNotation ? (
                <div className="p-5 rounded-sm bg-[#FCF9F2] border border-dashed border-[#C6A15B] space-y-2">
                  <p className="text-sm font-semibold text-[#641E32] inline-flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4" />
                    {lang === 'bn' ? 'অনুমোদিত স্বরলিপি অপেক্ষমান' : 'Authorized Notation Pending'}
                  </p>
                  <p className="text-xs text-[#4A3B35] leading-relaxed">
                    {lang === 'bn'
                      ? activeSong.rightsNoteBn ||
                        'কপিরাইট নীতিমালা মেনে শুধুমাত্র অনুমোদিত স্বরলিপি অ্যাডমিন প্যানেল থেকে যুক্ত করে প্রকাশ করা হবে।'
                      : activeSong.rightsNoteEn ||
                        'To respect copyright guidelines, an administrator or music teacher can add an authorized Sargam transcription from the Admin Panel → Simulator Songs.'}
                  </p>
                </div>
              ) : (
                <>
                  {/* Mode + Playback Controls */}
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      {!isPlaying || isPaused ? (
                        <button
                          type="button"
                          onClick={onPlay}
                          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#641E32] text-[#F8F3E9] hover:bg-[#3D1425] rounded-md cursor-pointer"
                        >
                          <Play className="w-3.5 h-3.5 fill-current" />
                          {isPaused
                            ? lang === 'bn'
                              ? 'চালু রাখুন'
                              : 'Resume'
                            : practiceMode === 'practice'
                            ? lang === 'bn'
                              ? 'অনুশীলন শুরু'
                              : 'Start Practice'
                            : lang === 'bn'
                            ? 'বাজান'
                            : 'Play Demo'}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={onPause}
                          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#C6A15B] text-[#260B15] hover:bg-[#D8B673] rounded-md cursor-pointer"
                        >
                          <Pause className="w-3.5 h-3.5 fill-current" />
                          {lang === 'bn' ? 'থামুন' : 'Pause'}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={onRestart}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-white text-[#3D1425] border border-[#7B1E13]/30 hover:bg-[#F3EAD7] rounded-md cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        {lang === 'bn' ? 'পুনরায়' : 'Restart'}
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {/* Listen vs Practice toggle */}
                      <div className="inline-flex rounded-md border border-[#7B1E13]/25 bg-white p-0.5 text-[11px]">
                        <button
                          type="button"
                          onClick={() => onChangePracticeMode('demo')}
                          className={`px-2.5 py-1 rounded font-medium cursor-pointer ${
                            practiceMode === 'demo'
                              ? 'bg-[#641E32] text-[#F8F3E9]'
                              : 'text-[#3D1425]'
                          }`}
                        >
                          {lang === 'bn' ? 'শুনুন' : 'Listen'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onChangePracticeMode('practice')}
                          className={`px-2.5 py-1 rounded font-medium cursor-pointer inline-flex items-center gap-1 ${
                            practiceMode === 'practice'
                              ? 'bg-[#641E32] text-[#F8F3E9]'
                              : 'text-[#3D1425]'
                          }`}
                        >
                          <Sparkles className="w-3 h-3" />
                          {lang === 'bn' ? 'হাতে অনুশীলন' : 'Step Practice'}
                        </button>
                      </div>

                      {/* Speed Selector */}
                      <select
                        aria-label={lang === 'bn' ? 'বাজানোর গতি' : 'Playback speed'}
                        value={playbackSpeed}
                        onChange={(e) => onChangeSpeed(Number(e.target.value))}
                        className="px-2.5 py-1.5 text-xs bg-white text-[#3D1425] border border-[#7B1E13]/30 rounded-md cursor-pointer"
                      >
                        <option value={0.5}>{lang === 'bn' ? '০.৫× ধীর (শিক্ষানবিস)' : '0.5× Slow'}</option>
                        <option value={0.75}>{lang === 'bn' ? '০.৭৫× অনুশীলন' : '0.75× Practice'}</option>
                        <option value={1}>{lang === 'bn' ? '১.০× স্বাভাবিক' : '1.0× Normal'}</option>
                        <option value={1.25}>{lang === 'bn' ? '১.২৫× দ্রুত' : '1.25× Brisk'}</option>
                      </select>
                    </div>
                  </div>

                  {practiceMode === 'practice' && isPlaying && !isPaused ? (
                    <p className="text-xs font-medium text-[#641E32] bg-[#C6A15B]/20 border border-[#C6A15B]/60 px-3 py-2 rounded-sm">
                      {lang === 'bn'
                        ? 'হারমোনিয়ামে সোনালী চিহ্নিত স্বরটি চাপুন—সঠিক স্বর হলে পরের স্বরটি দেখাবে।'
                        : 'Press the highlighted gold key on the harmonium to advance to the next note.'}
                    </p>
                  ) : null}

                  {/* Line-by-Line Sargam Notation */}
                  <div className="space-y-3">
                    {activeSong.lines.map((line, lIdx) => {
                      const tokens = parsedLines[lIdx] || [];
                      const isCurrentLine = lIdx === selectedLineIdx;
                      return (
                        <div
                          key={`${activeSong.id}-line-${lIdx}`}
                          className={`p-3.5 rounded-sm border transition-colors ${
                            isCurrentLine
                              ? 'bg-[#FCF9F2] border-[#641E32] shadow-sm'
                              : 'bg-white/60 border-[#7B1E13]/15 hover:border-[#7B1E13]/40'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                            <button
                              type="button"
                              onClick={() => onSelectLine(lIdx)}
                              className="text-xs font-semibold text-[#641E32] hover:underline cursor-pointer"
                            >
                              {lang === 'bn'
                                ? line.labelBn || line.labelEn || `পংক্তি ${lIdx + 1}`
                                : line.labelEn || line.labelBn || `Line ${lIdx + 1}`}
                            </button>
                            {isCurrentLine ? (
                              <span className="text-[10px] font-medium text-[#7B1E13]">
                                {lang === 'bn' ? 'সক্রিয় লাইন' : 'Active line'}
                              </span>
                            ) : null}
                          </div>
                          {line.lyrics ? (
                            <p className="text-sm font-bengali-serif text-[#2D2420] mb-2">
                              {line.lyrics}
                            </p>
                          ) : null}
                          <div className="flex flex-wrap gap-1.5">
                            {tokens.map((ev, tIdx) => {
                              const isActiveToken = isCurrentLine && activeTokenIdx === tIdx;
                              return ev.isNote && ev.midi !== null ? (
                                <button
                                  key={`${lIdx}-${tIdx}`}
                                  type="button"
                                  onClick={() => {
                                    onSelectLine(lIdx);
                                    onAuditionNote(ev.midi!);
                                  }}
                                  className={`px-2.5 py-1.5 rounded text-xs font-semibold border transition-colors cursor-pointer font-bengali-sans ${
                                    isActiveToken
                                      ? 'bg-[#C6A15B] text-[#260B15] border-[#641E32] shadow-sm'
                                      : 'bg-[#F8F3E9] text-[#3D1425] border-[#7B1E13]/25 hover:bg-[#F3EAD7]'
                                  }`}
                                >
                                  {lang === 'bn' ? ev.labelBn : ev.labelEn}
                                </button>
                              ) : (
                                <span
                                  key={`${lIdx}-${tIdx}`}
                                  className="px-1.5 py-1.5 text-xs text-[#5A4A42]/70"
                                >
                                  {ev.labelBn}
                                </span>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Rights attribution note */}
                  {(activeSong.rightsNoteEn || activeSong.rightsNoteBn) ? (
                    <p className="text-[11px] text-[#5A4A42] pt-2 border-t border-[#7B1E13]/15">
                      {lang === 'bn' ? activeSong.rightsNoteBn : activeSong.rightsNoteEn}
                    </p>
                  ) : null}
                </>
              )}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
