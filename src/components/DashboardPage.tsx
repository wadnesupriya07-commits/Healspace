import React, { useEffect, useState } from 'react';
import { BookOpen, Compass, Heart, Music2, Sparkles, Sun } from 'lucide-react';
import { DAILY_ACTIVITIES, DAILY_INSPIRATIONS, HEALING_TRACKS, MOODS, NATURE_WORLDS } from '../i18n';
import type { DailyActivityLog, HealingTrack, JournalEntry, Language, MoodLog, PageId, User } from '../types';
import { apiFetch } from '../utils/api';
import { NatureAvatar } from './Avatars';

interface DashboardPageProps {
  user: User;
  language: Language;
  onNavigate: (page: PageId) => void;
  onPlayTrack: (track: HealingTrack) => void;
  onOpenPeacefulMoment: () => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  user,
  language,
  onNavigate,
  onPlayTrack,
  onOpenPeacefulMoment,
}) => {
  const [moods, setMoods] = useState<MoodLog[]>([]);
  const [journals, setJournals] = useState<JournalEntry[]>([]);
  const [activities, setActivities] = useState<DailyActivityLog[]>([]);
  const [savingMood, setSavingMood] = useState(false);

  const today = new Date().toISOString().slice(0, 10);
  const inspiration = DAILY_INSPIRATIONS[new Date().getDate() % DAILY_INSPIRATIONS.length];

  useEffect(() => {
    void (async () => {
      try {
        const [mRes, jRes, aRes] = await Promise.all([
          apiFetch<{ moods: MoodLog[] }>('/api/moods'),
          apiFetch<{ entries: JournalEntry[] }>('/api/journal'),
          apiFetch<{ logs: DailyActivityLog[] }>('/api/activities'),
        ]);
        setMoods(mRes.moods);
        setJournals(jRes.entries);
        setActivities(aRes.logs);
      } catch {
        // Handled cleanly in empty states
      }
    })();
  }, [user.id]);

  const handleQuickMood = async (moodKey: string) => {
    setSavingMood(true);
    try {
      const res = await apiFetch<{ mood: MoodLog }>('/api/moods', {
        method: 'POST',
        body: JSON.stringify({ mood: moodKey, intensity: 3, note: '', loggedDate: today }),
      });
      setMoods((prev) => [res.mood, ...prev]);
    } finally {
      setSavingMood(false);
    }
  };

  const todayCompleted = new Set(
    activities.filter((a) => a.completed_date === today).map((a) => a.activity_key)
  );
  const recommendedTrack =
    HEALING_TRACKS.find((t) => t.category === user.preferred_music_category) || HEALING_TRACKS[0];
  const recommendedNature = NATURE_WORLDS[0];

  return (
    <div className="max-w-6xl mx-auto px-6 py-10 space-y-8">
      {/* Welcome Banner */}
      <div className="rounded-3xl p-6 sm:p-8 glass-surface-tint flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <NatureAvatar avatarId={user.avatar_id} size={56} />
          <div>
            <p className="text-xs text-[#6D5BA3] font-medium">Personal Sanctuary</p>
            <h1 className="font-display text-2xl sm:text-3xl font-medium text-[#242230]">
              Welcome softly, {user.nickname}
            </h1>
            <p className="text-sm text-[#5C586E] mt-1">“{inspiration.quote}”</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            onClick={onOpenPeacefulMoment}
            className="px-4 py-2.5 rounded-xl bg-white border border-[#DCD6EC] hover:bg-[#F3F1F8] text-sm font-medium text-[#242230] inline-flex items-center gap-2 whitespace-nowrap"
          >
            <Sun className="w-4 h-4 text-[#2D7A67]" /> Take a Peaceful Moment
          </button>
          <button
            onClick={() => onNavigate('ai')}
            className="px-4 py-2.5 rounded-xl bg-[#6D5BA3] hover:bg-[#5E4D92] text-white text-sm font-medium inline-flex items-center gap-2 whitespace-nowrap"
          >
            <Sparkles className="w-4 h-4" /> Talk to HealSpace AI
          </button>
        </div>
      </div>

      {/* Quick Daily Mood Check-In */}
      <section className="rounded-2xl p-6 glass-surface">
        <div className="flex items-center justify-between gap-4 mb-4">
          <div>
            <h2 className="font-display text-xl font-medium text-[#242230]">How are you arriving today?</h2>
            <p className="text-xs text-[#5C586E]">
              {moods[0] ? `Latest check-in: ${moods[0].mood} · ${moods[0].logged_date}` : 'Tap any feeling to check in gently'}
            </p>
          </div>
          <button onClick={() => onNavigate('mood')} className="text-xs font-medium text-[#6D5BA3] hover:underline">
            View Mood Insights →
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
          {MOODS.map((m) => (
            <button
              key={m.key}
              disabled={savingMood}
              onClick={() => handleQuickMood(m.key)}
              className="px-3 py-2.5 rounded-xl border border-transparent hover:border-[#DCD6EC] text-xs font-medium transition-transform active:scale-95"
              style={{ backgroundColor: m.softBg, color: m.text }}
            >
              {m.key}
            </button>
          ))}
        </div>
      </section>

      {/* Main Dashboard Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* My Daily Peace */}
        <div className="lg:col-span-5 rounded-2xl p-6 glass-surface flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-xl font-medium text-[#242230]">My Daily Peace</h2>
              <span className="text-xs font-mono tabular-nums text-[#2D7A67]">
                {todayCompleted.size} / {DAILY_ACTIVITIES.length} today
              </span>
            </div>
            <ul className="space-y-2.5">
              {DAILY_ACTIVITIES.slice(0, 5).map((act) => {
                const done = todayCompleted.has(act.key);
                return (
                  <li key={act.key} className="flex items-center justify-between text-sm py-1.5 border-b border-[#EFEAF8] last:border-0">
                    <span className={done ? 'text-[#2D7A67] font-medium' : 'text-[#4A465C]'}>
                      {act.label[language]}
                    </span>
                    <span className="text-xs text-[#6B6680]">{done ? 'Completed' : 'Optional'}</span>
                  </li>
                );
              })}
            </ul>
          </div>
          <button
            onClick={() => onNavigate('daily-peace')}
            className="mt-5 w-full py-2.5 rounded-xl bg-[#EAF4F1] hover:bg-[#DCEEE8] text-[#235F50] text-sm font-medium transition-colors"
          >
            Open My Daily Peace
          </button>
        </div>

        {/* Recent Journal Entries */}
        <div className="lg:col-span-7 rounded-2xl p-6 glass-surface flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-xl font-medium text-[#242230]">Recent Private Journal</h2>
              <button onClick={() => onNavigate('journal')} className="text-xs font-medium text-[#6D5BA3] hover:underline">
                Open Journal →
              </button>
            </div>
            {journals.length === 0 ? (
              <div className="py-8 text-center">
                <BookOpen className="w-7 h-7 text-[#8B7BC7] mx-auto mb-2" />
                <p className="text-sm text-[#5C586E]">Your journal is completely private. Write your first reflection whenever you feel ready.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {journals.slice(0, 3).map((entry) => (
                  <div key={entry.id} className="p-3.5 rounded-xl bg-[#FAF8F5] border border-[#EAE5F5]">
                    <div className="flex items-center justify-between text-xs text-[#6B6680]">
                      <span>{entry.mood_tag} · {entry.entry_date}</span>
                    </div>
                    <h3 className="font-medium text-sm text-[#242230] mt-1">{entry.title}</h3>
                    <p className="text-xs text-[#5C586E] mt-1 line-clamp-2">{entry.content}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
          <button
            onClick={() => onNavigate('journal')}
            className="mt-5 w-full py-2.5 rounded-xl bg-[#F2EFF9] hover:bg-[#E7E2F5] text-[#4D3E80] text-sm font-medium transition-colors"
          >
            Write a New Reflection
          </button>
        </div>

        {/* Continue Listening */}
        <div className="lg:col-span-6 rounded-2xl overflow-hidden glass-surface grid grid-cols-1 sm:grid-cols-5 items-stretch">
          <img
            src={recommendedTrack.image}
            alt={recommendedTrack.title}
            referrerPolicy="no-referrer"
            className="sm:col-span-2 w-full h-40 sm:h-full object-cover"
          />
          <div className="sm:col-span-3 p-5 flex flex-col justify-between">
            <div>
              <p className="text-xs text-[#6D5BA3] font-medium">Continue Listening · {recommendedTrack.category}</p>
              <h3 className="font-display text-xl text-[#242230] mt-1">{recommendedTrack.title}</h3>
              <p className="text-xs text-[#5C586E] mt-1">{recommendedTrack.subtitle}</p>
            </div>
            <div className="mt-4 flex gap-2">
              <button
                onClick={() => onPlayTrack(recommendedTrack)}
                className="px-4 py-2 rounded-xl bg-[#6D5BA3] text-white text-xs font-medium inline-flex items-center gap-1.5"
              >
                <Music2 className="w-3.5 h-3.5" /> Play Now
              </button>
              <button
                onClick={() => onNavigate('music')}
                className="px-3 py-2 rounded-xl bg-[#F3F1F8] text-[#242230] text-xs font-medium"
              >
                All Melodies
              </button>
            </div>
          </div>
        </div>

        {/* Recommended Nature & Community */}
        <div className="lg:col-span-6 rounded-2xl overflow-hidden glass-surface grid grid-cols-1 sm:grid-cols-5 items-stretch">
          <img
            src={recommendedNature.image}
            alt={recommendedNature.title}
            referrerPolicy="no-referrer"
            className="sm:col-span-2 w-full h-40 sm:h-full object-cover"
          />
          <div className="sm:col-span-3 p-5 flex flex-col justify-between">
            <div>
              <p className="text-xs text-[#2D7A67] font-medium">Recommended Nature Experience</p>
              <h3 className="font-display text-xl text-[#242230] mt-1">{recommendedNature.title}</h3>
              <p className="text-xs text-[#5C586E] mt-1">{recommendedNature.subtitle}</p>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                onClick={() => onNavigate('ganga')}
                className="px-4 py-2 rounded-xl bg-[#2D7A67] text-white text-xs font-medium inline-flex items-center gap-1.5"
              >
                <Compass className="w-3.5 h-3.5" /> Enter 360° View
              </button>
              <button
                onClick={() => onNavigate('community')}
                className="px-3 py-2 rounded-xl bg-[#EAF4F1] text-[#235F50] text-xs font-medium inline-flex items-center gap-1.5"
              >
                <Heart className="w-3.5 h-3.5" /> Safe Community
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
