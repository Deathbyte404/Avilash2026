export type OctaveMode = 2 | 3 | 4;
export type ReedId = 'bass' | 'male' | 'female';
export type NotationMode = 'sargam' | 'western';

export interface RagaPreset {
  id: string;
  nameEn: string;
  nameBn: string;
  thaatEn: string;
  thaatBn: string;
  timeEn: string;
  timeBn: string;
  /** Pitch classes relative to Sa (0 = Sa, 1 = komal Re, ..., 11 = shuddha Ni) */
  pitchClasses: number[];
  arohanaBn: string;
  avarohanaBn: string;
  descriptionEn: string;
  descriptionBn: string;
}

export const RAGAS: RagaPreset[] = [
  {
    id: 'chromatic',
    nameEn: 'All Notes (Chromatic)',
    nameBn: 'সকল স্বর (১২ স্বর)',
    thaatEn: 'Full 12-swara keyboard',
    thaatBn: 'পূর্ণ ১২ স্বরের কীবোর্ড',
    timeEn: 'Anytime',
    timeBn: 'যেকোনো সময়',
    pitchClasses: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
    arohanaBn: 'সা রে♭ রে গা♭ গা মা মা♯ পা ধা♭ ধা নি♭ নি তার সা',
    avarohanaBn: 'তার সা নি নি♭ ধা ধা♭ পা মা♯ মা গা গা♭ রে রে♭ সা',
    descriptionEn: 'Practice freely across all 12 shuddha, komal, and tivra swaras.',
    descriptionBn: 'সকল শুদ্ধ, কোমল ও তীব্র স্বরে মুক্তভাবে অনুশীলন করুন।',
  },
  {
    id: 'bilawal',
    nameEn: 'Bilawal',
    nameBn: 'বিলাবল',
    thaatEn: 'Bilawal Thaat',
    thaatBn: 'বিলাবল ঠাট',
    timeEn: 'Morning',
    timeBn: 'প্রাতঃকাল',
    pitchClasses: [0, 2, 4, 5, 7, 9, 11],
    arohanaBn: 'সা রে গা মা পা ধা নি তার সা',
    avarohanaBn: 'তার সা নি ধা পা মা গা রে সা',
    descriptionEn: 'Bright morning scale using all seven shuddha (natural) swaras.',
    descriptionBn: 'সাতটি শুদ্ধ স্বরের উজ্জ্বল প্রাতঃকালীন রাগ—শুরুর অনুশীলনের জন্য আদর্শ।',
  },
  {
    id: 'yaman',
    nameEn: 'Yaman',
    nameBn: 'ইমন (কল্যাণ)',
    thaatEn: 'Kalyan Thaat',
    thaatBn: 'কল্যাণ ঠাট',
    timeEn: 'Evening',
    timeBn: 'সন্ধ্যাকাল',
    pitchClasses: [0, 2, 4, 6, 7, 9, 11],
    arohanaBn: 'মন্দ্র নি রে গা মা♯ পা ধা নি তার সা',
    avarohanaBn: 'তার সা নি ধা পা মা♯ গা রে সা',
    descriptionEn: 'Graceful evening raga distinguished by tivra Ma (মা♯).',
    descriptionBn: 'তীব্র মা (মা♯) যুক্ত মধুর সন্ধ্যাকালীন রাগ—বহু রবীন্দ্রসংগীতের ভিত্তি।',
  },
  {
    id: 'khamaj',
    nameEn: 'Khamaj',
    nameBn: 'খামাজ',
    thaatEn: 'Khamaj Thaat',
    thaatBn: 'খামাজ ঠাট',
    timeEn: 'Late Evening',
    timeBn: 'রাত্রি প্রথম প্রহর',
    pitchClasses: [0, 2, 4, 5, 7, 9, 10],
    arohanaBn: 'সা গা মা পা ধা নি তার সা',
    avarohanaBn: 'তার সা নি♭ ধা পা মা গা রে সা',
    descriptionEn: 'Sweet, expressive raga featuring komal Ni (নি♭) in descent.',
    descriptionBn: 'কোমল নি (নি♭) যুক্ত কোমল ও প্রাণবন্ত রাগ—লোক ও গীতিসংগীতে প্রিয়।',
  },
  {
    id: 'kafi',
    nameEn: 'Kafi',
    nameBn: 'কাফি',
    thaatEn: 'Kafi Thaat',
    thaatBn: 'কাফি ঠাট',
    timeEn: 'Night',
    timeBn: 'রাত্রিকাল',
    pitchClasses: [0, 2, 3, 5, 7, 9, 10],
    arohanaBn: 'সা রে গা♭ মা পা ধা নি♭ তার সা',
    avarohanaBn: 'তার সা নি♭ ধা পা মা গা♭ রে সা',
    descriptionEn: 'Earthly, serene raga with komal Ga (গা♭) and komal Ni (নি♭).',
    descriptionBn: 'কোমল গা (গা♭) ও কোমল নি (নি♭) সমৃদ্ধ ভাবগম্ভীর রাগ।',
  },
  {
    id: 'bhairavi',
    nameEn: 'Bhairavi',
    nameBn: 'ভৈরবী',
    thaatEn: 'Bhairavi Thaat',
    thaatBn: 'ভৈরবী ঠাট',
    timeEn: 'Early Morning / Finale',
    timeBn: 'ভোর / অনুষ্ঠানের সমাপ্তি',
    pitchClasses: [0, 1, 3, 5, 7, 8, 10],
    arohanaBn: 'সা রে♭ গা♭ মা পা ধা♭ নি♭ তার সা',
    avarohanaBn: 'তার সা নি♭ ধা♭ পা মা গা♭ রে♭ সা',
    descriptionEn: 'Deeply emotive raga with komal Re, Ga, Dha, and Ni.',
    descriptionBn: 'কোমল রে, গা, ধা ও নি যুক্ত আবেগময় চিরসবুজ রাগ।',
  },
  {
    id: 'bhairav',
    nameEn: 'Bhairav',
    nameBn: 'ভৈরব',
    thaatEn: 'Bhairav Thaat',
    thaatBn: 'ভৈরব ঠাট',
    timeEn: 'Dawn',
    timeBn: 'ঊষাকাল',
    pitchClasses: [0, 1, 4, 5, 7, 8, 11],
    arohanaBn: 'সা রে♭ গা মা পা ধা♭ নি তার সা',
    avarohanaBn: 'তার সা নি ধা♭ পা মা গা রে♭ সা',
    descriptionEn: 'Majestic dawn raga combining komal Re (রে♭) and komal Dha (ধা♭).',
    descriptionBn: 'কোমল রে (রে♭) ও কোমল ধা (ধা♭) যুক্ত গম্ভীর প্রভাতী রাগ।',
  },
  {
    id: 'bhupali',
    nameEn: 'Bhupali',
    nameBn: 'ভূপালী',
    thaatEn: 'Kalyan Thaat (Pentatonic)',
    thaatBn: 'কল্যাণ ঠাট (ঔড়ব)',
    timeEn: 'Evening',
    timeBn: 'সন্ধ্যাকাল',
    pitchClasses: [0, 2, 4, 7, 9],
    arohanaBn: 'সা রে গা পা ধা তার সা',
    avarohanaBn: 'তার সা ধা পা গা রে সা',
    descriptionEn: 'Peaceful five-note raga omitting Ma and Ni.',
    descriptionBn: 'মা ও নি বর্জিত শান্ত ও সহজ পাঁচ-স্বরের রাগ—শিশুদের শেখার জন্য চমৎকার।',
  },
  {
    id: 'malkauns',
    nameEn: 'Malkauns',
    nameBn: 'মালকোষ',
    thaatEn: 'Bhairavi Thaat (Pentatonic)',
    thaatBn: 'ভৈরবী ঠাট (ঔড়ব)',
    timeEn: 'Late Night',
    timeBn: 'গভীর রাত্রি',
    pitchClasses: [0, 3, 5, 8, 10],
    arohanaBn: 'সা গা♭ মা ধা♭ নি♭ তার সা',
    avarohanaBn: 'তার সা নি♭ ধা♭ মা গা♭ সা',
    descriptionEn: 'Meditative five-note night raga omitting Re and Pa.',
    descriptionBn: 'রে ও পা বর্জিত গভীর ও ধ্যানমগ্ন পাঁচ-স্বরের রাগ।',
  },
];

