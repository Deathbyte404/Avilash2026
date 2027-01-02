import React, { useMemo, useRef } from 'react';
import {
  getKeyboardRange,
  getNoteLabel,
  isBlackKey,
  isMidiInRaga,
  MIDI_TO_KEY_LABEL,
  type NotationMode,
  type OctaveMode,
} from '../../utils/harmoniumTheory';

interface HarmoniumKeyboardProps {
  octaveMode: OctaveMode;
  transpose: number;
  ragaId: string;
  notationMode: NotationMode;
  showKeyHints: boolean;
  lang: 'en' | 'bn';
  activeNotes: Set<number>;
  guideNotes: Set<number>;
  onNoteOn: (midi: number) => void;
  onNoteOff: (midi: number) => void;
}

export function HarmoniumKeyboard({
  octaveMode,
  transpose,
  ragaId,
  notationMode,
  showKeyHints,
  lang,
  activeNotes,
  guideNotes,
  onNoteOn,
  onNoteOff,
}: HarmoniumKeyboardProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const pointerNotesRef = useRef<Map<number, number>>(new Map());

  const { whiteKeys, blackKeysWithPos } = useMemo(() => {
    const { startMidi, endMidi } = getKeyboardRange(octaveMode);
    const whites: number[] = [];
    const blacks: Array<{ midi: number; leftPercent: number }> = [];

    for (let m = startMidi; m <= endMidi; m++) {
      if (!isBlackKey(m)) whites.push(m);
    }

    const totalWhites = whites.length;
    for (let m = startMidi; m <= endMidi; m++) {
      if (!isBlackKey(m)) continue;
      // Count white keys strictly below this black key
      let whitesBefore = 0;
      for (let w = startMidi; w < m; w++) {
        if (!isBlackKey(w)) whitesBefore++;
      }
      const leftPercent = (whitesBefore / totalWhites) * 100;
      blacks.push({ midi: m, leftPercent });
    }

    return { whiteKeys: whites, blackKeysWithPos: blacks };
  }, [octaveMode]);

  const handlePointerDown = (e: React.PointerEvent, midi: number) => {
    e.preventDefault();
    e.stopPropagation();
    const prev = pointerNotesRef.current.get(e.pointerId);
    if (prev !== undefined && prev !== midi) {
      onNoteOff(prev);
    }
    pointerNotesRef.current.set(e.pointerId, midi);
    onNoteOn(midi);
    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch {
      // ignore pointer capture issues on older browsers
    }
  };

  const handlePointerEnd = (e: React.PointerEvent) => {
    const prev = pointerNotesRef.current.get(e.pointerId);
    if (prev !== undefined) {
      pointerNotesRef.current.delete(e.pointerId);
      onNoteOff(prev);
    }
  };

  const scrollToZone = (fraction: number) => {
    const el = scrollRef.current;
    if (!el) return;
    const target = Math.max(0, (el.scrollWidth - el.clientWidth) * fraction);
    el.scrollTo({ left: target, behavior: 'smooth' });
  };

  const minKeyWidthPx = octaveMode === 2 ? 54 : octaveMode === 3 ? 46 : 42;
  const keyboardMinWidth = whiteKeys.length * minKeyWidthPx;
  const blackWidthPercent = (100 / whiteKeys.length) * 0.62;

  return (
    <div className="space-y-2">
      {/* Mobile / Narrow Viewport Quick Octave Scroll */}
      <div className="flex items-center justify-between gap-2 text-[11px] text-[#E7CD91]/90 lg:hidden">
        <span>{lang === 'bn' ? 'সপ্তকে যান:' : 'Jump octave:'}</span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => scrollToZone(0)}
            className="px-2.5 py-1 rounded bg-[#3D1425] border border-[#C6A15B]/45 hover:bg-[#641E32] text-[#F8F3E9] cursor-pointer"
          >
            {lang === 'bn' ? 'মন্দ্র' : 'Low'}
          </button>
          <button
            type="button"
            onClick={() => scrollToZone(0.45)}
            className="px-2.5 py-1 rounded bg-[#3D1425] border border-[#C6A15B]/45 hover:bg-[#641E32] text-[#F8F3E9] cursor-pointer"
          >
            {lang === 'bn' ? 'মধ্য' : 'Mid'}
          </button>
          <button
            type="button"
            onClick={() => scrollToZone(1)}
            className="px-2.5 py-1 rounded bg-[#3D1425] border border-[#C6A15B]/45 hover:bg-[#641E32] text-[#F8F3E9] cursor-pointer"
          >
            {lang === 'bn' ? 'তার' : 'High'}
          </button>
        </div>
      </div>

      {/* Scrollable Keyboard Well */}
      <div
        ref={scrollRef}
        className="w-full overflow-x-auto pb-2 select-none touch-none rounded-md"
        style={{ WebkitOverflowScrolling: 'touch' }}
      >
        <div
          className="relative h-[220px] sm:h-[250px] bg-[#1E0A0E] p-1.5 sm:p-2 rounded-md border-2 border-[#C6A15B]/70 shadow-inner"
          style={{ minWidth: `${keyboardMinWidth}px` }}
          role="group"
          aria-label={lang === 'bn' ? 'হারমোনিয়াম কীবোর্ড' : 'Harmonium Keyboard'}
        >
          {/* Felt rail strip above keys (classic red/burgundy harmonium baize) */}
          <div
            className="h-2.5 w-full bg-gradient-to-b from-[#641E32] via-[#7B1E13] to-[#3D0D0A] rounded-t-sm border-b border-[#C6A15B]/40 mb-0.5"
            aria-hidden="true"
          />

          <div className="relative flex w-full h-[calc(100%-12px)]">
            {/* White Keys (Ivory/Cream wooden harmonium keys) */}
            {whiteKeys.map((midi) => {
              const info = getNoteLabel(midi, transpose, notationMode, lang);
              const inRaga = isMidiInRaga(midi, transpose, ragaId);
              const isPressed = activeNotes.has(midi);
              const isGuide = guideNotes.has(midi);
              const keyHint = MIDI_TO_KEY_LABEL[midi];

              return (
                <button
                  key={midi}
                  type="button"
                  data-midi={midi}
                  aria-label={info.fullLabel}
                  aria-pressed={isPressed}
                  onPointerDown={(e) => handlePointerDown(e, midi)}
                  onPointerUp={handlePointerEnd}
                  onPointerCancel={handlePointerEnd}
                  onContextMenu={(e) => e.preventDefault()}
                  className={`relative flex-1 h-full border border-[#5A4232]/55 rounded-b-[5px] flex flex-col items-center justify-end pb-2.5 px-0.5 transition-transform duration-75 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#C6A15B] focus-visible:z-30 ${
                    isPressed
                      ? 'bg-gradient-to-b from-[#E7CD91] via-[#D8B673] to-[#C6A15B] translate-y-[2px] shadow-inner'
                      : isGuide
                      ? 'bg-gradient-to-b from-[#FFF3C4] via-[#F5DC8E] to-[#E5BD59] ring-2 ring-inset ring-[#641E32]'
                      : inRaga
                      ? 'bg-gradient-to-b from-[#FCF9F2] via-[#F8F3E9] to-[#EAE0CD] hover:from-[#FFFFFF] hover:to-[#F3EAD7]'
                      : 'bg-gradient-to-b from-[#E2DCD2] to-[#CFC7BA] opacity-70'
                  }`}
                >
                  {/* Tonic Sa Brass Dot Marker */}
                  {info.isTonic ? (
                    <span
                      className={`w-2 h-2 rounded-full mb-1.5 ${
                        isPressed ? 'bg-[#3D1425]' : 'bg-[#7B1E13]'
                      }`}
                      aria-hidden="true"
                    />
                  ) : null}

                  {/* Octave tag (মন্দ্র / মধ্য / তার) for crystal-clear distinction */}
                  {notationMode === 'sargam' && info.octaveTag ? (
                    <span
                      className={`text-[9px] leading-none mb-0.5 font-medium ${
                        isPressed
                          ? 'text-[#260B15]'
                          : info.isTonic
                          ? 'text-[#7B1E13]'
                          : 'text-[#5A4A42]/80'
                      }`}
                    >
                      {info.octaveTag}
                    </span>
                  ) : null}

                  {/* Primary Note Label */}
                  <span
                    className={`text-[12px] sm:text-[13px] font-bold leading-tight ${
                      notationMode === 'sargam' && lang === 'bn' ? 'font-bengali-sans' : ''
                    } ${
                      isPressed
                        ? 'text-[#260B15]'
                        : isGuide
                        ? 'text-[#3D1425]'
                        : info.isTonic
                        ? 'text-[#641E32]'
                        : inRaga
                        ? 'text-[#2D2420]'
                        : 'text-[#6A5E56]'
                    }`}
                  >
                    {info.compact}
                  </span>

                  {/* Optional Computer Keyboard Shortcut */}
                  {showKeyHints && keyHint ? (
                    <span
                      className={`mt-1 px-1 py-0.2 rounded text-[9px] font-mono leading-tight ${
                        isPressed
                          ? 'bg-[#260B15]/20 text-[#260B15]'
                          : 'bg-[#3D1425]/10 text-[#5A4A42]'
                      }`}
                    >
                      {keyHint}
                    </span>
                  ) : null}
                </button>
              );
            })}

            {/* Black Keys (Polished Ebony/Rosewood harmonium keys) */}
            {blackKeysWithPos.map(({ midi, leftPercent }) => {
              const info = getNoteLabel(midi, transpose, notationMode, lang);
              const inRaga = isMidiInRaga(midi, transpose, ragaId);
              const isPressed = activeNotes.has(midi);
              const isGuide = guideNotes.has(midi);
              const keyHint = MIDI_TO_KEY_LABEL[midi];

              return (
                <button
                  key={midi}
                  type="button"
                  data-midi={midi}
                  aria-label={info.fullLabel}
                  aria-pressed={isPressed}
                  onPointerDown={(e) => handlePointerDown(e, midi)}
                  onPointerUp={handlePointerEnd}
                  onPointerCancel={handlePointerEnd}
                  onContextMenu={(e) => e.preventDefault()}
                  style={{
                    left: `calc(${leftPercent}% - ${blackWidthPercent / 2}%)`,
                    width: `${blackWidthPercent}%`,
                  }}
                  className={`absolute top-0 h-[62%] z-20 rounded-b-[4px] border border-[#0E0507] flex flex-col items-center justify-end pb-2 px-0.5 transition-transform duration-75 cursor-pointer shadow-lg focus-visible:outline-2 focus-visible:outline-[#C6A15B] ${
                    isPressed
                      ? 'bg-gradient-to-b from-[#9A6E26] via-[#C6A15B] to-[#E7CD91] translate-y-[2px]'
                      : isGuide
                      ? 'bg-gradient-to-b from-[#7B1E13] via-[#9A3412] to-[#C6A15B] ring-2 ring-[#F8F3E9]'
                      : inRaga
                      ? 'bg-gradient-to-b from-[#3A2820] via-[#201613] to-[#120A08] hover:from-[#4C3429]'
                      : 'bg-gradient-to-b from-[#49423E] to-[#322D2B] opacity-75'
                  }`}
                >
                  {info.isTonic ? (
                    <span className="w-1.5 h-1.5 rounded-full bg-[#E7CD91] mb-1" aria-hidden="true" />
                  ) : null}
                  <span
                    className={`text-[10px] sm:text-[11px] font-semibold leading-tight text-center ${
                      notationMode === 'sargam' && lang === 'bn' ? 'font-bengali-sans' : ''
                    } ${isPressed ? 'text-[#1E0A0E]' : 'text-[#F8F3E9]'}`}
                  >
                    {info.compact}
                  </span>
                  {showKeyHints && keyHint ? (
                    <span
                      className={`mt-0.5 text-[8px] font-mono leading-none ${
                        isPressed ? 'text-[#1E0A0E]/80' : 'text-[#E7CD91]/85'
                      }`}
                    >
                      {keyHint}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
