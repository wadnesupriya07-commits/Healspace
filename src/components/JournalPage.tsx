import React, { useEffect, useState } from 'react';
import { Calendar as CalendarIcon, Edit3, Lock, Plus, Trash2 } from 'lucide-react';
import { MOODS } from '../i18n';
import type { JournalEntry, User } from '../types';
import { apiFetch } from '../utils/api';

interface JournalPageProps {
  user: User | null;
  onOpenAuth: () => void;
}

export const JournalPage: React.FC<JournalPageProps> = ({ user, onOpenAuth }) => {
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [moodTag, setMoodTag] = useState('Calm');
  const [gratitudeNote, setGratitudeNote] = useState('');
  const [entryDate, setEntryDate] = useState(new Date().toISOString().slice(0, 10));
  const [selectedFilterDate, setSelectedFilterDate] = useState<string>('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) return;
    void (async () => {
      try {
        const res = await apiFetch<{ entries: JournalEntry[] }>('/api/journal');
        setEntries(res.entries);
      } catch {
        // Ignore
      }
    })();
  }, [user?.id]);

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setContent('');
    setMoodTag('Calm');
    setGratitudeNote('');
    setEntryDate(new Date().toISOString().slice(0, 10));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onOpenAuth();
      return;
    }
    setError('');
    setSaving(true);
    try {
      if (editingId) {
        const res = await apiFetch<{ entry: JournalEntry }>(`/api/journal/${editingId}`, {
          method: 'PATCH',
          body: JSON.stringify({ title, content, moodTag, gratitudeNote }),
        });
        setEntries((prev) => prev.map((item) => (item.id === editingId ? res.entry : item)));
      } else {
        const res = await apiFetch<{ entry: JournalEntry }>('/api/journal', {
          method: 'POST',
          body: JSON.stringify({ title, content, moodTag, gratitudeNote, entryDate }),
        });
        setEntries((prev) => [res.entry, ...prev]);
      }
      resetForm();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save journal entry.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    await apiFetch(`/api/journal/${id}`, { method: 'DELETE' });
    setEntries((prev) => prev.filter((e) => e.id !== id));
    if (editingId === id) resetForm();
  };

  const startEdit = (entry: JournalEntry) => {
    setEditingId(entry.id);
    setTitle(entry.title);
    setContent(entry.content);
    setMoodTag(entry.mood_tag);
    setGratitudeNote(entry.gratitude_note);
    setEntryDate(entry.entry_date);
  };

  // Current month calendar days
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const entryDates = new Set(entries.map((e) => e.entry_date));

  const visibleEntries = selectedFilterDate
    ? entries.filter((e) => e.entry_date === selectedFilterDate)
    : entries;

  return (
    <div className="max-w-6xl mx-auto px-6 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-medium text-[#242230]">Private Journal & Personal Space</h1>
          <p className="text-sm text-[#5C586E] mt-1 flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-[#2D7A67]" />
            Only you can view, edit, or delete these private thoughts and gratitude notes.
          </p>
        </div>
        {selectedFilterDate && (
          <button
            onClick={() => setSelectedFilterDate('')}
            className="px-3.5 py-2 rounded-xl bg-[#EFEAF8] text-xs font-medium text-[#4A3B7A]"
          >
            Showing {selectedFilterDate} · Clear Filter
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Editor */}
        <form onSubmit={handleSubmit} className="lg:col-span-6 rounded-2xl p-6 glass-surface space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-medium text-[#242230]">
              {editingId ? 'Edit Reflection' : 'New Private Reflection'}
            </h2>
            {editingId && (
              <button type="button" onClick={resetForm} className="text-xs text-[#6D5BA3] hover:underline">
                Cancel Edit
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#4A465C] mb-1">Mood Tag</label>
              <select
                value={moodTag}
                onChange={(e) => setMoodTag(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-white border border-[#DCD6EC] text-sm text-[#242230]"
              >
                {MOODS.map((m) => (
                  <option key={m.key} value={m.key}>
                    {m.key}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A465C] mb-1">Date</label>
              <input
                type="date"
                value={entryDate}
                onChange={(e) => setEntryDate(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-white border border-[#DCD6EC] text-sm text-[#242230]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#4A465C] mb-1">Title</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. A quiet cup of tea after classes"
              className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#DCD6EC] text-sm text-[#242230] focus:outline-none focus:ring-2 focus:ring-[#8B7BC7]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#4A465C] mb-1">Your Thoughts</label>
            <textarea
              rows={5}
              required
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write freely without editing yourself..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#DCD6EC] text-sm text-[#242230] focus:outline-none focus:ring-2 focus:ring-[#8B7BC7]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#4A465C] mb-1">Gratitude Note (optional)</label>
            <input
              type="text"
              value={gratitudeNote}
              onChange={(e) => setGratitudeNote(e.target.value)}
              placeholder="One small thing you appreciate today"
              className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#DCD6EC] text-sm text-[#242230]"
            />
          </div>

          {error && <p className="text-xs text-[#6F3144]">{error}</p>}

          <button
            type="submit"
            disabled={saving}
            className="w-full py-3 rounded-xl bg-[#2D7A67] hover:bg-[#236252] text-white text-sm font-medium inline-flex items-center justify-center gap-2"
          >
            <Plus className="w-4 h-4" />
            <span>{user ? (editingId ? 'Save Changes' : 'Save Privately') : 'Sign In to Save Journal'}</span>
          </button>
        </form>

        {/* Calendar + Entries */}
        <div className="lg:col-span-6 space-y-6">
          {/* Calendar View */}
          <div className="rounded-2xl p-6 glass-surface">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <CalendarIcon className="w-4 h-4 text-[#6D5BA3]" />
                <h3 className="font-display text-lg font-medium text-[#242230]">
                  {now.toLocaleString('en-US', { month: 'long', year: 'numeric' })}
                </h3>
              </div>
              <span className="text-xs text-[#6B6680]">Click a date to filter</span>
            </div>
            <div className="grid grid-cols-7 gap-1.5 text-center">
              {Array.from({ length: daysInMonth }, (_, i) => {
                const dayNum = i + 1;
                const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
                const hasEntry = entryDates.has(iso);
                const selected = selectedFilterDate === iso;
                return (
                  <button
                    key={iso}
                    onClick={() => setSelectedFilterDate(selected ? '' : iso)}
                    className={`py-2 rounded-lg text-xs font-mono tabular-nums transition-colors ${
                      selected
                        ? 'bg-[#6D5BA3] text-white'
                        : hasEntry
                          ? 'bg-[#E5F3EE] text-[#1D5C4B] font-semibold'
                          : 'bg-[#FAF8F5] text-[#5C586E] hover:bg-[#EFEAF8]'
                    }`}
                  >
                    {dayNum}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Saved Entries */}
          <div className="space-y-3">
            {visibleEntries.length === 0 ? (
              <div className="rounded-2xl p-8 glass-surface text-center text-sm text-[#5C586E]">
                {user
                  ? 'No reflections for this selection yet. Your words are always welcome here.'
                  : 'Sign in to keep a private, encrypted-session journal across visits.'}
              </div>
            ) : (
              visibleEntries.map((entry) => (
                <article key={entry.id} className="rounded-2xl p-5 glass-surface space-y-2">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs text-[#6D5BA3] font-medium">
                      {entry.mood_tag} · {entry.entry_date}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => startEdit(entry)}
                        aria-label="Edit reflection"
                        className="p-1.5 rounded-lg text-[#5C586E] hover:bg-[#EFEAF8]"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(entry.id)}
                        aria-label="Delete reflection"
                        className="p-1.5 rounded-lg text-[#8C4A5E] hover:bg-[#FAEEF2]"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <h3 className="font-display text-lg font-medium text-[#242230]">{entry.title}</h3>
                  <p className="text-sm text-[#4A465C] whitespace-pre-wrap leading-relaxed">{entry.content}</p>
                  {entry.gratitude_note && (
                    <p className="pt-2 border-t border-[#EFEAF8] text-xs text-[#2D7A67]">
                      Grateful for: {entry.gratitude_note}
                    </p>
                  )}
                </article>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
