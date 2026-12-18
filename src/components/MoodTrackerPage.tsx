import React, { useEffect, useState } from 'react';
import { Calendar, Sparkles } from 'lucide-react';
import { MOODS } from '../i18n';
import type { MoodLog, PageId, User } from '../types';
import { apiFetch } from '../utils/api';

interface MoodTrackerPageProps {
  user: User | null;
  onOpenAuth: () => void;
  onNavigate: (page: PageId) => void;
}

const GENTLE_SUGGESTIONS: Record<string, { message: string; actionLabel: string; target: PageId }> = {
  Happy: {
    message: 'Savor what brought warmth today—capturing a gratitude note helps anchor good memories.',
    actionLabel: 'Save in Journal',
    target: 'journal',
  },
  Calm: {
    message: 'Enjoy this steady stillness. You might pair it with soft piano or a quiet walk.',
    actionLabel: 'Listen to Healing Music',
    target: 'music',
  },
  Excited: {
    message: 'Channel positive energy gently—movement or creative reflection keeps balance.',
    actionLabel: 'Explore Daily Peace',
    target: 'daily-peace',
  },
  Tired: {
    message: 'Rest is productive. Lower your expectations for today and hydrate softly.',
    actionLabel: 'Sleep & Relax Sounds',
    target: 'music',
  },
  Stressed: {
    message: 'Your nervous system may welcome slow exhales and a brief step away from screens.',
    actionLabel: 'Try Guided Breathing',
    target: 'yoga',
  },
  Sad: {
    message: 'It is okay to feel low. Expressing feelings anonymously or with a caring companion can lighten the load.',
    actionLabel: 'Talk to HealSpace AI',
    target: 'ai',
  },
  Confused: {
    message: 'You do not have to figure everything out at once. Let thoughts settle by the riverbank.',
    actionLabel: 'Enter Ganga Ke Kinare',
    target: 'ganga',
  },
  Overwhelmed: {
    message: 'Shrink the horizon to just the next five minutes. Breathe slowly and soften your shoulders.',
    actionLabel: 'Guided Breathing',
    target: 'yoga',
  },
};