export const WESTERN_NOTE_NAMES = [
  'C',
  'C#',
  'D',
  'D#',
  'E',
  'F',
  'F#',
  'G',
  'G#',
  'A',
  'A#',
  'B',
] as const;

export const BLACK_PITCH_CLASSES = new Set([1, 3, 6, 8, 10]);

export const SARGAM_BN_SHORT = [
  'সা',
  'রে♭',
  'রে',
  'গা♭',
  'গা',
  'মা',
  'মা♯',
  'পা',
  'ধা♭',
  'ধা',
  'নি♭',
  'নি',
] as const;

export const SARGAM_EN_SHORT = [
  'Sa',
  're',
  'Re',
  'ga',
  'Ga',
  'Ma',
  'Ma#',
  'Pa',
  'dha',
  'Dha',
  'ni',
  'Ni',
] as const;

export const SARGAM_BN_FULL = [
  'সা',
  'কোমল রে',
  'শুদ্ধ রে',
  'কোমল গা',
  'শুদ্ধ গা',
  'শুদ্ধ মা',
  'তীব্র মা',
  'পা',
  'কোমল ধা',
  'শুদ্ধ ধা',
  'কোমল নি',
  'শুদ্ধ নি',
] as const;

export const TONIC_KEY_LABELS: Array<{ offset: number; western: string; traditionalBn: string }> = [
  { offset: -6, western: 'F#', traditionalBn: 'কালি ৩ (F#)' },
  { offset: -5, western: 'G', traditionalBn: 'সাদা ৫ (G)' },
  { offset: -4, western: 'G#', traditionalBn: 'কালি ৪ (G#)' },
  { offset: -3, western: 'A', traditionalBn: 'সাদা ৬ (A)' },
  { offset: -2, western: 'A#', traditionalBn: 'কালি ৫ (A#)' },
  { offset: -1, western: 'B', traditionalBn: 'সাদা ৭ (B)' },
  { offset: 0, western: 'C', traditionalBn: 'সাদা ১ (C)' },
  { offset: 1, western: 'C#', traditionalBn: 'কালি ১ (C#)' },
  { offset: 2, western: 'D', traditionalBn: 'সাদা ২ (D)' },
  { offset: 3, western: 'D#', traditionalBn: 'কালি ২ (D#)' },
  { offset: 4, western: 'E', traditionalBn: 'সাদা ৩ (E)' },
  { offset: 5, western: 'F', traditionalBn: 'সাদা ৪ (F)' },
  { offset: 6, western: 'F#', traditionalBn: 'কালি ৩ (F#)' },
];

