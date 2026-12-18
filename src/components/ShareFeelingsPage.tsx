import React, { useEffect, useState } from 'react';
import { Ban, Flag, Heart, MessageSquare, ShieldCheck } from 'lucide-react';
import { MOODS } from '../i18n';
import type { FeelingPost, User } from '../types';
import { apiFetch } from '../utils/api';

interface ShareFeelingsPageProps {
  user: User | null;
  onOpenAuth: () => void;
}

export const ShareFeelingsPage: React.FC<ShareFeelingsPageProps> = ({ user, onOpenAuth }) => {
  const [posts, setPosts] = useState<FeelingPost[]>([]);
  const [emotion, setEmotion] = useState('Calm');
  const [content, setContent] = useState('');
  const [posting, setPosting] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [replyDrafts, setReplyDrafts] = useState<Record<number, string>>({});

  const loadPosts = async () => {
    try {
      const res = await apiFetch<{ posts: FeelingPost[] }>('/api/feelings');
      setPosts(res.posts);
    } catch {
      // Ignore
    }
  };

  useEffect(() => {
    void loadPosts();
  }, [user?.id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onOpenAuth();
      return;
    }
    setError('');
    setNotice('');
    setPosting(true);
    try {
      const res = await apiFetch<{ post: FeelingPost }>('/api/feelings', {
        method: 'POST',
        body: JSON.stringify({ emotion, content }),
      });
      setPosts((prev) => [res.post, ...prev]);
      setContent('');
      setNotice('Shared anonymously with a nature alias.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to share reflection.');
    } finally {
      setPosting(false);
    }
  };

  const handleEncourage = async (postId: number) => {
    if (!user) {
      onOpenAuth();
      return;
    }
    const res = await apiFetch<{ id: number; encouragements_count: number }>(`/api/feelings/${postId}/encourage`, {
      method: 'POST',
    });
    setPosts((prev) =>
      prev.map((p) => (p.id === postId ? { ...p, encouragements_count: res.encouragements_count } : p))
    );
  };

  const handleReply = async (postId: number) => {
    if (!user) {
      onOpenAuth();
      return;
    }
    const text = (replyDrafts[postId] || '').trim();
    if (!text) return;
    setError('');
    try {
      const res = await apiFetch<{ reply: FeelingPost['replies'][number] }>(`/api/feelings/${postId}/reply`, {
        method: 'POST',
        body: JSON.stringify({ content: text }),
      });
      setPosts((prev) =>
        prev.map((p) => (p.id === postId ? { ...p, replies: [...p.replies, res.reply] } : p))
      );
      setReplyDrafts((prev) => ({ ...prev, [postId]: '' }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send supportive note.');
    }
  };

  const handleReport = async (postId: number) => {
    if (!user) {
      onOpenAuth();
      return;
    }
    await apiFetch('/api/safety/report', {
      method: 'POST',
      body: JSON.stringify({ targetType: 'feeling_post', targetId: postId, reason: 'Community review requested' }),
    });
    setNotice('Thank you. Our moderation team will gently review that post.');
  };

  const handleBlock = async (alias: string) => {
    if (!user) {
      onOpenAuth();
      return;
    }
    await apiFetch('/api/safety/block', {
      method: 'POST',
      body: JSON.stringify({ alias }),
    });
    setPosts((prev) => prev.filter((p) => p.anon_alias !== alias));
    setNotice(`Muted posts from ${alias}. You can manage blocked aliases in Profile Settings.`);
  };

  return (
    <div className="max-w-5xl mx-auto px-6 py-8 space-y-8">
      <div>
        <h1 className="font-display text-3xl font-medium text-[#242230]">Share Your Feelings Anonymously</h1>
        <p className="text-sm text-[#5C586E] mt-1">
          Let out everyday thoughts or positive moments safely—never any real names, contact details, or profile photos.
        </p>
      </div>

      {/* Share composer */}
      <form onSubmit={handleSubmit} className="rounded-2xl p-6 glass-surface space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-[#4A465C] mr-1">Feeling:</span>
          {MOODS.map((m) => (
            <button
              type="button"
              key={m.key}
              onClick={() => setEmotion(m.key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                emotion === m.key ? 'ring-2 ring-[#6D5BA3]' : 'opacity-80 hover:opacity-100'
              }`}
              style={{ backgroundColor: m.softBg, color: m.text }}
            >
              {m.key}
            </button>
          ))}
        </div>

        <textarea
          rows={3}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="What is on your heart today? (Protected by AI kindness moderation & zero-PII safeguards)"
          className="w-full px-4 py-3 rounded-xl bg-white border border-[#DCD6EC] text-sm text-[#242230] focus:outline-none focus:ring-2 focus:ring-[#8B7BC7]"
        />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs text-[#5C586E] flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-[#2D7A67] shrink-0" />
            Assigned a soothing random nature alias automatically. Contact info and links are blocked.
          </p>
          <button
            type="submit"
            disabled={posting}
            className="px-6 py-2.5 rounded-xl bg-[#6D5BA3] hover:bg-[#5E4D92] text-white text-sm font-medium whitespace-nowrap"
          >
            {user ? (posting ? 'Checking & Sharing...' : 'Share Anonymously') : 'Sign In to Share'}
          </button>
        </div>

        {error && <p className="text-xs text-[#6F3144] bg-[#FAEEF2] p-3 rounded-xl">{error}</p>}
        {notice && <p className="text-xs text-[#235F50] bg-[#EAF4F1] p-3 rounded-xl">{notice}</p>}
      </form>

      {/* Community Reflections Feed */}
      <div className="space-y-4">
        {posts.map((post) => (
          <article key={post.id} className="rounded-2xl p-6 glass-surface space-y-3">
            <div className="flex items-center justify-between gap-3 text-xs text-[#6B6680]">
              <span>
                <strong className="font-medium text-[#242230]">{post.anon_alias}</strong> · Feeling {post.emotion}
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleReport(post.id)}
                  title="Report post"
                  className="inline-flex items-center gap-1 hover:text-[#6F3144]"
                >
                  <Flag className="w-3.5 h-3.5" /> Report
                </button>
                <button
                  onClick={() => handleBlock(post.anon_alias)}
                  title="Mute alias"
                  className="inline-flex items-center gap-1 hover:text-[#242230]"
                >
                  <Ban className="w-3.5 h-3.5" /> Mute
                </button>
              </div>
            </div>

            <p className="text-sm sm:text-base text-[#242230] leading-relaxed">{post.content}</p>

            <div className="pt-2 flex items-center gap-4">
              <button
                onClick={() => handleEncourage(post.id)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#EFEAF8] hover:bg-[#E4DCF4] text-xs font-medium text-[#4A3B7A]"
              >
                <Heart className="w-3.5 h-3.5" />
                <span className="font-mono tabular-nums">{post.encouragements_count}</span>
                <span>Send Kindness</span>
              </button>
              <span className="text-xs text-[#6B6680] inline-flex items-center gap-1">
                <MessageSquare className="w-3.5 h-3.5" /> {post.replies.length} supportive notes
              </span>
            </div>

            {/* Replies */}
            {post.replies.length > 0 && (
              <div className="mt-3 pl-4 border-l border-[#DCD6EC] space-y-2">
                {post.replies.map((r) => (
                  <div key={r.id} className="text-xs text-[#4A465C] bg-[#FAF8F5] p-3 rounded-xl">
                    <span className="font-medium text-[#2D7A67]">{r.anon_alias}: </span>
                    {r.content}
                  </div>
                ))}
              </div>
            )}

            {/* Add encouraging reply */}
            <div className="pt-2 flex gap-2">
              <input
                type="text"
                value={replyDrafts[post.id] || ''}
                onChange={(e) => setReplyDrafts((prev) => ({ ...prev, [post.id]: e.target.value }))}
                placeholder="Write a gentle, encouraging note..."
                className="flex-1 px-3.5 py-2 rounded-xl bg-white border border-[#E5E0F3] text-xs text-[#242230]"
              />
              <button
                onClick={() => handleReply(post.id)}
                className="px-4 py-2 rounded-xl bg-[#2D7A67] hover:bg-[#236252] text-white text-xs font-medium whitespace-nowrap"
              >
                Send Note
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
};
