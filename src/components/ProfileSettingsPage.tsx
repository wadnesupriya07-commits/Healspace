import React, { useEffect, useState } from 'react';
import { LogOut, Shield, Trash2 } from 'lucide-react';
import { MUSIC_CATEGORIES } from '../i18n';
import type { Language, PageId, User } from '../types';
import { apiFetch, setAuthToken } from '../utils/api';
import { AVATAR_OPTIONS, NatureAvatar } from './Avatars';

interface ProfileSettingsPageProps {
  user: User;
  onUserUpdated: (user: User) => void;
  onLoggedOut: () => void;
  onLanguageChange: (lang: Language) => void;
  onNavigate: (page: PageId) => void;
}

export const ProfileSettingsPage: React.FC<ProfileSettingsPageProps> = ({
  user,
  onUserUpdated,
  onLoggedOut,
  onLanguageChange,
  onNavigate,
}) => {
  const [nickname, setNickname] = useState(user.nickname);
  const [avatarId, setAvatarId] = useState(user.avatar_id);
  const [language, setLanguage] = useState<Language>(user.language);
  const [ageGroup, setAgeGroup] = useState(user.age_group);
  const [anonDefault, setAnonDefault] = useState(user.privacy_anonymous_default === 1);
  const [notificationsEnabled, setNotificationsEnabled] = useState(user.notifications_enabled === 1);
  const [preferredMusic, setPreferredMusic] = useState(user.preferred_music_category);
  const [blocked, setBlocked] = useState<Array<{ blocked_alias: string }>>([]);
  const [savedMsg, setSavedMsg] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    void (async () => {
      try {
        const res = await apiFetch<{ blocked: Array<{ blocked_alias: string }> }>('/api/safety/blocked');
        setBlocked(res.blocked);
      } catch {
        // Ignore
      }
    })();
  }, [user.id]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavedMsg('');
    const res = await apiFetch<{ user: User }>('/api/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify({
        nickname,
        avatar_id: avatarId,
        language,
        age_group: ageGroup,
        privacy_anonymous_default: anonDefault,
        notifications_enabled: notificationsEnabled,
        preferred_music_category: preferredMusic,
      }),
    });
    onUserUpdated(res.user);
    onLanguageChange(res.user.language);
    setSavedMsg('Profile preferences updated safely.');
  };

  const handleUnblock = async (alias: string) => {
    await apiFetch(`/api/safety/block/${encodeURIComponent(alias)}`, { method: 'DELETE' });
    setBlocked((prev) => prev.filter((b) => b.blocked_alias !== alias));
  };

  const handleLogout = async () => {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // Ignore
    }
    setAuthToken(null);
    onLoggedOut();
  };

  const handleDeleteAccount = async () => {
    await apiFetch('/api/auth/account', { method: 'DELETE' });
    setAuthToken(null);
    onLoggedOut();
  };

  return (
    <div className="max-w-4xl mx-auto px-6 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <NatureAvatar avatarId={avatarId} size={54} />
          <div>
            <h1 className="font-display text-3xl font-medium text-[#242230]">Profile & Sanctuary Settings</h1>
            <p className="text-xs text-[#5C586E]">Signed in as @{user.username}</p>
          </div>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => onNavigate('admin')}
            className="px-4 py-2 rounded-xl border border-[#DCD6EC] bg-white text-xs font-medium text-[#4A3B7A] inline-flex items-center gap-1.5"
          >
            <Shield className="w-3.5 h-3.5" /> Admin Sanctuary
          </button>
          <button
            onClick={handleLogout}
            className="px-4 py-2 rounded-xl bg-[#EFEAF8] hover:bg-[#E4DCF4] text-xs font-medium text-[#242230] inline-flex items-center gap-1.5"
          >
            <LogOut className="w-3.5 h-3.5" /> Sign Out
          </button>
        </div>
      </div>

      <form onSubmit={handleSave} className="rounded-2xl p-6 glass-surface space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#4A465C] mb-1">Private Nickname</label>
            <input
              type="text"
              required
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#DCD6EC] text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#4A465C] mb-1">Language</label>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value as Language)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#DCD6EC] text-sm"
            >
              <option value="en">English</option>
              <option value="hi">हिन्दी (Hindi)</option>
              <option value="mr">मराठी (Marathi)</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#4A465C] mb-2">Choose Nature Avatar</label>
          <div className="flex flex-wrap gap-3">
            {AVATAR_OPTIONS.map((opt) => (
              <button
                type="button"
                key={opt.id}
                onClick={() => setAvatarId(opt.id)}
                className={`p-2 rounded-2xl border flex items-center gap-2 text-xs font-medium transition-all ${
                  avatarId === opt.id
                    ? 'border-[#6D5BA3] ring-2 ring-[#8B7BC7]/40 bg-white'
                    : 'border-[#E5E0F3] bg-white/70'
                }`}
              >
                <NatureAvatar avatarId={opt.id} size={32} />
                <span>{opt.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#4A465C] mb-1">Preferred Healing Music</label>
            <select
              value={preferredMusic}
              onChange={(e) => setPreferredMusic(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#DCD6EC] text-sm"
            >
              {MUSIC_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#4A465C] mb-1">Age Group</label>
            <select
              value={ageGroup}
              onChange={(e) => setAgeGroup(e.target.value as User['age_group'])}
              className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#DCD6EC] text-sm"
            >
              <option value="teen">13–17 (Youth Safeguards)</option>
              <option value="young_adult">18–25 (Gen Z)</option>
              <option value="adult">26+ (Adult)</option>
            </select>
          </div>
        </div>

        <div className="space-y-3 pt-2 border-t border-[#EFEAF8]">
          <label className="flex items-center justify-between text-sm text-[#242230] cursor-pointer">
            <span>Always participate in community rooms with an anonymous nature alias</span>
            <input
              type="checkbox"
              checked={anonDefault}
              onChange={(e) => setAnonDefault(e.target.checked)}
              className="accent-[#6D5BA3] w-4 h-4"
            />
          </label>
          <label className="flex items-center justify-between text-sm text-[#242230] cursor-pointer">
            <span>Gentle wellness check-in reminders (no guilt or streak pressure)</span>
            <input
              type="checkbox"
              checked={notificationsEnabled}
              onChange={(e) => setNotificationsEnabled(e.target.checked)}
              className="accent-[#6D5BA3] w-4 h-4"
            />
          </label>
        </div>

        {savedMsg && <p className="text-xs text-[#2D7A67] font-medium">{savedMsg}</p>}

        <button
          type="submit"
          className="px-6 py-2.5 rounded-xl bg-[#6D5BA3] hover:bg-[#5E4D92] text-white text-sm font-medium"
        >
          Save Preferences
        </button>
      </form>

      {/* Blocked Aliases */}
      {blocked.length > 0 && (
        <div className="rounded-2xl p-6 glass-surface space-y-3">
          <h2 className="font-display text-lg font-medium text-[#242230]">Muted Community Aliases</h2>
          <div className="flex flex-wrap gap-2">
            {blocked.map((b) => (
              <button
                key={b.blocked_alias}
                onClick={() => handleUnblock(b.blocked_alias)}
                className="px-3 py-1.5 rounded-xl bg-[#EFEAF8] text-xs text-[#4A3B7A]"
              >
                {b.blocked_alias} · Unmute
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Account Deletion */}
      <div className="rounded-2xl p-6 border border-[#E7C6D0] bg-[#FAF2F5] space-y-3">
        <h2 className="font-display text-lg font-medium text-[#6F3144]">Delete Sanctuary Account</h2>
        <p className="text-xs text-[#6F3144]">
          Deleting your account permanently removes your private journals, mood history, playlists, and profile.
        </p>
        {!confirmDelete ? (
          <button
            onClick={() => setConfirmDelete(true)}
            className="px-4 py-2 rounded-xl border border-[#D49CAE] text-xs font-medium text-[#6F3144] inline-flex items-center gap-1.5"
          >
            <Trash2 className="w-3.5 h-3.5" /> Delete My Account
          </button>
        ) : (
          <div className="flex items-center gap-3">
            <button
              onClick={handleDeleteAccount}
              className="px-4 py-2 rounded-xl bg-[#9F3652] text-white text-xs font-medium"
            >
              Confirm Permanent Deletion
            </button>
            <button
              onClick={() => setConfirmDelete(false)}
              className="px-4 py-2 rounded-xl bg-white text-xs text-[#242230]"
            >
              Cancel
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
