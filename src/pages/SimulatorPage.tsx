import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  HelpCircle,
  Music,
  RotateCw,
  SlidersHorizontal,
  Volume2,
  Wind,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { HarmoniumAudioEngine } from '../utils/harmoniumAudio';
import {
  clampTranspose,
  CODE_TO_MIDI,
  DEFAULT_TONIC_MIDI,
  getNoteLabel,
  getRagaById,
  getTonicLabel,
  KEYBOARD_BINDINGS,
  parseSongLineTokens,
  RAGAS,
  type NotationMode,
  type OctaveMode,
  type ReedId,
} from '../utils/harmoniumTheory';
import { HarmoniumKeyboard } from '../components/simulator/HarmoniumKeyboard';
import { HarmoniumSongLibrary } from '../components/simulator/HarmoniumSongLibrary';
import { SEED_SIMULATOR_SONGS } from '../data/simulatorSeedSongs';
import type { SimulatorSong } from '../types';

export function SimulatorPage() {
  const { lang, simulatorSongs } = useApp();

  // Merge Firestore songs with public-domain seed defaults if collection hasn't been seeded yet
  const songs = useMemo<SimulatorSong[]>(() => {
    if (simulatorSongs.length > 0) return simulatorSongs;
    return SEED_SIMULATOR_SONGS.map((s, idx) => ({
      ...s,
      id: `seed-${idx + 1}`,
    }));
  }, [simulatorSongs]);

  // Instrument Controls
  const [reeds, setReeds] = useState<Record<ReedId, boolean>>({
    bass: false,
    male: true,
    female: true,
  });
  const [octaveMode, setOctaveMode] = useState<OctaveMode>(3);
  const [transpose, setTranspose] = useState(0);
  const [ragaId, setRagaId] = useState('chromatic');
  const [notationMode, setNotationMode] = useState<NotationMode>('sargam');
  const [showKeyHints, setShowKeyHints] = useState(true);
  const [showKeyHelp, setShowKeyHelp] = useState(false);

  // Audio Controls
  const [masterVolume, setMasterVolume] = useState(0.78);
  const [reverbMix, setReverbMix] = useState(0.28);
  const [pumpIntensity, setPumpIntensity] = useState(1.0);
  const [autoAir, setAutoAir] = useState(true);
  const [droneEnabled, setDroneEnabled] = useState(false);
  const [droneVolume, setDroneVolume] = useState(0.24);
  const [airLevel, setAirLevel] = useState(0.8);
  const [isPumpingVisual, setIsPumpingVisual] = useState(false);
  const [midiDeviceName, setMidiDeviceName] = useState<string | null>(null);

  // Playing & Guided Song State
  const [activeNotes, setActiveNotes] = useState<Set<number>>(new Set());
  const [selectedSongId, setSelectedSongId] = useState<string | null>(null);
  const [selectedLineIdx, setSelectedLineIdx] = useState(0);
  const [activeTokenIdx, setActiveTokenIdx] = useState<number | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [practiceMode, setPracticeMode] = useState<'demo' | 'practice'>('demo');
  const [playbackSpeed, setPlaybackSpeed] = useState(0.75);

  const engineRef = useRef<HarmoniumAudioEngine | null>(null);
  const playbackTimerRef = useRef<number | null>(null);
  const heldDemoMidiRef = useRef<number | null>(null);
  const practiceStepRef = useRef<{ expectedMidi: number | null; nextTokenIdx: number; lineIdx: number }>({
    expectedMidi: null,
    nextTokenIdx: 0,
    lineIdx: 0,
  });

  // Lazily create the audio engine only while visiting /simulator
  useEffect(() => {
    const engine = new HarmoniumAudioEngine((lvl) => {
      setAirLevel(lvl);
    });
    engineRef.current = engine;
    return () => {
      if (playbackTimerRef.current !== null) {
        window.clearTimeout(playbackTimerRef.current);
      }
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  // Push setting updates to audio engine
  useEffect(() => {
    engineRef.current?.updateSettings({
      reeds,
      masterVolume,
      reverbMix,
      pumpIntensity,
      autoAir,
      droneEnabled,
      droneVolume,
      tonicMidi: DEFAULT_TONIC_MIDI + clampTranspose(transpose),
    });
  }, [reeds, masterVolume, reverbMix, pumpIntensity, autoAir, droneEnabled, droneVolume, transpose]);

  const stopDemoPlayback = useCallback(() => {
    if (playbackTimerRef.current !== null) {
      window.clearTimeout(playbackTimerRef.current);
      playbackTimerRef.current = null;
    }
    if (heldDemoMidiRef.current !== null) {
      engineRef.current?.noteOff(heldDemoMidiRef.current);
      const prev = heldDemoMidiRef.current;
      heldDemoMidiRef.current = null;
      setActiveNotes((s) => {
        const next = new Set(s);
        next.delete(prev);
        return next;
      });
    }
  }, []);

  const selectedSong = useMemo(
    () => songs.find((s) => s.id === selectedSongId) || null,
    [songs, selectedSongId]
  );

  // Select first playable song automatically when library mounts
  useEffect(() => {
    if (!selectedSongId && songs.length > 0) {
      setSelectedSongId(songs[0].id);
    }
  }, [songs, selectedSongId]);

  const advancePracticeStep = useCallback(
    (playedMidi: number) => {
      if (!isPlaying || isPaused || practiceMode !== 'practice' || !selectedSong) return;
      const expected = practiceStepRef.current.expectedMidi;
      if (expected === null || playedMidi !== expected) return;

      const line = selectedSong.lines[practiceStepRef.current.lineIdx];
      if (!line) return;
      const tokens = parseSongLineTokens(line.notation, transpose);
      let nextIdx = practiceStepRef.current.nextTokenIdx;
      while (nextIdx < tokens.length && (!tokens[nextIdx].isNote || tokens[nextIdx].midi === null)) {
        nextIdx++;
      }

      if (nextIdx >= tokens.length) {
        // Finished this line!
        setActiveTokenIdx(null);
        setIsPlaying(false);
        setIsPaused(false);
        practiceStepRef.current.expectedMidi = null;
        return;
      }

      const nextEv = tokens[nextIdx];
      setActiveTokenIdx(nextIdx);
      practiceStepRef.current = {
        lineIdx: practiceStepRef.current.lineIdx,
        expectedMidi: nextEv.midi,
        nextTokenIdx: nextIdx + 1,
      };
    },
    [isPlaying, isPaused, practiceMode, selectedSong, transpose]
  );

  const handleNoteOn = useCallback(
    (midi: number) => {
      engineRef.current?.noteOn(midi);
      setActiveNotes((prev) => {
        if (prev.has(midi)) return prev;
        const next = new Set(prev);
        next.add(midi);
        return next;
      });
      advancePracticeStep(midi);
    },
    [advancePracticeStep]
  );

  const handleNoteOff = useCallback((midi: number) => {
    engineRef.current?.noteOff(midi);
    setActiveNotes((prev) => {
      if (!prev.has(midi)) return prev;
      const next = new Set(prev);
      next.delete(midi);
      return next;
    });
  }, []);

  // Desktop Computer Keyboard Support
  useEffect(() => {
    const downSet = new Set<string>();
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.code === 'Space') {
        e.preventDefault();
        engineRef.current?.pump(0.42);
        setIsPumpingVisual(true);
        window.setTimeout(() => setIsPumpingVisual(false), 180);
        return;
      }
      const midi = CODE_TO_MIDI[e.code];
      if (midi === undefined || downSet.has(e.code)) return;
      e.preventDefault();
      downSet.add(e.code);
      handleNoteOn(midi);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const midi = CODE_TO_MIDI[e.code];
      if (midi === undefined) return;
      downSet.delete(e.code);
      handleNoteOff(midi);
    };

    const onBlur = () => {
      downSet.clear();
      engineRef.current?.stopAllNotes();
      setActiveNotes(new Set());
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [handleNoteOn, handleNoteOff]);

  // Optional Web MIDI Keyboard Support
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('requestMIDIAccess' in navigator)) return;
    let active = true;
    const inputs: Array<{ onmidimessage: ((ev: Event) => void) | null }> = [];
    (navigator as Navigator & { requestMIDIAccess: () => Promise<{ inputs: Map<string, { name?: string; onmidimessage: ((ev: { data: Uint8Array | null }) => void) | null }> }> })
      .requestMIDIAccess()
      .then((access) => {
        if (!active) return;
        access.inputs.forEach((input) => {
          setMidiDeviceName(input.name || 'MIDI Keyboard');
          input.onmidimessage = (msg) => {
            if (!msg.data || msg.data.length < 2) return;
            const [status, note, velocity = 0] = msg.data;
            const cmd = status & 0xf0;
            if (cmd === 0x90 && velocity > 0) {
              handleNoteOn(note);
            } else if (cmd === 0x80 || (cmd === 0x90 && velocity === 0)) {
              handleNoteOff(note);
            }
          };
          inputs.push(input as unknown as { onmidimessage: ((ev: Event) => void) | null });
        });
      })
      .catch(() => {
        // Silently ignore if user declines MIDI permission or browser blocks it
      });
    return () => {
      active = false;
      inputs.forEach((inp) => {
        inp.onmidimessage = null;
      });
    };
  }, [handleNoteOn, handleNoteOff]);

  // Guided Song Demo Sequencer
  const runDemoFromToken = useCallback(
    (song: SimulatorSong, lineIdx: number, tokenIdx: number) => {
      stopDemoPlayback();
      const line = song.lines[lineIdx];
      if (!line) {
        setIsPlaying(false);
        setIsPaused(false);
        setActiveTokenIdx(null);
        return;
      }
      const tokens = parseSongLineTokens(line.notation, transpose);
      if (tokenIdx >= tokens.length) {
        setIsPlaying(false);
        setIsPaused(false);
        setActiveTokenIdx(null);
        return;
      }

      const ev = tokens[tokenIdx];
      setSelectedLineIdx(lineIdx);
      setActiveTokenIdx(tokenIdx);

      const beatMs = (60 / Math.max(40, song.tempoBpm || 84)) * 1000 / playbackSpeed;
      const durationMs = Math.max(180, ev.beats * beatMs);

      if (ev.isNote && ev.midi !== null) {
        engineRef.current?.unlock();
        if (!autoAir && (engineRef.current?.getAirLevel() ?? 0) < 0.3) {
          engineRef.current?.pump(0.5);
        }
        engineRef.current?.noteOn(ev.midi);
        heldDemoMidiRef.current = ev.midi;
        setActiveNotes((prev) => new Set(prev).add(ev.midi!));
      }

      playbackTimerRef.current = window.setTimeout(() => {
        if (heldDemoMidiRef.current !== null) {
          const prev = heldDemoMidiRef.current;
          engineRef.current?.noteOff(prev);
          heldDemoMidiRef.current = null;
          setActiveNotes((s) => {
            const next = new Set(s);
            next.delete(prev);
            return next;
          });
        }
        playbackTimerRef.current = window.setTimeout(() => {
          runDemoFromToken(song, lineIdx, tokenIdx + 1);
        }, 45);
      }, durationMs * 0.9);
    },
    [stopDemoPlayback, transpose, playbackSpeed, autoAir]
  );

  const handlePlaySong = () => {
    if (!selectedSong) return;
    const line = selectedSong.lines[selectedLineIdx];
    if (!line) return;
    engineRef.current?.unlock();

    if (practiceMode === 'practice') {
      stopDemoPlayback();
      const tokens = parseSongLineTokens(line.notation, transpose);
      const startFrom = isPaused && activeTokenIdx !== null ? activeTokenIdx : 0;
      let idx = startFrom;
      while (idx < tokens.length && (!tokens[idx].isNote || tokens[idx].midi === null)) {
        idx++;
      }
      if (idx >= tokens.length) return;
      setIsPlaying(true);
      setIsPaused(false);
      setActiveTokenIdx(idx);
      practiceStepRef.current = {
        lineIdx: selectedLineIdx,
        expectedMidi: tokens[idx].midi,
        nextTokenIdx: idx + 1,
      };
      return;
    }

    const startToken = isPaused && activeTokenIdx !== null ? activeTokenIdx : 0;
    setIsPlaying(true);
    setIsPaused(false);
    runDemoFromToken(selectedSong, selectedLineIdx, startToken);
  };

  const handlePauseSong = () => {
    stopDemoPlayback();
    setIsPaused(true);
  };

  const handleRestartSong = () => {
    stopDemoPlayback();
    setActiveTokenIdx(null);
    setIsPlaying(false);
    setIsPaused(false);
  };

  const handleSelectSong = (song: SimulatorSong) => {
    stopDemoPlayback();
    setSelectedSongId(song.id);
    setSelectedLineIdx(0);
    setActiveTokenIdx(null);
    setIsPlaying(false);
    setIsPaused(false);
    if (song.ragaId) {
      setRagaId(song.ragaId);
    }
    if (typeof song.tonicMidiOffset === 'number') {
      setTranspose(clampTranspose(song.tonicMidiOffset));
    }
  };

  const handleAuditionNote = (midi: number) => {
    engineRef.current?.unlock();
    handleNoteOn(midi);
    window.setTimeout(() => handleNoteOff(midi), 480);
  };

  const handlePumpClick = () => {
    engineRef.current?.pump(0.4);
    setIsPumpingVisual(true);
    window.setTimeout(() => setIsPumpingVisual(false), 180);
  };

  const toggleReed = (id: ReedId) => {
    setReeds((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      // Ensure at least one reed stays active
      if (!next.bass && !next.male && !next.female) return prev;
      return next;
    });
  };

  // Highlighted target note from active song line
  const guideNotes = useMemo<Set<number>>(() => {
    const out = new Set<number>();
    if (!selectedSong || activeTokenIdx === null) return out;
    const line = selectedSong.lines[selectedLineIdx];
    if (!line) return out;
    const tokens = parseSongLineTokens(line.notation, transpose);
    const ev = tokens[activeTokenIdx];
    if (ev && ev.isNote && ev.midi !== null) out.add(ev.midi);
    return out;
  }, [selectedSong, selectedLineIdx, activeTokenIdx, transpose]);

  const activeRaga = getRagaById(ragaId);
  const tonicInfo = getTonicLabel(transpose);

  const activeNoteReadout = useMemo(() => {
    if (activeNotes.size === 0) return '';
    return Array.from(activeNotes)
      .sort((a, b) => a - b)
      .map((m) => getNoteLabel(m, transpose, notationMode, lang).fullLabel)
      .join('  +  ');
  }, [activeNotes, transpose, notationMode, lang]);

  return (
    <div className="relative z-10 pb-16 sm:pb-24">
      {/* Compact Heritage Page Header */}
      <section className="bg-[#3D1425] text-[#F8F3E9] border-b-2 border-[#C6A15B]/70 py-10 sm:py-12">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 text-center">
          <p className="text-xs tracking-[0.2em] text-[#C6A15B] font-medium mb-2">
            {lang === 'bn' ? 'অভিলাষ সংগীত অনুশীলন কক্ষ' : 'AVILASH Virtual Instrument'}
          </p>
          <h1 className="text-3xl sm:text-5xl font-serif-display font-semibold tracking-tight text-[#F8F3E9]">
            {lang === 'bn' ? 'অভিলাষ হারমোনিয়াম সিমুলেটর' : 'Avilash Harmonium Simulator'}
          </h1>
          <p className="mt-3 text-sm sm:text-base text-[#F3EAD7]/88 max-w-2xl mx-auto leading-relaxed">
            {lang === 'bn'
              ? 'বাসা থেকেই বাস্তবসম্মত হারমোনিয়াম বাজানো শিখুন—মন্দ্র, মধ্য ও তার সপ্তকের বাংলা স্বরলিপি, রাগ নির্বাচন ও নির্বাচিত গানের সাথে।'
              : 'Practice a realistic South Asian harmonium right from home with Bengali Sargam notation, interactive bellows, multi-reed stops, ragas, and guided songs.'}
          </p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8 space-y-8">
        {/* Mobile Portrait Landscape Hint */}
        <div className="sm:hidden bg-[#FCF9F2] border border-[#C6A15B]/60 px-4 py-2.5 rounded-sm flex items-center gap-2 text-xs text-[#3D1425]">
          <RotateCw className="w-4 h-4 text-[#641E32] shrink-0" />
          <span>
            {lang === 'bn'
              ? 'আরও আরামদায়কভাবে বাজাতে ফোনটি আড়াআড়ি (Landscape) করুন বা নিচের সপ্তক বাটন ব্যবহার করুন।'
              : 'Rotate your phone horizontally for a wider keyboard, or use the Low / Mid / High octave jump buttons.'}
          </span>
        </div>

        {/* Traditional Harmonium Instrument Body */}
        <section
          aria-label="Virtual Harmonium Instrument"
          className="rounded-lg overflow-hidden shadow-2xl border-2 border-[#C6A15B]/80 bg-gradient-to-b from-[#4A1C24] via-[#3B131D] to-[#260B15] text-[#F8F3E9]"
        >
          {/* Brass Top Rail & Live Readout */}
          <div className="px-4 sm:px-6 py-3.5 bg-[#2A0E17] border-b border-[#C6A15B]/40 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <Music className="w-4 h-4 text-[#C6A15B] shrink-0" />
              <span className="font-serif-display text-sm sm:text-base font-semibold tracking-wide text-[#E7CD91]">
                {lang === 'bn' ? 'অভিলাষ হারমোনিয়াম' : 'AVILASH Classic Harmonium'}
              </span>
              {midiDeviceName ? (
                <span className="text-[11px] text-[#E7CD91]/85">· MIDI: {midiDeviceName}</span>
              ) : null}
            </div>

            <div className="flex items-center gap-3 min-w-0">
              <div
                aria-live="polite"
                className="min-w-[140px] max-w-[340px] truncate px-3 py-1 rounded bg-[#18070C] border border-[#C6A15B]/40 text-xs font-medium text-[#E7CD91] text-center"
              >
                {activeNoteReadout ||
                  (lang === 'bn'
                    ? 'যেকোনো কী চাপুন বা কীবোর্ড ব্যবহার করুন'
                    : 'Press a key to play')}
              </div>
              <button
                type="button"
                onClick={() => setShowKeyHelp((p) => !p)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded border border-[#C6A15B]/45 text-[#F8F3E9] hover:bg-[#641E32] cursor-pointer whitespace-nowrap"
              >
                <HelpCircle className="w-3.5 h-3.5 text-[#E7CD91]" />
                <span className="hidden sm:inline">{lang === 'bn' ? 'কীবোর্ড গাইড' : 'Key Guide'}</span>
              </button>
            </div>
          </div>

          {/* Control Deck: Bellows Pump, Brass Reed Stops & Audio Mix */}
          <div className="p-4 sm:p-6 space-y-5 border-b border-[#C6A15B]/30">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
              {/* Interactive Bellows / Pump Panel */}
              <div className="lg:col-span-5 bg-[#2A0E17]/80 border border-[#C6A15B]/35 rounded-md p-4 flex flex-col justify-between gap-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#E7CD91] inline-flex items-center gap-1.5">
                    <Wind className="w-4 h-4" />
                    {lang === 'bn' ? 'বেলো / পাম্প (বায়ু চাপ)' : 'Bellows / Air Pump'}
                  </span>
                  <div className="inline-flex rounded border border-[#C6A15B]/40 bg-[#18070C] p-0.5 text-[10px]">
                    <button
                      type="button"
                      onClick={() => setAutoAir(true)}
                      className={`px-2 py-0.5 rounded cursor-pointer ${
                        autoAir ? 'bg-[#C6A15B] text-[#260B15] font-semibold' : 'text-[#F3EAD7]/80'
                      }`}
                    >
                      {lang === 'bn' ? 'অটো' : 'Auto Air'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setAutoAir(false)}
                      className={`px-2 py-0.5 rounded cursor-pointer ${
                        !autoAir ? 'bg-[#C6A15B] text-[#260B15] font-semibold' : 'text-[#F3EAD7]/80'
                      }`}
                    >
                      {lang === 'bn' ? 'ম্যানুয়াল' : 'Manual'}
                    </button>
                  </div>
                </div>

                {/* Animated Traditional Pleated Bellows Button */}
                <button
                  type="button"
                  onClick={handlePumpClick}
                  onPointerDown={handlePumpClick}
                  aria-label={lang === 'bn' ? 'বেলো পাম্প করুন (Space কী)' : 'Pump harmonium bellows (Spacebar)'}
                  className={`relative w-full h-14 rounded-md border-2 border-[#C6A15B]/65 overflow-hidden cursor-pointer transition-transform duration-150 ${
                    isPumpingVisual ? 'scale-[0.97]' : 'hover:scale-[1.01]'
                  }`}
                  style={{
                    background:
                      'repeating-linear-gradient(90deg, #5C2C1D 0px, #5C2C1D 10px, #2E130E 10px, #2E130E 14px, #6D3725 14px, #6D3725 22px)',
                  }}
                >
                  <span className="relative z-10 inline-flex items-center gap-2 px-3 py-1 rounded bg-[#260B15]/85 text-[#E7CD91] text-xs font-semibold border border-[#C6A15B]/45">
                    {lang === 'bn' ? 'পাম্প করুন (Space)' : 'Press to Pump (Space)'}
                  </span>
                </button>

                {/* Live Airflow Gauge + Pump Intensity */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[11px] text-[#F3EAD7]/85">
                    <span>{lang === 'bn' ? 'বায়ু প্রবাহ' : 'Airflow Level'}</span>
                    <span className="font-mono tabular-nums text-[#E7CD91]">
                      {Math.round(airLevel * 100)}%
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[#18070C] overflow-hidden border border-[#C6A15B]/30">
                    <div
                      className="h-full transition-all duration-75 bg-gradient-to-r from-[#7B1E13] via-[#C6A15B] to-[#F3E2B3]"
                      style={{ width: `${Math.round(airLevel * 100)}%` }}
                    />
                  </div>
                  <label className="flex items-center justify-between gap-3 text-[11px] text-[#F3EAD7]/80">
                    <span className="whitespace-nowrap">
                      {lang === 'bn' ? 'পাম্প শক্তি' : 'Pump Intensity'}
                    </span>
                    <input
                      type="range"
                      min={0.4}
                      max={1.5}
                      step={0.05}
                      value={pumpIntensity}
                      onChange={(e) => setPumpIntensity(Number(e.target.value))}
                      className="flex-1 accent-[#C6A15B]"
                    />
                    <span className="font-mono tabular-nums w-9 text-right text-[#E7CD91]">
                      {Math.round(pumpIntensity * 100)}%
                    </span>
                  </label>
                </div>
              </div>

              {/* Brass Reed Stops (Bass / Male / Female) & Volume/Reverb/Drone */}
              <div className="lg:col-span-7 bg-[#2A0E17]/80 border border-[#C6A15B]/35 rounded-md p-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs font-semibold text-[#E7CD91] inline-flex items-center gap-1.5">
                    <SlidersHorizontal className="w-4 h-4" />
                    {lang === 'bn' ? 'রিড নির্বাচন (তিন লাইন)' : 'Reed Sets (Brass Stops)'}
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {(
                      [
                        ['bass', 'Bass', 'বেস (খারা)'],
                        ['male', 'Male', 'মেল (মধ্য)'],
                        ['female', 'Female', 'ফিমেল (তার)'],
                      ] as const
                    ).map(([id, en, bn]) => {
                      const active = reeds[id];
                      return (
                        <button
                          key={id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => toggleReed(id)}
                          className={`px-3.5 py-1.5 text-xs font-semibold rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                            active
                              ? 'bg-[#C6A15B] text-[#260B15] border-[#F3E2B3] shadow-sm'
                              : 'bg-[#18070C] text-[#F3EAD7]/70 border-[#C6A15B]/35 hover:text-[#F8F3E9]'
                          }`}
                        >
                          {lang === 'bn' ? bn : en} {active ? '· ON' : '· OFF'}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1 border-t border-[#C6A15B]/20">
                  <label className="space-y-1 text-xs text-[#F3EAD7]/90">
                    <span className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5">
                        <Volume2 className="w-3.5 h-3.5 text-[#E7CD91]" />
                        {lang === 'bn' ? 'মাস্টার ভলিউম' : 'Master Volume'}
                      </span>
                      <span className="font-mono tabular-nums text-[#E7CD91]">
                        {Math.round(masterVolume * 100)}%
                      </span>
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.02}
                      value={masterVolume}
                      onChange={(e) => setMasterVolume(Number(e.target.value))}
                      className="w-full accent-[#C6A15B]"
                    />
                  </label>

                  <label className="space-y-1 text-xs text-[#F3EAD7]/90">
                    <span className="flex items-center justify-between">
                      <span>{lang === 'bn' ? 'রিভার্ব (কক্ষের প্রতিধ্বনি)' : 'Room Reverb'}</span>
                      <span className="font-mono tabular-nums text-[#E7CD91]">
                        {Math.round(reverbMix * 100)}%
                      </span>
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.02}
                      value={reverbMix}
                      onChange={(e) => setReverbMix(Number(e.target.value))}
                      className="w-full accent-[#C6A15B]"
                    />
                  </label>
                </div>

                {/* Tanpura / Shruti Drone */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#C6A15B]/20">
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      aria-pressed={droneEnabled}
                      onClick={() => {
                        engineRef.current?.unlock();
                        setDroneEnabled((p) => !p);
                      }}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                        droneEnabled
                          ? 'bg-[#7B1E13] text-[#F8F3E9] border-[#C6A15B]'
                          : 'bg-[#18070C] text-[#F3EAD7]/80 border-[#C6A15B]/35 hover:text-[#F8F3E9]'
                      }`}
                    >
                      {lang === 'bn'
                        ? `তানপুরা / ড্রোন (সা–পা): ${droneEnabled ? 'চালু' : 'বন্ধ'}`
                        : `Sa–Pa Drone: ${droneEnabled ? 'ON' : 'OFF'}`}
                    </button>
                  </div>
                  <label className="flex items-center gap-2 text-[11px] text-[#F3EAD7]/80 flex-1 max-w-[240px]">
                    <span className="whitespace-nowrap">
                      {lang === 'bn' ? 'ড্রোন সাউন্ড' : 'Drone Level'}
                    </span>
                    <input
                      type="range"
                      min={0.05}
                      max={0.6}
                      step={0.02}
                      value={droneVolume}
                      onChange={(e) => setDroneVolume(Number(e.target.value))}
                      className="flex-1 accent-[#C6A15B]"
                    />
                  </label>
                </div>
              </div>
            </div>

            {/* Secondary Musical Bar: Octave, Transpose, Raga, Notation Toggle */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 pt-1">
              {/* Octave Mode */}
              <div className="lg:col-span-3 bg-[#2A0E17]/70 border border-[#C6A15B]/30 rounded-md px-3 py-2 flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-[#E7CD91]">
                  {lang === 'bn' ? 'সপ্তক' : 'Octave'}
                </span>
                <div className="inline-flex gap-1">
                  {([2, 3, 4] as OctaveMode[]).map((oct) => (
                    <button
                      key={oct}
                      type="button"
                      onClick={() => setOctaveMode(oct)}
                      className={`px-2.5 py-1 text-xs font-semibold rounded cursor-pointer ${
                        octaveMode === oct
                          ? 'bg-[#C6A15B] text-[#260B15]'
                          : 'bg-[#18070C] text-[#F3EAD7]/80 hover:text-white'
                      }`}
                    >
                      {oct}
                    </button>
                  ))}
                </div>
              </div>

              {/* Transpose / Tonic */}
              <div className="lg:col-span-3 bg-[#2A0E17]/70 border border-[#C6A15B]/30 rounded-md px-3 py-2 flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-[#E7CD91] whitespace-nowrap">
                  {lang === 'bn' ? 'স্কেল / ট্রান্সপোজ' : 'Transpose'}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-label="Decrease transpose"
                    onClick={() => setTranspose((t) => clampTranspose(t - 1))}
                    className="w-6 h-6 rounded bg-[#18070C] border border-[#C6A15B]/40 text-[#F8F3E9] hover:bg-[#641E32] cursor-pointer text-xs font-bold"
                  >
                    −
                  </button>
                  <span className="text-xs font-mono tabular-nums text-[#F8F3E9] min-w-[54px] text-center">
                    {transpose >= 0 ? `+${transpose}` : transpose} · {tonicInfo.western}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase transpose"
                    onClick={() => setTranspose((t) => clampTranspose(t + 1))}
                    className="w-6 h-6 rounded bg-[#18070C] border border-[#C6A15B]/40 text-[#F8F3E9] hover:bg-[#641E32] cursor-pointer text-xs font-bold"
                  >
                    +
                  </button>
                </div>
              </div>

              {/* Raga Selector */}
              <div className="lg:col-span-3 bg-[#2A0E17]/70 border border-[#C6A15B]/30 rounded-md px-3 py-2 flex items-center justify-between gap-2">
                <label htmlFor="sim-raga" className="text-[11px] font-medium text-[#E7CD91] whitespace-nowrap">
                  {lang === 'bn' ? 'রাগ' : 'Raga'}
                </label>
                <select
                  id="sim-raga"
                  value={ragaId}
                  onChange={(e) => setRagaId(e.target.value)}
                  className="bg-[#18070C] text-[#F8F3E9] text-xs px-2 py-1 rounded border border-[#C6A15B]/40 flex-1 min-w-0 cursor-pointer"
                >
                  {RAGAS.map((r) => (
                    <option key={r.id} value={r.id}>
                      {lang === 'bn' ? r.nameBn : r.nameEn}
                    </option>
                  ))}
                </select>
              </div>

              {/* Notation Toggle & Key Hints */}
              <div className="lg:col-span-3 bg-[#2A0E17]/70 border border-[#C6A15B]/30 rounded-md px-3 py-2 flex items-center justify-between gap-2">
                <div className="inline-flex rounded bg-[#18070C] p-0.5 border border-[#C6A15B]/35 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setNotationMode('sargam')}
                    className={`px-2 py-0.5 rounded cursor-pointer ${
                      notationMode === 'sargam'
                        ? 'bg-[#C6A15B] text-[#260B15] font-semibold'
                        : 'text-[#F3EAD7]/80'
                    }`}
                  >
                    {lang === 'bn' ? 'সরগম' : 'Sargam'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setNotationMode('western')}
                    className={`px-2 py-0.5 rounded cursor-pointer ${
                      notationMode === 'western'
                        ? 'bg-[#C6A15B] text-[#260B15] font-semibold'
                        : 'text-[#F3EAD7]/80'
                    }`}
                  >
                    Western
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setShowKeyHints((p) => !p)}
                  className={`text-[11px] px-2 py-1 rounded border cursor-pointer whitespace-nowrap ${
                    showKeyHints
                      ? 'border-[#C6A15B] text-[#E7CD91] bg-[#641E32]/40'
                      : 'border-[#C6A15B]/25 text-[#F3EAD7]/60'
                  }`}
                >
                  {lang === 'bn' ? 'কী হিন্ট' : 'Keys'}
                </button>
              </div>
            </div>

            {/* Active Raga Info Strip */}
            <div className="text-xs text-[#F3EAD7]/88 bg-[#1E0A12]/70 border border-[#C6A15B]/25 rounded px-3.5 py-2 flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="font-semibold text-[#E7CD91]">
                  {lang === 'bn' ? activeRaga.nameBn : activeRaga.nameEn}
                </span>
                <span className="mx-1.5 text-[#C6A15B]/70">·</span>
                <span>{lang === 'bn' ? activeRaga.descriptionBn : activeRaga.descriptionEn}</span>
              </div>
              <div className="text-[11px] text-[#E7CD91]/90 font-bengali-sans">
                {lang === 'bn' ? `সাদা/কালি: ${tonicInfo.traditionalBn}` : `Tonic: ${tonicInfo.traditionalBn}`}
                <span className="mx-1.5">·</span>
                {activeRaga.arohanaBn}
              </div>
            </div>
          </div>

          {/* Interactive Harmonium Keyboard */}
          <div className="p-3 sm:p-5 bg-gradient-to-b from-[#33101B] to-[#1E0910]">
            <HarmoniumKeyboard
              octaveMode={octaveMode}
              transpose={transpose}
              ragaId={ragaId}
              notationMode={notationMode}
              showKeyHints={showKeyHints}
              lang={lang}
              activeNotes={activeNotes}
              guideNotes={guideNotes}
              onNoteOn={handleNoteOn}
              onNoteOff={handleNoteOff}
            />
          </div>

          {/* Collapsible Computer Keyboard Mapping Guide */}
          {showKeyHelp ? (
            <div className="px-5 py-4 bg-[#1E0A12] border-t border-[#C6A15B]/35 space-y-3 text-xs text-[#F3EAD7]/90">
              <div className="flex items-center justify-between">
                <h3 className="font-serif-display font-semibold text-[#E7CD91]">
                  {lang === 'bn' ? 'কম্পিউটার কীবোর্ড ম্যাপিং' : 'Computer Keyboard Controls'}
                </h3>
                <span className="text-[11px] text-[#E7CD91]/80">
                  {lang === 'bn' ? 'Space = বেলো পাম্প' : 'Spacebar = Pump Bellows'}
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {(
                  [
                    ['lower', lang === 'bn' ? 'মন্দ্র সপ্তক (C3–B3)' : 'Lower Octave (C3–B3)'],
                    ['middle', lang === 'bn' ? 'মধ্য সপ্তক (C4–B4)' : 'Middle Octave (C4–B4)'],
                    ['upper', lang === 'bn' ? 'তার সপ্তক (C5–C6)' : 'Upper Octave (C5–C6)'],
                  ] as const
                ).map(([group, title]) => (
                  <div key={group} className="p-3 rounded bg-[#2A0E17] border border-[#C6A15B]/25 space-y-1.5">
                    <p className="text-[11px] font-semibold text-[#E7CD91]">{title}</p>
                    <p className="font-mono text-[11px] text-[#F3EAD7]/85 leading-relaxed">
                      {KEYBOARD_BINDINGS.filter((b) => b.octaveGroup === group)
                        .map((b) => b.keyLabel)
                        .join('  ')}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </section>

        {/* Preset Bengali Songs & Guided Practice Library */}
        <HarmoniumSongLibrary
          songs={songs}
          selectedSongId={selectedSongId}
          selectedLineIdx={selectedLineIdx}
          activeTokenIdx={activeTokenIdx}
          isPlaying={isPlaying}
          isPaused={isPaused}
          practiceMode={practiceMode}
          playbackSpeed={playbackSpeed}
          transpose={transpose}
          lang={lang}
          onSelectSong={handleSelectSong}
          onSelectLine={(idx) => {
            stopDemoPlayback();
            setSelectedLineIdx(idx);
            setActiveTokenIdx(null);
            setIsPlaying(false);
            setIsPaused(false);
          }}
          onPlay={handlePlaySong}
          onPause={handlePauseSong}
          onRestart={handleRestartSong}
          onChangePracticeMode={(mode) => {
            stopDemoPlayback();
            setPracticeMode(mode);
            setIsPlaying(false);
            setIsPaused(false);
            setActiveTokenIdx(null);
          }}
          onChangeSpeed={setPlaybackSpeed}
          onAuditionNote={handleAuditionNote}
        />
      </div>
    </div>
  );
}
