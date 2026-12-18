import React, { useEffect, useState } from 'react';
import { Check, Plus, Sparkles, Trash2 } from 'lucide-react';
import { DAILY_ACTIVITIES, DAILY_INSPIRATIONS } from '../i18n';
import type { DailyActivityLog, Language, User, WellnessGoal } from '../types';
import { apiFetch } from '../utils/api';

interface DailyPeacePageProps {
  user: User | null;
  language: Language;
  onOpenAuth: () => void;
}

export const DailyPeacePage: React.FC<DailyPeacePageProps> = ({ user, language, onOpenAuth }) => {
  const [logs, setLogs] = useState<DailyActivityLog[]>([]);
  const [goals, setGoals] = useState<WellnessGoal[]>([]);
  const [newGoal, setNewGoal] = useState('');
  const [targetPerWeek, setTargetPerWeek] = useState(3);

  const today = new Date().toISOString().slice(0, 10);
  const last7 = new Date(Date.now() - 6 * 86400000).toISOString().slice(0, 10);
  const quote = DAILY_INSPIRATIONS[new Date().getDate() % DAILY_INSPIRATIONS.length];

  useEffect(() => {
    if (!user) return;
    void (async () => {
      try {
        const res = await apiFetch<{ logs: DailyActivityLog[]; goals: WellnessGoal[] }>('/api/activities');
        setLogs(res.logs);
        setGoals(res.goals);
      } catch {
        // Ignore
      }
    })();
  }, [user?.id]);

  const toggleActivity = async (activityKey: string) => {
    if (!user) {
      onOpenAuth();
      return;
    }
    const res = await apiFetch<{ completed: boolean }>('/api/activities/toggle', {
      method: 'POST',
      body: JSON.stringify({ activityKey, date: today }),
    });
    if (res.completed) {
      setLogs((prev) => [{ id: Date.now(), user_id: user.id, activity_key: activityKey, completed_date: today }, ...prev]);
    } else {
      setLogs((prev) => prev.filter((l) => !(l.activity_key === activityKey && l.completed_date === today)));
    }
  };

  const addGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onOpenAuth();
      return;
    }
    if (!newGoal.trim()) return;
    const res = await apiFetch<{ goal: WellnessGoal }>('/api/goals', {
      method: 'POST',
      body: JSON.stringify({ title: newGoal.trim(), targetPerWeek }),
    });
    setGoals((prev) => [res.goal, ...prev]);
    setNewGoal('');
  };

  const removeGoal = async (id: number) => {
    await apiFetch(`/api/goals/${id}`, { method: 'DELETE' });
    setGoals((prev) => prev.filter((g) => g.id !== id));
  };

  const todaySet = new Set(logs.filter((l) => l.completed_date === today).map((l) => l.activity_key));
  const weeklyTotal = logs.filter((l) => l.completed_date >= last7).length;

  return (
    <div className="max-w-6xl mx-auto px-6 py-8 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-medium text-[#242230]">My Daily Peace</h1>
          <p className="text-sm text-[#5C586E] mt-1">
            Gentle everyday practices that nourish mind and body—no streaks, no pressure, only small kind choices.
          </p>
        </div>
        <div className="px-4 py-2.5 rounded-2xl bg-[#EAF4F1] border border-[#CBE4DC] text-xs text-[#235F50]">
          <span className="font-mono tabular-nums font-semibold">{weeklyTotal}</span> gentle moments practiced this week
        </div>
      </div>

      {/* Daily Motivational Message */}
      <div className="rounded-2xl p-6 bg-gradient-to-r from-[#F2EFF9] via-[#FAF8F5] to-[#EAF4F1] border border-[#DCD6EC] flex items-start gap-3.5">
        <Sparkles className="w-5 h-5 text-[#6D5BA3] shrink-0 mt-0.5" />
        <div>
          <p className="font-display text-lg text-[#242230]">“{quote.quote}”</p>
          <p className="text-xs text-[#5C586E] mt-1">{quote.reflection}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* 10 Daily Activities Checklist */}
        <div className="lg:col-span-7 rounded-2xl p-6 glass-surface space-y-3">
          <div className="flex items-center justify-between mb-2">
            <h2 className="font-display text-xl font-medium text-[#242230]">Today’s Gentle Checklist</h2>
            <span className="text-xs font-mono tabular-nums text-[#2D7A67]">
              {todaySet.size} / {DAILY_ACTIVITIES.length} checked
            </span>
          </div>

          <div className="space-y-2">
            {DAILY_ACTIVITIES.map((act) => {
              const done = todaySet.has(act.key);
              const weekCount = logs.filter((l) => l.activity_key === act.key && l.completed_date >= last7).length;
              return (
                <button
                  key={act.key}
                  onClick={() => toggleActivity(act.key)}
                  className={`w-full px-4 py-3 rounded-xl border text-left flex items-center justify-between gap-3 transition-colors ${
                    done
                      ? 'bg-[#EAF4F1] border-[#9CCFC0] text-[#1E5647]'
                      : 'bg-white/90 border-[#EAE5F5] text-[#242230] hover:bg-white'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                        done ? 'bg-[#2D7A67] border-[#2D7A67] text-white' : 'border-[#C5BED8]'
                      }`}
                    >
                      {done && <Check className="w-3.5 h-3.5" />}
                    </span>
                    <span className="text-sm font-medium">{act.label[language]}</span>
                  </div>
                  <span className="text-xs text-[#6B6680] font-mono tabular-nums whitespace-nowrap">
                    {weekCount}x this week
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Personal Wellness Goals */}
        <div className="lg:col-span-5 space-y-6">
          <form onSubmit={addGoal} className="rounded-2xl p-6 glass-surface space-y-4">
            <h2 className="font-display text-xl font-medium text-[#242230]">Personal Wellness Goals</h2>
            <p className="text-xs text-[#5C586E]">
              Set gentle intentions for yourself—adjust or pause them anytime.
            </p>
            <input
              type="text"
              value={newGoal}
              onChange={(e) => setNewGoal(e.target.value)}
              placeholder="e.g. Take a screen-free walk after dinner"
              className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#DCD6EC] text-sm"
            />
            <div className="flex items-center justify-between text-xs text-[#5C586E]">
              <span>Gentle weekly rhythm</span>
              <select
                value={targetPerWeek}
                onChange={(e) => setTargetPerWeek(Number(e.target.value))}
                className="px-2.5 py-1.5 rounded-lg bg-white border border-[#DCD6EC]"
              >
                {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                  <option key={n} value={n}>
                    {n} days / week
                  </option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#6D5BA3] hover:bg-[#5E4D92] text-white text-sm font-medium inline-flex items-center justify-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>{user ? 'Add Personal Goal' : 'Sign In to Save Goals'}</span>
            </button>
          </form>

          <div className="rounded-2xl p-6 glass-surface space-y-3">
            <h3 className="font-display text-lg font-medium text-[#242230]">Active Intentions</h3>
            {goals.length === 0 ? (
              <p className="text-xs text-[#5C586E]">No personal goals added yet.</p>
            ) : (
              goals.map((g) => (
                <div key={g.id} className="p-3.5 rounded-xl bg-white border border-[#EAE5F5] flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-[#242230]">{g.title}</p>
                    <p className="text-xs text-[#2D7A67]">{g.target_per_week} days per week · no pressure</p>
                  </div>
                  <button
                    onClick={() => removeGoal(g.id)}
                    aria-label="Remove goal"
                    className="p-1.5 rounded-lg text-[#8C4A5E] hover:bg-[#FAEEF2]"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
