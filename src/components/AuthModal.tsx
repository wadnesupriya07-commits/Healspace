import React, { useState } from 'react';
import { X, ShieldCheck } from 'lucide-react';
import { apiFetch, setAuthToken } from '../utils/api';
import type { Language, User } from '../types';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (user: User) => void;
  language: Language;
}

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose, onSuccess, language }) => {
  const [mode, setMode] = useState<'login' | 'register'>('register');
  const [username, setUsername] = useState('');
  const [nickname, setNickname] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [ageGroup, setAgeGroup] = useState<'teen' | 'young_adult' | 'adult'>('young_adult');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const endpoint = mode === 'register' ? '/api/auth/register' : '/api/auth/login';
      const payload =
        mode === 'register'
          ? { username, email: email || undefined, password, nickname: nickname || username, ageGroup, language }
          : { username, password };
      const data = await apiFetch<{ token: string; user: User }>(endpoint, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setAuthToken(data.token);
      onSuccess(data.user);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1B1826]/45 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-modal-title"
        className="w-full max-w-md rounded-2xl bg-[#FAF8F5] border border-[#DCD6EC] shadow-xl p-6 sm:p-8 relative"
      >
        <button
          onClick={onClose}
          aria-label="Close sign in dialog"
          className="absolute right-4 top-4 p-2 rounded-lg text-[#5C586E] hover:bg-[#EFEAF8] transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <h2 id="auth-modal-title" className="font-display text-2xl font-medium text-[#242230]">
          {mode === 'register' ? 'Enter Your Quiet Space' : 'Welcome Back to HealSpace'}
        </h2>
        <p className="mt-1.5 text-sm text-[#5C586E]">
          {mode === 'register'
            ? 'No real name or photo required. Choose a gentle username and nickname.'
            : 'Sign in to access your private journal, moods, and saved playlists.'}
        </p>

        <div className="mt-5 flex p-1 rounded-xl bg-[#EFEAF8] gap-1">
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError('');
            }}
            className={`flex-1 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
              mode === 'register' ? 'bg-white text-[#242230] shadow-xs' : 'text-[#5C586E] hover:text-[#242230]'
            }`}
          >
            Create Account
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
            }}
            className={`flex-1 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
              mode === 'login' ? 'bg-white text-[#242230] shadow-xs' : 'text-[#5C586E] hover:text-[#242230]'
            }`}
          >
            Sign In
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#4A465C] mb-1">Username</label>
            <input
              type="text"
              required
              minLength={3}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="e.g. quiet_willow"
              className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#DCD6EC] text-sm text-[#242230] focus:outline-none focus:ring-2 focus:ring-[#8B7BC7]"
            />
          </div>

          {mode === 'register' && (
            <>
              <div>
                <label className="block text-xs font-medium text-[#4A465C] mb-1">Display Nickname</label>
                <input
                  type="text"
                  required
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  placeholder="How HealSpace greets you privately"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#DCD6EC] text-sm text-[#242230] focus:outline-none focus:ring-2 focus:ring-[#8B7BC7]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#4A465C] mb-1">Age Group (Safety)</label>
                  <select
                    value={ageGroup}
                    onChange={(e) => setAgeGroup(e.target.value as 'teen' | 'young_adult' | 'adult')}
                    className="w-full px-3 py-2.5 rounded-xl bg-white border border-[#DCD6EC] text-sm text-[#242230] focus:outline-none focus:ring-2 focus:ring-[#8B7BC7]"
                  >
                    <option value="teen">13–17 (Youth Safeguards)</option>
                    <option value="young_adult">18–25 (Gen Z)</option>
                    <option value="adult">26+ (Adult)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4A465C] mb-1">Email (Optional)</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="optional"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#DCD6EC] text-sm text-[#242230] focus:outline-none focus:ring-2 focus:ring-[#8B7BC7]"
                  />
                </div>
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-medium text-[#4A465C] mb-1">Password</label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
              className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#DCD6EC] text-sm text-[#242230] focus:outline-none focus:ring-2 focus:ring-[#8B7BC7]"
            />
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-[#FAEEF2] border border-[#E5B8C6] text-xs text-[#6F3144]">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-[#6D5BA3] hover:bg-[#5D4C92] text-white text-sm font-medium transition-colors disabled:opacity-60"
          >
            {loading ? 'Preparing your space...' : mode === 'register' ? 'Create Private Sanctuary' : 'Sign In'}
          </button>
        </form>

        <div className="mt-4 flex items-start gap-2 text-xs text-[#5C586E]">
          <ShieldCheck className="w-4 h-4 text-[#2D7A67] shrink-0 mt-0.5" />
          <span>
            Private journals stay strictly personal. Community rooms never show real names, photos, or contact details.
          </span>
        </div>
      </div>
    </div>
  );
};
