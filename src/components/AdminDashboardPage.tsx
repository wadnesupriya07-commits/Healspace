import React, { useEffect, useState } from 'react';
import { Download, Lock, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import type { User, WellnessContentItem } from '../types';
import { apiFetch, getAuthToken } from '../utils/api';

interface AdminDashboardPageProps {
  user: User | null;
  onUserUpdated: (user: User) => void;
  onOpenAuth: () => void;
}

interface AdminOverview {
  users: Array<{
    id: number;
    username: string;
    nickname: string;
    role: string;
    age_group: string;
    language: string;
    is_suspended: number;
  }>;
  reports: Array<{
    id: number;
    target_type: string;
    target_id: number;
    reason: string;
    status: string;
    created_at: string;
  }>;
  feelings: Array<{
    id: number;
    anon_alias: string;
    emotion: string;
    content: string;
    status: string;
  }>;
  communityMessages: Array<{
    id: number;
    room_id: string;
    anon_alias: string;
    content: string;
  }>;
  wellnessContent: WellnessContentItem[];
  stats: {
    totalUsers: number;
    totalMoodLogs: number;
    totalJournals: number;
    totalFeelings: number;
    openReports: number;
  };
}

export const AdminDashboardPage: React.FC<AdminDashboardPageProps> = ({
  user,
  onUserUpdated,
  onOpenAuth,
}) => {
  const [adminStatus, setAdminStatus] = useState<{ configured: boolean; envManaged: boolean; isAdmin: boolean } | null>(
    null
  );
  const [passcode, setPasscode] = useState('');
  const [claimError, setClaimError] = useState('');
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [tab, setTab] = useState<'reports' | 'users' | 'content' | 'community'>('reports');

  // New wellness item form
  const [newSection, setNewSection] = useState('yoga');
  const [newCategory, setNewCategory] = useState('Beginner Yoga');
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newDuration, setNewDuration] = useState(5);

  const loadStatusAndData = async () => {
    const st = await apiFetch<{ configured: boolean; envManaged: boolean; isAdmin: boolean }>('/api/admin/status');
    setAdminStatus(st);
    if (st.isAdmin) {
      const ov = await apiFetch<AdminOverview>('/api/admin/overview');
      setOverview(ov);
    }
  };

  useEffect(() => {
    void loadStatusAndData();
  }, [user?.id, user?.role]);

  const handleClaimOrUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onOpenAuth();
      return;
    }
    setClaimError('');
    try {
      const res = await apiFetch<{ user: User }>('/api/admin/claim', {
        method: 'POST',
        body: JSON.stringify({ passcode }),
      });
      onUserUpdated(res.user);
      setPasscode('');
      await loadStatusAndData();
    } catch (err) {
      setClaimError(err instanceof Error ? err.message : 'Unable to unlock administrator panel.');
    }
  };

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-6 py-16 text-center space-y-4">
        <Lock className="w-8 h-8 text-[#6D5BA3] mx-auto" />
        <h1 className="font-display text-2xl font-medium text-[#242230]">Administrator Sanctuary</h1>
        <p className="text-sm text-[#5C586E]">Sign in first to verify administrator access.</p>
        <button onClick={onOpenAuth} className="px-6 py-2.5 rounded-xl bg-[#6D5BA3] text-white text-sm font-medium">
          Sign In
        </button>
      </div>
    );
  }

  if (user.role !== 'admin') {
    return (
      <div className="max-w-md mx-auto px-6 py-14">
        <form onSubmit={handleClaimOrUnlock} className="rounded-2xl p-6 glass-surface space-y-4">
          <div className="flex items-center gap-2 text-[#6D5BA3]">
            <ShieldCheck className="w-5 h-5" />
            <h1 className="font-display text-2xl font-medium text-[#242230]">
              {adminStatus?.configured ? 'Unlock Admin Panel' : 'Set Up Admin Sanctuary'}
            </h1>
          </div>
          <p className="text-xs text-[#5C586E] leading-relaxed">
            {adminStatus?.configured
              ? 'Enter the administrator passcode to manage moderation, users, and wellness content.'
              : 'No administrator passcode has been configured yet. Choose a passcode (min 6 characters) to claim administrator access for this workspace.'}
          </p>
          <input
            type="password"
            required
            minLength={6}
            value={passcode}
            onChange={(e) => setPasscode(e.target.value)}
            placeholder="Administrator passcode"
            className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#DCD6EC] text-sm"
          />
          {claimError && <p className="text-xs text-[#6F3144]">{claimError}</p>}
          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-[#6D5BA3] hover:bg-[#5E4D92] text-white text-sm font-medium"
          >
            {adminStatus?.configured ? 'Verify Passcode' : 'Claim Admin Access'}
          </button>
        </form>
      </div>
    );
  }

  if (!overview) {
    return <div className="max-w-6xl mx-auto px-6 py-12 text-sm text-[#5C586E]">Loading administrator overview...</div>;
  }

  const updateReportStatus = async (id: number, status: 'resolved' | 'dismissed') => {
    await apiFetch(`/api/admin/reports/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) });
    await loadStatusAndData();
  };

  const toggleSuspend = async (targetUserId: number, suspended: boolean) => {
    await apiFetch(`/api/admin/users/${targetUserId}/suspend`, {
      method: 'PATCH',
      body: JSON.stringify({ suspended }),
    });
    await loadStatusAndData();
  };

  const deleteFeeling = async (id: number) => {
    await apiFetch(`/api/admin/feelings/${id}`, { method: 'DELETE' });
    await loadStatusAndData();
  };

  const deleteCommunityMsg = async (id: number) => {
    await apiFetch(`/api/admin/community-messages/${id}`, { method: 'DELETE' });
    await loadStatusAndData();
  };

  const addWellnessItem = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/admin/wellness-content', {
      method: 'POST',
      body: JSON.stringify({
        section: newSection,
        category: newCategory,
        title: newTitle,
        description: newDesc,
        durationMin: newDuration,
        level: 'Beginner',
      }),
    });
    setNewTitle('');
    setNewDesc('');
    await loadStatusAndData();
  };

  const deleteWellnessItem = async (id: number) => {
    await apiFetch(`/api/admin/wellness-content/${id}`, { method: 'DELETE' });
    await loadStatusAndData();
  };

  const downloadDeployZip = async () => {
    const token = getAuthToken();
    const res = await fetch('/api/admin/export-zip', {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'healspace-deploy.zip';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-6xl mx-auto px-6 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-medium text-[#242230]">Admin Sanctuary & Moderation</h1>
          <p className="text-sm text-[#5C586E] mt-1">
            Role-based management of community safety reports, member accounts, and guided wellness library.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={downloadDeployZip}
            className="px-3.5 py-2 rounded-xl bg-[#2D7A67] hover:bg-[#236252] text-white text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" /> Download Deploy ZIP
          </button>
          <div className="flex p-1 rounded-xl bg-[#EFEAF8] gap-1">
            {[
              { id: 'reports', label: 'Reports' },
              { id: 'community', label: 'Moderation' },
              { id: 'users', label: 'Accounts' },
              { id: 'content', label: 'Wellness Library' },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id as typeof tab)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap ${
                  tab === t.id ? 'bg-white text-[#242230] shadow-xs' : 'text-[#5C586E]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Platform Analytics Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
        {[
          { label: 'Accounts', value: overview.stats.totalUsers },
          { label: 'Mood Check-Ins', value: overview.stats.totalMoodLogs },
          { label: 'Private Journals', value: overview.stats.totalJournals },
          { label: 'Feelings Shared', value: overview.stats.totalFeelings },
          { label: 'Open Reports', value: overview.stats.openReports },
        ].map((s) => (
          <div key={s.label} className="p-4 rounded-2xl glass-surface">
            <p className="text-xs text-[#5C586E]">{s.label}</p>
            <p className="font-mono text-2xl tabular-nums font-medium text-[#242230] mt-1">{s.value}</p>
          </div>
        ))}
      </div>

      {tab === 'reports' && (
        <div className="rounded-2xl p-6 glass-surface space-y-3">
          <h2 className="font-display text-xl font-medium text-[#242230]">Safety Reports Queue</h2>
          {overview.reports.length === 0 ? (
            <p className="text-sm text-[#5C586E]">No reports submitted.</p>
          ) : (
            overview.reports.map((r) => (
              <div key={r.id} className="p-4 rounded-xl bg-white border border-[#EAE5F5] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-xs text-[#6D5BA3] font-medium">
                    {r.target_type} #{r.target_id} · Status: {r.status}
                  </p>
                  <p className="text-sm text-[#242230] mt-0.5">{r.reason}</p>
                </div>
                {r.status === 'open' && (
                  <div className="flex gap-2">
                    <button
                      onClick={() => updateReportStatus(r.id, 'resolved')}
                      className="px-3 py-1.5 rounded-lg bg-[#2D7A67] text-white text-xs font-medium"
                    >
                      Mark Resolved
                    </button>
                    <button
                      onClick={() => updateReportStatus(r.id, 'dismissed')}
                      className="px-3 py-1.5 rounded-lg bg-[#EFEAF8] text-[#242230] text-xs font-medium"
                    >
                      Dismiss
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'community' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-2xl p-6 glass-surface space-y-3">
            <h2 className="font-display text-xl font-medium text-[#242230]">Anonymous Feelings Posts</h2>
            {overview.feelings.map((f) => (
              <div key={f.id} className="p-3.5 rounded-xl bg-white border border-[#EAE5F5] flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs text-[#6D5BA3]">{f.anon_alias} · {f.emotion}</p>
                  <p className="text-xs text-[#242230] mt-1">{f.content}</p>
                </div>
                <button
                  onClick={() => deleteFeeling(f.id)}
                  aria-label="Remove post"
                  className="p-1.5 rounded-lg text-[#8C4A5E] hover:bg-[#FAEEF2] shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          <div className="rounded-2xl p-6 glass-surface space-y-3">
            <h2 className="font-display text-xl font-medium text-[#242230]">Community Room Messages</h2>
            {overview.communityMessages.map((m) => (
              <div key={m.id} className="p-3.5 rounded-xl bg-white border border-[#EAE5F5] flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs text-[#2D7A67]">{m.room_id} · {m.anon_alias}</p>
                  <p className="text-xs text-[#242230] mt-1">{m.content}</p>
                </div>
                <button
                  onClick={() => deleteCommunityMsg(m.id)}
                  aria-label="Remove message"
                  className="p-1.5 rounded-lg text-[#8C4A5E] hover:bg-[#FAEEF2] shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'users' && (
        <div className="rounded-2xl p-6 glass-surface overflow-x-auto">
          <h2 className="font-display text-xl font-medium text-[#242230] mb-4">Registered Accounts</h2>
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#E5E0F3] text-[#5C586E]">
                <th className="py-2 pr-4">Username</th>
                <th className="py-2 pr-4">Role</th>
                <th className="py-2 pr-4">Age Group</th>
                <th className="py-2 pr-4">Status</th>
                <th className="py-2 text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {overview.users.map((u) => (
                <tr key={u.id} className="border-b border-[#F2EFF9]">
                  <td className="py-2.5 pr-4 font-medium text-[#242230]">@{u.username}</td>
                  <td className="py-2.5 pr-4">{u.role}</td>
                  <td className="py-2.5 pr-4">{u.age_group}</td>
                  <td className="py-2.5 pr-4">{u.is_suspended ? 'Paused' : 'Active'}</td>
                  <td className="py-2.5 text-right">
                    {u.id !== user.id && (
                      <button
                        onClick={() => toggleSuspend(u.id, !u.is_suspended)}
                        className="px-3 py-1 rounded-lg bg-[#EFEAF8] text-[#4A3B7A] font-medium"
                      >
                        {u.is_suspended ? 'Restore' : 'Pause'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'content' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form onSubmit={addWellnessItem} className="lg:col-span-5 rounded-2xl p-6 glass-surface space-y-3">
            <h2 className="font-display text-xl font-medium text-[#242230]">Add Guided Exercise</h2>
            <select
              value={newSection}
              onChange={(e) => setNewSection(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-white border border-[#DCD6EC] text-sm"
            >
              <option value="yoga">Yoga & Stretching</option>
              <option value="breathing">Guided Breathing</option>
              <option value="meditation">Mindfulness & Relaxation</option>
            </select>
            <input
              type="text"
              required
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              placeholder="Category"
              className="w-full px-3 py-2 rounded-xl bg-white border border-[#DCD6EC] text-sm"
            />
            <input
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Exercise title"
              className="w-full px-3 py-2 rounded-xl bg-white border border-[#DCD6EC] text-sm"
            />
            <textarea
              rows={3}
              required
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder="Gentle instructions..."
              className="w-full px-3 py-2 rounded-xl bg-white border border-[#DCD6EC] text-sm"
            />
            <input
              type="number"
              min={1}
              max={60}
              value={newDuration}
              onChange={(e) => setNewDuration(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl bg-white border border-[#DCD6EC] text-sm"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#2D7A67] text-white text-sm font-medium inline-flex items-center justify-center gap-1.5"
            >
              <Plus className="w-4 h-4" /> Publish Exercise
            </button>
          </form>

          <div className="lg:col-span-7 rounded-2xl p-6 glass-surface space-y-3">
            <h2 className="font-display text-xl font-medium text-[#242230]">Published Wellness Exercises</h2>
            {overview.wellnessContent.map((w) => (
              <div key={w.id} className="p-3.5 rounded-xl bg-white border border-[#EAE5F5] flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs text-[#6D5BA3]">{w.section} · {w.category} · {w.duration_min} min</p>
                  <p className="text-sm font-medium text-[#242230]">{w.title}</p>
                  <p className="text-xs text-[#5C586E] mt-0.5">{w.description}</p>
                </div>
                <button
                  onClick={() => deleteWellnessItem(w.id)}
                  aria-label="Delete exercise"
                  className="p-1.5 rounded-lg text-[#8C4A5E] hover:bg-[#FAEEF2]"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
