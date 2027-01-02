import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Database,
  Edit2,
  Eye,
  EyeOff,
  Music,
  Plus,
  Save,
  ShieldAlert,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import {
  deleteAdminDoc,
  seedSimulatorSongsToFirestore,
  togglePublishedAdmin,
  upsertAdminDoc,
} from '../../lib/firestoreService';
import { parseSongLineTokens, RAGAS } from '../../utils/harmoniumTheory';
import { formatErrorForUser } from '../../utils/validation';
import type {
  SimulatorRightsStatus,
  SimulatorSong,
  SimulatorSongCategory,
  SimulatorSongLine,
} from '../../types';

const CATEGORIES: SimulatorSongCategory[] = [
  'Rabindra Sangeet',
  'Nazrul Geeti',
  'Baul & Folk',
  'Raga Practice',
  'Alankar & Basics',
  'Patriotic & Cultural',
];

const DIFFICULTIES: Array<SimulatorSong['difficulty']> = [
  'Beginner',
  'Intermediate',
  'Advanced',
];

function createEmptyForm(nextOrder: number): Omit<SimulatorSong, 'id' | 'createdAt' | 'updatedAt'> {
  return {
    titleEn: '',
    titleBn: '',
    composerEn: '',
    composerBn: '',
    category: 'Rabindra Sangeet',
    ragaId: 'bilawal',
    ragaLabel: 'বিলাবল / Bilawal',
    taalLabel: 'কাহারবা / Kaharba',
    tonicMidiOffset: 0,
    tempoBpm: 84,
    difficulty: 'Beginner',
    rightsStatus: 'authorized',
    rightsNoteEn: '',
    rightsNoteBn: '',
    instructionsEn: '',
    instructionsBn: '',
    demoAudioUrl: '',
    lines: [
      {
        labelEn: 'Sthayi — Line 1',
        labelBn: 'স্থায়ী — পংক্তি ১',
        lyrics: '',
        notation: 'S R G M | P D N S\'',
      },
    ],
    orderIndex: nextOrder,
    featured: false,
    published: true,
  };
}