export const MoodTrackerPage: React.FC<MoodTrackerPageProps> = ({ user, onOpenAuth, onNavigate }) => {
  const [moods, setMoods] = useState<MoodLog[]>([]);
  const [selectedMood, setSelectedMood] = useState<string>('Calm');
  const [intensity, setIntensity] = useState<number>(3);
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');

  useEffect(() => {
    if (!user) return;
    void (async () => {
      try {
        const res = await apiFetch<{ moods: MoodLog[] }>('/api/moods');
        setMoods(res.moods);
      } catch {
        // Ignore
      }
    })();
  }, [user?.id]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onOpenAuth();
      return;
    }
    setSaving(true);
    setSavedMsg('');
    try {
      const today = new Date().toISOString().slice(0, 10);
      const res = await apiFetch<{ mood: MoodLog }>('/api/moods', {
        method: 'POST',
        body: JSON.stringify({ mood: selectedMood, intensity, note, loggedDate: today }),
      });
      setMoods((prev) => [res.mood, ...prev]);
      setNote('');
      setSavedMsg('Mood check-in saved gently.');
    } finally {
      setSaving(false);
    }
  };

  // Weekly distribution
  const last7Days = new Date(Date.now() - 6 * 86400000).toISOString().slice(0, 10);
  const weeklyCounts = MOODS.map((m) => ({
    ...m,
    count: moods.filter((log) => log.logged_date >= last7Days && log.mood === m.key).length,
  }));
  const maxWeekly = Math.max(1, ...weeklyCounts.map((w) => w.count));

  // Monthly 30-day grid
  const monthDays = Array.from({ length: 30 }, (_, i) => {
    const d = new Date(Date.now() - (29 - i) * 86400000).toISOString().slice(0, 10);
    const log = moods.find((m) => m.logged_date === d);
    const moodMeta = MOODS.find((m) => m.key === log?.mood);
    return { date: d, log, color: moodMeta?.color || '#EAE5F5', moodName: log?.mood };
  });

  const suggestion = GENTLE_SUGGESTIONS[selectedMood] || GENTLE_SUGGESTIONS.Calm;

  return (
    <div className="max-w-6xl mx-auto px-6 py-8 space-y-8">
      <div>
        <h1 className="font-display text-3xl font-medium text-[#242230]">Mood Tracker & Emotional Patterns</h1>
        <p className="text-sm text-[#5C586E] mt-1">
          Check in with how you feel each day without judgment. Mood patterns are reflections, never medical diagnoses.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Check-in form */}
        <form onSubmit={handleSave} className="lg:col-span-6 rounded-2xl p-6 glass-surface space-y-5">
          <h2 className="font-display text-xl font-medium text-[#242230]">Daily Mood Check-In</h2>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {MOODS.map((m) => {
              const active = selectedMood === m.key;
              return (
                <button
                  type="button"
                  key={m.key}
                  onClick={() => setSelectedMood(m.key)}
                  className={`py-3 px-3 rounded-xl text-xs font-medium transition-all ${
                    active ? 'ring-2 ring-[#6D5BA3] shadow-xs' : 'opacity-85 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: m.softBg, color: m.text }}
                >
                  {m.key}
                </button>
              );
            })}
          </div>

          <div>
            <div className="flex justify-between text-xs text-[#5C586E] mb-1.5">
              <span>Gentle Intensity</span>
              <span className="font-mono tabular-nums">{intensity} / 5</span>
            </div>
            <input
              type="range"
              min={1}
              max={5}
              value={intensity}
              onChange={(e) => setIntensity(Number(e.target.value))}
              className="w-full accent-[#6D5BA3]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#4A465C] mb-1">Personal reflection (optional)</label>
            <textarea
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="What contributed to this feeling today?"
              className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#DCD6EC] text-sm text-[#242230] focus:outline-none focus:ring-2 focus:ring-[#8B7BC7]"
            />
          </div>

          {savedMsg && <p className="text-xs text-[#2D7A67] font-medium">{savedMsg}</p>}

          <button
            type="submit"
            disabled={saving}
            className="w-full py-3 rounded-xl bg-[#6D5BA3] hover:bg-[#5E4D92] text-white text-sm font-medium transition-colors"
          >
            {user ? (saving ? 'Saving...' : 'Save Today’s Check-In') : 'Sign In to Save Mood'}
          </button>
        </form>

        {/* Gentle suggestion + Weekly chart */}
        <div className="lg:col-span-6 space-y-6">
          <div className="rounded-2xl p-6 bg-gradient-to-br from-[#F2EFF9] to-[#ECF6F3] border border-[#DCD6EC]">
            <div className="flex items-center gap-2 text-xs font-medium text-[#6D5BA3]">
              <Sparkles className="w-4 h-4" /> Gentle Suggestion for {selectedMood}
            </div>
            <p className="mt-2 text-sm text-[#242230] leading-relaxed">{suggestion.message}</p>
            <button
              onClick={() => onNavigate(suggestion.target)}
              className="mt-4 px-4 py-2 rounded-xl bg-white border border-[#DCD6EC] text-xs font-medium text-[#242230] hover:bg-[#FAF8F5]"
            >
              {suggestion.actionLabel} →
            </button>
          </div>

          <div className="rounded-2xl p-6 glass-surface">
            <h3 className="font-display text-lg font-medium text-[#242230] mb-4">Weekly Mood Summary</h3>
            <div className="space-y-2.5">
              {weeklyCounts.map((w) => (
                <div key={w.key} className="flex items-center gap-3 text-xs">
                  <span className="w-24 text-[#4A465C]">{w.key}</span>
                  <div className="flex-1 h-3 rounded-full bg-[#F2EFF9] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{ width: `${(w.count / maxWeekly) * 100}%`, backgroundColor: w.color }}
                    />
                  </div>
                  <span className="w-6 text-right font-mono tabular-nums text-[#5C586E]">{w.count}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 30-day Monthly Visualization */}
      <div className="rounded-2xl p-6 glass-surface">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-[#6D5BA3]" />
            <h2 className="font-display text-xl font-medium text-[#242230]">30-Day Mood Canvas</h2>
          </div>
          <span className="text-xs text-[#6B6680]">{moods.length} recorded check-ins</span>
        </div>

        <div className="grid grid-cols-6 sm:grid-cols-10 lg:grid-cols-15 gap-2">
          {monthDays.map((day) => (
            <div
              key={day.date}
              title={day.moodName ? `${day.date}: ${day.moodName}` : `${day.date}: No check-in`}
              className="p-2 rounded-xl border border-[#EAE5F5] flex flex-col items-center justify-center text-center"
              style={{ backgroundColor: day.log ? day.color : '#FAF8F5' }}
            >
              <span className="font-mono text-[11px] tabular-nums text-[#242230]">
                {day.date.slice(8)}
              </span>
              <span className="text-[10px] text-[#3F3B50] truncate max-w-full mt-0.5">
                {day.moodName || '—'}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