export const DEFAULT_TONIC_MIDI = 60; // C4 (Madhya Sa)

export function clampTranspose(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(-6, Math.min(6, Math.round(value)));
}

export function getTonicLabel(transpose: number): { western: string; traditionalBn: string } {
  const clamped = clampTranspose(transpose);
  return TONIC_KEY_LABELS.find((t) => t.offset === clamped) || TONIC_KEY_LABELS[6];
}

export function getRagaById(ragaId: string | undefined): RagaPreset {
  return RAGAS.find((r) => r.id === ragaId) || RAGAS[0];
}

export function getKeyboardRange(octaveMode: OctaveMode): { startMidi: number; endMidi: number } {
  if (octaveMode === 2) return { startMidi: 48, endMidi: 72 }; // C3..C5 (25 keys)
  if (octaveMode === 4) return { startMidi: 36, endMidi: 84 }; // C2..C6 (49 keys)
  return { startMidi: 48, endMidi: 84 }; // C3..C6 (37 keys)
}

export function midiToFrequency(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export function isBlackKey(midi: number): boolean {
  const pc = ((midi % 12) + 12) % 12;
  return BLACK_PITCH_CLASSES.has(pc);
}

export interface OctaveMeta {
  index: number; // -1 = Mandra, 0 = Madhya, +1 = Tar, +2 = Ati-Tar
  labelBn: string;
  labelEn: string;
  marker: string;
}

export function getSargamOctaveMeta(relativeSemitones: number): OctaveMeta {
  const oct = Math.floor(relativeSemitones / 12);
  if (oct <= -2) {
    return { index: oct, labelBn: 'অতি-মন্দ্র', labelEn: 'Ati-Mandra', marker: '↓↓' };
  }
  if (oct === -1) {
    return { index: -1, labelBn: 'মন্দ্র', labelEn: 'Mandra', marker: '̣' };
  }
  if (oct === 0) {
    return { index: 0, labelBn: 'মধ্য', labelEn: 'Madhya', marker: '' };
  }
  if (oct === 1) {
    return { index: 1, labelBn: 'তার', labelEn: 'Tar (Boro)', marker: '̇' };
  }
  return { index: oct, labelBn: 'অতি-তার', labelEn: 'Ati-Tar', marker: '↑↑' };
}

export interface KeyNoteLabel {
  midi: number;
  pitchClassRel: number;
  isTonic: boolean;
  isBlack: boolean;
  compact: string;
  octaveTag: string;
  fullLabel: string;
  sargamBn: string;
  western: string;
}

/**
 * Generates clear, unambiguous Bengali Sargam or Western note labels for a MIDI key.
 * Automatically updates when tonic transpose changes.
 */
export function getNoteLabel(
  midi: number,
  transpose: number,
  notationMode: NotationMode,
  lang: 'en' | 'bn' = 'bn'
): KeyNoteLabel {
  const tonicMidi = DEFAULT_TONIC_MIDI + clampTranspose(transpose);
  const rel = midi - tonicMidi;
  const pcRel = ((rel % 12) + 12) % 12;
  const octMeta = getSargamOctaveMeta(rel);

  const westernPc = ((midi % 12) + 12) % 12;
  const westernOct = Math.floor(midi / 12) - 1;
  const western = `${WESTERN_NOTE_NAMES[westernPc]}${westernOct}`;

  const baseBn = SARGAM_BN_SHORT[pcRel];
  const fullBnName = SARGAM_BN_FULL[pcRel];
  const baseEn = SARGAM_EN_SHORT[pcRel];

  const sargamBnFull =
    octMeta.index === 1 && pcRel === 0
      ? 'তার সা (বড় সা)'
      : `${octMeta.labelBn} ${baseBn}`;

  const sargamEnFull =
    octMeta.index === 1 && pcRel === 0
      ? 'Tar Sa (Boro Sa)'
      : `${octMeta.labelEn} ${baseEn}`;

  const compact =
    notationMode === 'western'
      ? western
      : lang === 'bn'
      ? `${baseBn}${octMeta.marker}`
      : `${baseEn}${octMeta.index < 0 ? '̣' : octMeta.index > 0 ? '̇' : ''}`;

  const octaveTag =
    notationMode === 'western'
      ? ''
      : octMeta.index === 0
      ? lang === 'bn'
        ? 'মধ্য'
        : 'Mid'
      : octMeta.index === -1
      ? lang === 'bn'
        ? 'মন্দ্র'
        : 'Low'
      : octMeta.index === 1
      ? lang === 'bn'
        ? 'তার'
        : 'High'
      : lang === 'bn'
      ? octMeta.labelBn
      : octMeta.labelEn;

  const fullLabel =
    notationMode === 'western'
      ? `${western} (${sargamBnFull})`
      : lang === 'bn'
      ? `${sargamBnFull} · ${fullBnName} (${western})`
      : `${sargamEnFull} · ${sargamBnFull} (${western})`;

  return {
    midi,
    pitchClassRel: pcRel,
    isTonic: pcRel === 0,
    isBlack: isBlackKey(midi),
    compact,
    octaveTag,
    fullLabel,
    sargamBn: sargamBnFull,
    western,
  };
}

export function isMidiInRaga(midi: number, transpose: number, ragaId: string): boolean {
  const raga = getRagaById(ragaId);
  const tonicMidi = DEFAULT_TONIC_MIDI + clampTranspose(transpose);
  const pcRel = (((midi - tonicMidi) % 12) + 12) % 12;
  return raga.pitchClasses.includes(pcRel);
}

/**
 * Ergonomic computer keyboard mapping across 3 octaves (C3..B5).
 * Lower octave (C3-B3): Z S X D C V G B H N J M
 * Middle octave (C4-B4): Q 2 W 3 E R 5 T 6 Y 7 U
 * Upper octave (C5-C6): I 9 O 0 P [ = ]
 */
export interface KeyboardShortcutBinding {
  code: string;
  keyLabel: string;
  midi: number;
  octaveGroup: 'lower' | 'middle' | 'upper';
}

export const KEYBOARD_BINDINGS: KeyboardShortcutBinding[] = [
  // Lower octave (C3 = 48 .. B3 = 59)
  { code: 'KeyZ', keyLabel: 'Z', midi: 48, octaveGroup: 'lower' },
  { code: 'KeyS', keyLabel: 'S', midi: 49, octaveGroup: 'lower' },
  { code: 'KeyX', keyLabel: 'X', midi: 50, octaveGroup: 'lower' },
  { code: 'KeyD', keyLabel: 'D', midi: 51, octaveGroup: 'lower' },
  { code: 'KeyC', keyLabel: 'C', midi: 52, octaveGroup: 'lower' },
  { code: 'KeyV', keyLabel: 'V', midi: 53, octaveGroup: 'lower' },
  { code: 'KeyG', keyLabel: 'G', midi: 54, octaveGroup: 'lower' },
  { code: 'KeyB', keyLabel: 'B', midi: 55, octaveGroup: 'lower' },
  { code: 'KeyH', keyLabel: 'H', midi: 56, octaveGroup: 'lower' },
  { code: 'KeyN', keyLabel: 'N', midi: 57, octaveGroup: 'lower' },
  { code: 'KeyJ', keyLabel: 'J', midi: 58, octaveGroup: 'lower' },
  { code: 'KeyM', keyLabel: 'M', midi: 59, octaveGroup: 'lower' },
  // Middle octave (C4 = 60 .. B4 = 71)
  { code: 'KeyQ', keyLabel: 'Q', midi: 60, octaveGroup: 'middle' },
  { code: 'Digit2', keyLabel: '2', midi: 61, octaveGroup: 'middle' },
  { code: 'KeyW', keyLabel: 'W', midi: 62, octaveGroup: 'middle' },
  { code: 'Digit3', keyLabel: '3', midi: 63, octaveGroup: 'middle' },
  { code: 'KeyE', keyLabel: 'E', midi: 64, octaveGroup: 'middle' },
  { code: 'KeyR', keyLabel: 'R', midi: 65, octaveGroup: 'middle' },
  { code: 'Digit5', keyLabel: '5', midi: 66, octaveGroup: 'middle' },
  { code: 'KeyT', keyLabel: 'T', midi: 67, octaveGroup: 'middle' },
  { code: 'Digit6', keyLabel: '6', midi: 68, octaveGroup: 'middle' },
  { code: 'KeyY', keyLabel: 'Y', midi: 69, octaveGroup: 'middle' },
  { code: 'Digit7', keyLabel: '7', midi: 70, octaveGroup: 'middle' },
  { code: 'KeyU', keyLabel: 'U', midi: 71, octaveGroup: 'middle' },
  // Upper octave (C5 = 72 .. C6 = 84)
  { code: 'KeyI', keyLabel: 'I', midi: 72, octaveGroup: 'upper' },
  { code: 'Digit9', keyLabel: '9', midi: 73, octaveGroup: 'upper' },
  { code: 'KeyO', keyLabel: 'O', midi: 74, octaveGroup: 'upper' },
  { code: 'Digit0', keyLabel: '0', midi: 75, octaveGroup: 'upper' },
  { code: 'KeyP', keyLabel: 'P', midi: 76, octaveGroup: 'upper' },
  { code: 'BracketLeft', keyLabel: '[', midi: 77, octaveGroup: 'upper' },
  { code: 'Equal', keyLabel: '=', midi: 78, octaveGroup: 'upper' },
  { code: 'BracketRight', keyLabel: ']', midi: 79, octaveGroup: 'upper' },
  { code: 'KeyA', keyLabel: 'A', midi: 80, octaveGroup: 'upper' },
  { code: 'KeyK', keyLabel: 'K', midi: 81, octaveGroup: 'upper' },
  { code: 'KeyL', keyLabel: 'L', midi: 82, octaveGroup: 'upper' },
  { code: 'Semicolon', keyLabel: ';', midi: 83, octaveGroup: 'upper' },
  { code: 'Quote', keyLabel: "'", midi: 84, octaveGroup: 'upper' },
];

export const CODE_TO_MIDI: Record<string, number> = KEYBOARD_BINDINGS.reduce(
  (acc, item) => {
    acc[item.code] = item.midi;
    return acc;
  },
  {} as Record<string, number>
);

export const MIDI_TO_KEY_LABEL: Record<number, string> = KEYBOARD_BINDINGS.reduce(
  (acc, item) => {
    acc[item.midi] = item.keyLabel;
    return acc;
  },
  {} as Record<number, string>
);

// ---- Song Notation Parser ----
export interface ParsedNoteEvent {
  token: string;
  midi: number | null; // null = rest / hold
  isHold: boolean;
  beats: number;
  labelBn: string;
  labelEn: string;
  isNote: boolean;
}

const ASCII_SWARA_TO_SEMITONE: Record<string, number> = {
  S: 0,
  s: 0,
  r: 1,
  R: 2,
  g: 3,
  G: 4,
  M: 5,
  m: 6,
  'M#': 6,
  'm#': 6,
  P: 7,
  p: 7,
  d: 8,
  D: 9,
  n: 10,
  N: 11,
};

const BN_SWARA_TO_SEMITONE: Record<string, number> = {
  সা: 0,
  'রে♭': 1,
  রে: 2,
  'গা♭': 3,
  গা: 4,
  মা: 5,
  'মা♯': 6,
  পা: 7,
  'ধা♭': 8,
  ধা: 9,
  'নি♭': 10,
  নি: 11,
};

/**
 * Resolves a single Sargam token (ASCII like `S`, `r`, `G'`, `N,`, `M#:2`, or Bengali like `সা`, `তার-সা`, `গা:2`)
 * into a MIDI note relative to the active transpose tonic.
 */
export function resolveNoteTokenToEvent(
  rawToken: string,
  transpose: number
): ParsedNoteEvent | null {
  const token = rawToken.trim();
  if (!token || token === '|' || token === '/') return null;

  let notePart = token;
  let beats = 1;
  const beatMatch = token.match(/^(.+):([0-9]+(?:\.[0-9]+)?)$/);
  if (beatMatch) {
    notePart = beatMatch[1].trim();
    const parsedBeats = Number(beatMatch[2]);
    if (Number.isFinite(parsedBeats) && parsedBeats > 0 && parsedBeats <= 16) {
      beats = parsedBeats;
    }
  }

  if (notePart === '-' || notePart === '_' || notePart === '~' || notePart === '.') {
    return {
      token,
      midi: null,
      isHold: notePart === '-' || notePart === '~',
      beats,
      labelBn: notePart === '-' || notePart === '~' ? '—' : '·',
      labelEn: notePart === '-' || notePart === '~' ? '—' : '·',
      isNote: false,
    };
  }

  let octaveShift = 0;
  let cleanNote = notePart;

  // Prefix octave words for Bengali notation (e.g. মন্দ্র-সা or তার-সা)
  if (/^(মন্দ্র-|mandra-)/i.test(cleanNote)) {
    octaveShift -= 1;
    cleanNote = cleanNote.replace(/^(মন্দ্র-|mandra-)/i, '');
  } else if (/^(তার-|বড়-|বড়-|tar-)/i.test(cleanNote)) {
    octaveShift += 1;
    cleanNote = cleanNote.replace(/^(তার-|বড়-|বড়-|tar-)/i, '');
  } else if (/^(মধ্য-|madhya-)/i.test(cleanNote)) {
    cleanNote = cleanNote.replace(/^(মধ্য-|madhya-)/i, '');
  }

  // Trailing comma/apostrophe octave markers
  while (cleanNote.endsWith(',')) {
    octaveShift -= 1;
    cleanNote = cleanNote.slice(0, -1);
  }
  while (cleanNote.endsWith("'") || cleanNote.endsWith('’') || cleanNote.endsWith('̇')) {
    octaveShift += 1;
    cleanNote = cleanNote.slice(0, -1);
  }
  while (cleanNote.endsWith('̣')) {
    octaveShift -= 1;
    cleanNote = cleanNote.slice(0, -1);
  }

  let semitone: number | undefined;
  if (Object.prototype.hasOwnProperty.call(BN_SWARA_TO_SEMITONE, cleanNote)) {
    semitone = BN_SWARA_TO_SEMITONE[cleanNote];
  } else if (Object.prototype.hasOwnProperty.call(ASCII_SWARA_TO_SEMITONE, cleanNote)) {
    semitone = ASCII_SWARA_TO_SEMITONE[cleanNote];
  }

  if (semitone === undefined) {
    return null;
  }

  const tonicMidi = DEFAULT_TONIC_MIDI + clampTranspose(transpose);
  const midi = Math.max(36, Math.min(84, tonicMidi + semitone + octaveShift * 12));
  const octMeta = getSargamOctaveMeta(midi - tonicMidi);
  const bnBase = SARGAM_BN_SHORT[semitone];
  const enBase = SARGAM_EN_SHORT[semitone];

  return {
    token,
    midi,
    isHold: false,
    beats,
    labelBn: octMeta.index === 0 ? bnBase : `${bnBase}${octMeta.marker}`,
    labelEn: `${octMeta.index < 0 ? 'L·' : octMeta.index > 0 ? 'H·' : ''}${enBase}`,
    isNote: true,
  };
}

/**
 * Parses a space-separated song line into playable MIDI/Sargam events.
 */
export function parseSongLineTokens(notation: string, transpose: number): ParsedNoteEvent[] {
  if (!notation || typeof notation !== 'string') return [];
  const rawTokens = notation
    .replace(/\|/g, ' | ')
    .split(/\s+/)
    .filter(Boolean);

  const events: ParsedNoteEvent[] = [];
  for (const t of rawTokens) {
    const parsed = resolveNoteTokenToEvent(t, transpose);
    if (parsed) events.push(parsed);
  }
  return events;
}