export function AdminSimulatorSongsTab({
  songs,
  onRefresh,
  onFeedback,
}: {
  songs: SimulatorSong[];
  onRefresh: () => Promise<void>;
  onFeedback: (msg: string, isError?: boolean) => void;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<Omit<SimulatorSong, 'id' | 'createdAt' | 'updatedAt'>>(() =>
    createEmptyForm(songs.length + 1)
  );
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | SimulatorSongCategory>('ALL');

  const sortedSongs = useMemo(
    () =>
      [...songs]
        .sort((a, b) => (a.orderIndex ?? 99) - (b.orderIndex ?? 99))
        .filter((s) => categoryFilter === 'ALL' || s.category === categoryFilter),
    [songs, categoryFilter]
  );

  const openNew = () => {
    setEditingId(null);
    setForm(createEmptyForm(songs.length + 1));
    setFormOpen(true);
  };

  const openEdit = (song: SimulatorSong) => {
    setEditingId(song.id);
    setForm({
      titleEn: song.titleEn || '',
      titleBn: song.titleBn || '',
      composerEn: song.composerEn || '',
      composerBn: song.composerBn || '',
      category: song.category,
      ragaId: song.ragaId || 'chromatic',
      ragaLabel: song.ragaLabel || '',
      taalLabel: song.taalLabel || '',
      tonicMidiOffset: typeof song.tonicMidiOffset === 'number' ? song.tonicMidiOffset : 0,
      tempoBpm: typeof song.tempoBpm === 'number' ? song.tempoBpm : 84,
      difficulty: song.difficulty || 'Beginner',
      rightsStatus: song.rightsStatus || 'needs_authorization',
      rightsNoteEn: song.rightsNoteEn || '',
      rightsNoteBn: song.rightsNoteBn || '',
      instructionsEn: song.instructionsEn || '',
      instructionsBn: song.instructionsBn || '',
      demoAudioUrl: song.demoAudioUrl || '',
      lines: Array.isArray(song.lines)
        ? song.lines.map((l) => ({
            labelEn: l.labelEn || '',
            labelBn: l.labelBn || '',
            lyrics: l.lyrics || '',
            notation: l.notation || '',
          }))
        : [],
      orderIndex: typeof song.orderIndex === 'number' ? song.orderIndex : 1,
      featured: Boolean(song.featured),
      published: Boolean(song.published),
    });
    setFormOpen(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const updateLine = (idx: number, patch: Partial<SimulatorSongLine>) => {
    setForm((prev) => ({
      ...prev,
      lines: prev.lines.map((line, i) => (i === idx ? { ...line, ...patch } : line)),
    }));
  };

  const addLine = () => {
    setForm((prev) => ({
      ...prev,
      lines: [
        ...prev.lines,
        {
          labelEn: `Line ${prev.lines.length + 1}`,
          labelBn: `পংক্তি ${prev.lines.length + 1}`,
          lyrics: '',
          notation: '',
        },
      ],
    }));
  };

  const moveLine = (idx: number, dir: -1 | 1) => {
    setForm((prev) => {
      const target = idx + dir;
      if (target < 0 || target >= prev.lines.length) return prev;
      const copy = [...prev.lines];
      const [item] = copy.splice(idx, 1);
      copy.splice(target, 0, item);
      return { ...prev, lines: copy };
    });
  };

  const removeLine = (idx: number) => {
    setForm((prev) => ({
      ...prev,
      lines: prev.lines.filter((_, i) => i !== idx),
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.titleEn.trim() || !form.titleBn.trim()) {
      onFeedback('Please enter both English and Bengali titles.', true);
      return;
    }
    if (!form.composerEn.trim() || !form.composerBn.trim()) {
      onFeedback('Please enter both English and Bengali composer names.', true);
      return;
    }
    if (form.demoAudioUrl && !/^https?:\/\/|^\/assets\/|^\/src\/assets\//.test(form.demoAudioUrl.trim())) {
      onFeedback('Demo audio URL must start with https:// or /assets/.', true);
      return;
    }

    const cleanedLines = form.lines
      .map((l) => ({
        labelEn: (l.labelEn || '').trim().slice(0, 120),
        labelBn: (l.labelBn || '').trim().slice(0, 120),
        lyrics: (l.lyrics || '').trim().slice(0, 400),
        notation: (l.notation || '').trim().slice(0, 600),
      }))
      .filter((l) => l.notation.length > 0 || l.lyrics.length > 0);

    const payload = {
      titleEn: form.titleEn.trim().slice(0, 200),
      titleBn: form.titleBn.trim().slice(0, 240),
      composerEn: form.composerEn.trim().slice(0, 160),
      composerBn: form.composerBn.trim().slice(0, 180),
      category: form.category,
      ragaId: form.ragaId || 'chromatic',
      ragaLabel: form.ragaLabel.trim().slice(0, 120),
      taalLabel: (form.taalLabel || '').trim().slice(0, 120),
      tonicMidiOffset: Math.max(-6, Math.min(6, Math.round(Number(form.tonicMidiOffset) || 0))),
      tempoBpm: Math.max(40, Math.min(200, Math.round(Number(form.tempoBpm) || 84))),
      difficulty: form.difficulty,
      rightsStatus: form.rightsStatus,
      rightsNoteEn: (form.rightsNoteEn || '').trim().slice(0, 600),
      rightsNoteBn: (form.rightsNoteBn || '').trim().slice(0, 600),
      instructionsEn: (form.instructionsEn || '').trim().slice(0, 1200),
      instructionsBn: (form.instructionsBn || '').trim().slice(0, 1200),
      demoAudioUrl: (form.demoAudioUrl || '').trim().slice(0, 1000),
      lines: cleanedLines.slice(0, 60),
      orderIndex: Math.round(Number(form.orderIndex) || 1),
      featured: Boolean(form.featured),
      published: Boolean(form.published),
    };

    setSaving(true);
    try {
      await upsertAdminDoc('simulatorSongs', editingId, payload);
      await onRefresh();
      setFormOpen(false);
      setEditingId(null);
      onFeedback(
        editingId
          ? `Updated "${payload.titleEn}".`
          : `Added "${payload.titleEn}" to the Simulator song library.`
      );
    } catch (err) {
      onFeedback(formatErrorForUser(err), true);
    } finally {
      setSaving(false);
    }
  };

  const handleSeedDefaults = async () => {
    if (
      !window.confirm(
        'Seed the curated AVILASH Simulator song library (verified Rabindra Sangeet, Dwij Bhushan Baul classic, Raga exercises, and editable Nazrul Geeti catalog entries) into Firestore?'
      )
    ) {
      return;
    }
    setSeeding(true);
    try {
      await seedSimulatorSongsToFirestore();
      await onRefresh();
      onFeedback('Curated Simulator song library seeded into Firestore.');
    } catch (err) {
      onFeedback(formatErrorForUser(err), true);
    } finally {
      setSeeding(false);
    }
  };

  const handleDelete = async (song: SimulatorSong) => {
    if (!window.confirm(`Delete "${song.titleEn}" permanently from the Simulator library?`)) return;
    try {
      await deleteAdminDoc('simulatorSongs', song.id);
      await onRefresh();
      onFeedback(`Deleted "${song.titleEn}".`);
    } catch (err) {
      onFeedback(formatErrorForUser(err), true);
    }
  };

  const handleTogglePublish = async (song: SimulatorSong) => {
    try {
      await togglePublishedAdmin('simulatorSongs', song.id, !song.published);
      await onRefresh();
      onFeedback(song.published ? `Unpublished "${song.titleEn}".` : `Published "${song.titleEn}".`);
    } catch (err) {
      onFeedback(formatErrorForUser(err), true);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="bg-[#FCF9F2] border border-[#7B1E13]/25 p-5 sm:p-6 rounded-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-serif-display text-xl font-semibold text-[#3D1425] flex items-center gap-2">
            <Music className="w-5 h-5 text-[#641E32]" />
            Simulator Songs &amp; Swaralipi Library
          </h2>
          <p className="text-xs text-[#5A4A42] mt-1">
            Add, edit, publish, or update authorized Sargam notation for the AVILASH virtual harmonium.
            Supports ASCII (<code className="bg-[#F3EAD7] px-1 rounded">S r R g G M M# P d D n N</code>,{' '}
            <code className="bg-[#F3EAD7] px-1 rounded">,</code>/<code className="bg-[#F3EAD7] px-1 rounded">&apos;</code>{' '}
            octaves, <code className="bg-[#F3EAD7] px-1 rounded">:beats</code>) and Bengali swaras (
            <code className="bg-[#F3EAD7] px-1 rounded font-bengali-sans">সা, কোমল রে, তীব্র মা, তার-সা</code>).
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={seeding}
            onClick={handleSeedDefaults}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#F3EAD7] text-[#3D1425] border border-[#7B1E13]/30 hover:bg-[#E7D8BA] disabled:opacity-60 rounded-md cursor-pointer"
          >
            <Database className="w-3.5 h-3.5" />
            {seeding ? 'Seeding...' : 'Seed Default Song Library'}
          </button>
          <button
            type="button"
            onClick={openNew}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#641E32] text-[#F8F3E9] hover:bg-[#3D1425] rounded-md cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add New Song
          </button>
        </div>
      </div>

      {/* Editor Form */}
      {formOpen ? (
        <form
          onSubmit={handleSave}
          className="bg-[#FCF9F2] border-2 border-[#C6A15B]/60 p-5 sm:p-6 rounded-sm space-y-5"
        >
          <div className="flex items-center justify-between border-b border-[#7B1E13]/20 pb-3">
            <h3 className="font-serif-display text-lg font-semibold text-[#3D1425]">
              {editingId ? 'Edit Simulator Song' : 'Add Simulator Song'}
            </h3>
            <button
              type="button"
              onClick={() => {
                setFormOpen(false);
                setEditingId(null);
              }}
              className="p-1.5 text-[#5A4A42] hover:bg-[#F3EAD7] rounded-md cursor-pointer"
              aria-label="Close form"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="block text-xs font-semibold text-[#3D1425]">
              Song Title (English) *
              <input
                required
                value={form.titleEn}
                onChange={(e) => setForm((p) => ({ ...p, titleEn: e.target.value }))}
                placeholder="e.g., Alo Amar Alo"
                className="mt-1 w-full px-3 py-2 text-sm bg-white border border-[#7B1E13]/25 rounded-md font-normal"
              />
            </label>
            <label className="block text-xs font-semibold text-[#3D1425]">
              Song Title (বাংলা) *
              <input
                required
                value={form.titleBn}
                onChange={(e) => setForm((p) => ({ ...p, titleBn: e.target.value }))}
                placeholder="যেমন: আলো আমার আলো"
                className="mt-1 w-full px-3 py-2 text-sm bg-white border border-[#7B1E13]/25 rounded-md font-normal font-bengali-sans"
              />
            </label>
            <label className="block text-xs font-semibold text-[#3D1425]">
              Composer (English) *
              <input
                required
                value={form.composerEn}
                onChange={(e) => setForm((p) => ({ ...p, composerEn: e.target.value }))}
                placeholder="e.g., Rabindranath Tagore"
                className="mt-1 w-full px-3 py-2 text-sm bg-white border border-[#7B1E13]/25 rounded-md font-normal"
              />
            </label>
            <label className="block text-xs font-semibold text-[#3D1425]">
              Composer (বাংলা) *
              <input
                required
                value={form.composerBn}
                onChange={(e) => setForm((p) => ({ ...p, composerBn: e.target.value }))}
                placeholder="যেমন: রবীন্দ্রনাথ ঠাকুর"
                className="mt-1 w-full px-3 py-2 text-sm bg-white border border-[#7B1E13]/25 rounded-md font-normal font-bengali-sans"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <label className="block text-xs font-semibold text-[#3D1425]">
              Category
              <select
                value={form.category}
                onChange={(e) =>
                  setForm((p) => ({ ...p, category: e.target.value as SimulatorSongCategory }))
                }
                className="mt-1 w-full px-3 py-2 text-sm bg-white border border-[#7B1E13]/25 rounded-md font-normal"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-xs font-semibold text-[#3D1425]">
              Raga Scale Filter
              <select
                value={form.ragaId}
                onChange={(e) => {
                  const chosen = RAGAS.find((r) => r.id === e.target.value);
                  setForm((p) => ({
                    ...p,
                    ragaId: e.target.value,
                    ragaLabel: p.ragaLabel || (chosen ? `${chosen.nameBn} / ${chosen.nameEn}` : ''),
                  }));
                }}
                className="mt-1 w-full px-3 py-2 text-sm bg-white border border-[#7B1E13]/25 rounded-md font-normal"
              >
                {RAGAS.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.nameEn} ({r.nameBn})
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-xs font-semibold text-[#3D1425]">
              Display Raga Label
              <input
                value={form.ragaLabel}
                onChange={(e) => setForm((p) => ({ ...p, ragaLabel: e.target.value }))}
                placeholder="e.g., ইমন / Yaman"
                className="mt-1 w-full px-3 py-2 text-sm bg-white border border-[#7B1E13]/25 rounded-md font-normal"
              />
            </label>
            <label className="block text-xs font-semibold text-[#3D1425]">
              Taal Label
              <input
                value={form.taalLabel || ''}
                onChange={(e) => setForm((p) => ({ ...p, taalLabel: e.target.value }))}
                placeholder="e.g., দাদরা / Dadra"
                className="mt-1 w-full px-3 py-2 text-sm bg-white border border-[#7B1E13]/25 rounded-md font-normal"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <label className="block text-xs font-semibold text-[#3D1425]">
              Difficulty
              <select
                value={form.difficulty}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    difficulty: e.target.value as SimulatorSong['difficulty'],
                  }))
                }
                className="mt-1 w-full px-3 py-2 text-sm bg-white border border-[#7B1E13]/25 rounded-md font-normal"
              >
                {DIFFICULTIES.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-xs font-semibold text-[#3D1425]">
              Tempo (BPM)
              <input
                type="number"
                min={40}
                max={200}
                value={form.tempoBpm}
                onChange={(e) => setForm((p) => ({ ...p, tempoBpm: Number(e.target.value) }))}
                className="mt-1 w-full px-3 py-2 text-sm bg-white border border-[#7B1E13]/25 rounded-md font-normal"
              />
            </label>
            <label className="block text-xs font-semibold text-[#3D1425]">
              Tonic Offset (-6..+6)
              <input
                type="number"
                min={-6}
                max={6}
                value={form.tonicMidiOffset}
                onChange={(e) =>
                  setForm((p) => ({ ...p, tonicMidiOffset: Number(e.target.value) }))
                }
                className="mt-1 w-full px-3 py-2 text-sm bg-white border border-[#7B1E13]/25 rounded-md font-normal"
              />
            </label>
            <label className="block text-xs font-semibold text-[#3D1425]">
              Display Order
              <input
                type="number"
                value={form.orderIndex}
                onChange={(e) => setForm((p) => ({ ...p, orderIndex: Number(e.target.value) }))}
                className="mt-1 w-full px-3 py-2 text-sm bg-white border border-[#7B1E13]/25 rounded-md font-normal"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <label className="block text-xs font-semibold text-[#3D1425]">
              Rights / Authorization Status
              <select
                value={form.rightsStatus}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    rightsStatus: e.target.value as SimulatorRightsStatus,
                  }))
                }
                className="mt-1 w-full px-3 py-2 text-sm bg-white border border-[#7B1E13]/25 rounded-md font-normal"
              >
                <option value="public_domain">Public Domain</option>
                <option value="authorized">Authorized Swaralipi</option>
                <option value="needs_authorization">Needs Authorization (Metadata Only)</option>
              </select>
            </label>
            <label className="block text-xs font-semibold text-[#3D1425] md:col-span-2">
              Optional Authorized Demo Audio URL (MP3/WAV/YouTube/Drive)
              <input
                value={form.demoAudioUrl || ''}
                onChange={(e) => setForm((p) => ({ ...p, demoAudioUrl: e.target.value }))}
                placeholder="https://... (optional)"
                className="mt-1 w-full px-3 py-2 text-sm bg-white border border-[#7B1E13]/25 rounded-md font-normal"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="block text-xs font-semibold text-[#3D1425]">
              Rights Note (English)
              <input
                value={form.rightsNoteEn || ''}
                onChange={(e) => setForm((p) => ({ ...p, rightsNoteEn: e.target.value }))}
                placeholder="e.g., Public domain or authorized by..."
                className="mt-1 w-full px-3 py-2 text-sm bg-white border border-[#7B1E13]/25 rounded-md font-normal"
              />
            </label>
            <label className="block text-xs font-semibold text-[#3D1425]">
              Rights Note (বাংলা)
              <input
                value={form.rightsNoteBn || ''}
                onChange={(e) => setForm((p) => ({ ...p, rightsNoteBn: e.target.value }))}
                placeholder="কপিরাইট বা অনুমোদন সংক্রান্ত তথ্য"
                className="mt-1 w-full px-3 py-2 text-sm bg-white border border-[#7B1E13]/25 rounded-md font-normal font-bengali-sans"
              />
            </label>
            <label className="block text-xs font-semibold text-[#3D1425]">
              Learning Instructions (English)
              <textarea
                rows={2}
                value={form.instructionsEn || ''}
                onChange={(e) => setForm((p) => ({ ...p, instructionsEn: e.target.value }))}
                className="mt-1 w-full px-3 py-2 text-sm bg-white border border-[#7B1E13]/25 rounded-md font-normal"
              />
            </label>
            <label className="block text-xs font-semibold text-[#3D1425]">
              Learning Instructions (বাংলা)
              <textarea
                rows={2}
                value={form.instructionsBn || ''}
                onChange={(e) => setForm((p) => ({ ...p, instructionsBn: e.target.value }))}
                className="mt-1 w-full px-3 py-2 text-sm bg-white border border-[#7B1E13]/25 rounded-md font-normal font-bengali-sans"
              />
            </label>
          </div>

          {/* Line-by-Line Swaralipi Editor */}
          <div className="border-t border-[#7B1E13]/20 pt-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-sm font-serif-display font-semibold text-[#3D1425]">
                  Line-by-Line Sargam Notation ({form.lines.length} lines)
                </h4>
                <p className="text-[11px] text-[#5A4A42]">
                  Leave empty for metadata-only entries awaiting copyright authorization.
                </p>
              </div>
              <button
                type="button"
                onClick={addLine}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-[#F3EAD7] text-[#3D1425] border border-[#7B1E13]/30 hover:bg-[#E7D8BA] rounded-md cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Line
              </button>
            </div>

            {form.lines.map((line, idx) => {
              const parsed = parseSongLineTokens(line.notation, Number(form.tonicMidiOffset) || 0);
              const noteCount = parsed.filter((t) => t.midi !== null).length;
              return (
                <div
                  key={`line-${idx}`}
                  className="p-3.5 bg-[#F8F3E9] border border-[#7B1E13]/20 rounded-sm space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#641E32]">
                      Line {idx + 1} · {noteCount} playable notes parsed
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => moveLine(idx, -1)}
                        disabled={idx === 0}
                        className="p-1 text-[#3D1425] hover:bg-[#E7D8BA] disabled:opacity-30 rounded cursor-pointer"
                        aria-label="Move line up"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveLine(idx, 1)}
                        disabled={idx === form.lines.length - 1}
                        className="p-1 text-[#3D1425] hover:bg-[#E7D8BA] disabled:opacity-30 rounded cursor-pointer"
                        aria-label="Move line down"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeLine(idx)}
                        className="p-1 text-[#7B1E13] hover:bg-[#7B1E13]/10 rounded cursor-pointer"
                        aria-label="Remove line"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <input
                      value={line.labelEn || ''}
                      onChange={(e) => updateLine(idx, { labelEn: e.target.value })}
                      placeholder="Section (EN), e.g. Sthayi — Line 1"
                      className="px-2.5 py-1.5 text-xs bg-white border border-[#7B1E13]/25 rounded"
                    />
                    <input
                      value={line.labelBn || ''}
                      onChange={(e) => updateLine(idx, { labelBn: e.target.value })}
                      placeholder="অংশ (বাংলা), যেমন: স্থায়ী — পংক্তি ১"
                      className="px-2.5 py-1.5 text-xs bg-white border border-[#7B1E13]/25 rounded font-bengali-sans"
                    />
                    <input
                      value={line.lyrics || ''}
                      onChange={(e) => updateLine(idx, { lyrics: e.target.value })}
                      placeholder="Lyrics line (optional)"
                      className="px-2.5 py-1.5 text-xs bg-white border border-[#7B1E13]/25 rounded font-bengali-sans"
                    />
                  </div>
                  <input
                    value={line.notation}
                    onChange={(e) => updateLine(idx, { notation: e.target.value })}
                    placeholder="e.g., G:1.5 P:1.5 P:1 D:1 P:2 | G:1 M:1 R:1 G:1 S:2"
                    className="w-full px-2.5 py-2 text-xs font-mono bg-white border border-[#7B1E13]/30 rounded"
                  />
                  {parsed.length > 0 ? (
                    <div className="flex flex-wrap gap-1 pt-0.5">
                      {parsed.map((tok, tIdx) => (
                        <span
                          key={tIdx}
                          className={`px-1.5 py-0.5 text-[11px] rounded border font-bengali-sans ${
                            tok.midi !== null
                              ? 'bg-[#FCF9F2] border-[#C6A15B]/55 text-[#3D1425]'
                              : 'bg-[#E7D8BA]/50 border-[#7B1E13]/15 text-[#5A4A42]'
                          }`}
                        >
                          {tok.token}
                        </span>
                      ))}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-6 pt-2">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-[#3D1425] cursor-pointer">
              <input
                type="checkbox"
                checked={form.featured}
                onChange={(e) => setForm((p) => ({ ...p, featured: e.target.checked }))}
                className="accent-[#641E32]"
              />
              Featured song
            </label>
            <label className="inline-flex items-center gap-2 text-xs font-medium text-[#3D1425] cursor-pointer">
              <input
                type="checkbox"
                checked={form.published}
                onChange={(e) => setForm((p) => ({ ...p, published: e.target.checked }))}
                className="accent-[#641E32]"
              />
              Published (visible in Simulator)
            </label>
          </div>

          <div className="flex justify-end gap-3 pt-2 border-t border-[#7B1E13]/20">
            <button
              type="button"
              onClick={() => {
                setFormOpen(false);
                setEditingId(null);
              }}
              className="px-4 py-2 text-xs font-medium border border-[#7B1E13]/30 text-[#3D1425] rounded-md cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-semibold bg-[#641E32] text-[#F8F3E9] hover:bg-[#3D1425] disabled:opacity-60 rounded-md cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Song'}
            </button>
          </div>
        </form>
      ) : null}

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-2">
        {(['ALL', ...CATEGORIES] as const).map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategoryFilter(cat)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
              categoryFilter === cat
                ? 'bg-[#641E32] text-[#F8F3E9] border-[#641E32]'
                : 'bg-[#FCF9F2] text-[#3D1425] border-[#7B1E13]/25 hover:bg-[#F3EAD7]'
            }`}
          >
            {cat === 'ALL' ? `All (${songs.length})` : cat}
          </button>
        ))}
      </div>

      {/* Songs Table */}
      <div className="bg-[#FCF9F2] border border-[#7B1E13]/25 rounded-sm overflow-x-auto">
        {sortedSongs.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <Music className="w-8 h-8 text-[#7B1E13]/45 mx-auto" />
            <p className="text-sm text-[#5A4A42]">
              No songs stored in Firestore yet. The public Simulator is currently showing the built-in
              public-domain starter library. Click <strong>Seed Default Song Library</strong> above to
              manage all songs directly in Firestore.
            </p>
          </div>
        ) : (
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="bg-[#F3EAD7] border-b border-[#7B1E13]/20 text-[#3D1425]">
                <th className="py-3 px-4">#</th>
                <th className="py-3 px-4">Title / Composer</th>
                <th className="py-3 px-4">Category &amp; Raga</th>
                <th className="py-3 px-4">Rights</th>
                <th className="py-3 px-4">Lines</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#7B1E13]/15">
              {sortedSongs.map((song) => (
                <tr key={song.id} className="hover:bg-[#F8F3E9]/70">
                  <td className="py-3 px-4 tabular-nums text-[#5A4A42]">{song.orderIndex}</td>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-1.5 font-semibold text-[#202020]">
                      {song.featured ? <Star className="w-3.5 h-3.5 text-[#C6A15B] fill-[#C6A15B]" /> : null}
                      <span>{song.titleEn}</span>
                    </div>
                    <p className="text-xs font-bengali-sans text-[#641E32]">{song.titleBn}</p>
                    <p className="text-[11px] text-[#5A4A42]">
                      {song.composerEn} ({song.composerBn})
                    </p>
                  </td>
                  <td className="py-3 px-4">
                    <p className="font-medium text-[#3D1425]">{song.category}</p>
                    <p className="text-[11px] text-[#5A4A42]">
                      {song.ragaLabel || song.ragaId}
                      {song.taalLabel ? ` · ${song.taalLabel}` : ''}
                    </p>
                  </td>
                  <td className="py-3 px-4">
                    {song.rightsStatus === 'needs_authorization' ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#7B1E13]">
                        <ShieldAlert className="w-3.5 h-3.5" />
                        Pending Auth
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#1E523A]">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {song.rightsStatus === 'public_domain' ? 'Public Domain' : 'Authorized'}
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 tabular-nums text-xs text-[#5A4A42]">
                    {Array.isArray(song.lines) ? song.lines.length : 0}
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap space-x-1">
                    <button
                      type="button"
                      onClick={() => handleTogglePublish(song)}
                      className="inline-flex items-center gap-1 px-2 py-1 text-[11px] border border-[#7B1E13]/25 hover:bg-[#F3EAD7] rounded cursor-pointer"
                      title={song.published ? 'Unpublish' : 'Publish'}
                    >
                      {song.published ? <Eye className="w-3.5 h-3.5 text-[#1E523A]" /> : <EyeOff className="w-3.5 h-3.5 text-[#5A4A42]" />}
                      {song.published ? 'Live' : 'Draft'}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(song)}
                      className="inline-flex items-center gap-1 px-2 py-1 text-[11px] border border-[#7B1E13]/25 hover:bg-[#F3EAD7] rounded cursor-pointer"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(song)}
                      className="inline-flex items-center gap-1 px-2 py-1 text-[11px] text-[#7B1E13] hover:bg-[#7B1E13]/10 rounded cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
