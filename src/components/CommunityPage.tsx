import React, { useEffect, useRef, useState } from 'react';
import { Ban, Flag, Send, Shield } from 'lucide-react';
import { COMMUNITY_ROOMS } from '../i18n';
import type { CommunityMessage, Language, User } from '../types';
import { apiFetch } from '../utils/api';

interface CommunityPageProps {
  user: User | null;
  language: Language;
  onOpenAuth: () => void;
}

export const CommunityPage: React.FC<CommunityPageProps> = ({ user, language, onOpenAuth }) => {
  const [activeRoomId, setActiveRoomId] = useState(COMMUNITY_ROOMS[0].id);
  const [messages, setMessages] = useState<CommunityMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const wsRef = useRef<WebSocket | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);

  const activeRoom = COMMUNITY_ROOMS.find((r) => r.id === activeRoomId) || COMMUNITY_ROOMS[0];

  useEffect(() => {
    void (async () => {
      try {
        const res = await apiFetch<{ messages: CommunityMessage[] }>(
          `/api/community/rooms/${activeRoomId}/messages`
        );
        setMessages(res.messages);
      } catch {
        // Ignore
      }
    })();
  }, [activeRoomId, user?.id]);

  // Real-time WebSocket subscription for live moderated room updates
  useEffect(() => {
    const proto = window.location.protocol === 'https:' ? 'wss' : 'ws';
    const ws = new WebSocket(`${proto}://${window.location.host}/ws/community`);
    wsRef.current = ws;

    ws.onopen = () => {
      ws.send(JSON.stringify({ type: 'join', roomId: activeRoomId }));
    };

    ws.onmessage = (ev) => {
      try {
        const payload = JSON.parse(String(ev.data)) as {
          type: string;
          roomId: string;
          message?: CommunityMessage;
          messageId?: number;
        };
        if (payload.roomId !== activeRoomId) return;
        if (payload.type === 'message:created' && payload.message) {
          setMessages((prev) =>
            prev.some((m) => m.id === payload.message!.id) ? prev : [...prev, payload.message!]
          );
        } else if (payload.type === 'message:deleted' && payload.messageId) {
          setMessages((prev) => prev.filter((m) => m.id !== payload.messageId));
        }
      } catch {
        // Ignore
      }
    };

    return () => {
      ws.close();
    };
  }, [activeRoomId]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages.length]);

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onOpenAuth();
      return;
    }
    const clean = draft.trim();
    if (!clean || sending) return;
    setError('');
    setNotice('');
    setSending(true);
    try {
      const res = await apiFetch<{ message: CommunityMessage }>(
        `/api/community/rooms/${activeRoomId}/messages`,
        {
          method: 'POST',
          body: JSON.stringify({ content: clean }),
        }
      );
      setMessages((prev) => (prev.some((m) => m.id === res.message.id) ? prev : [...prev, res.message]));
      setDraft('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send message.');
    } finally {
      setSending(false);
    }
  };

  const reportMsg = async (id: number) => {
    if (!user) {
      onOpenAuth();
      return;
    }
    await apiFetch('/api/safety/report', {
      method: 'POST',
      body: JSON.stringify({ targetType: 'community_message', targetId: id, reason: 'Reported in room' }),
    });
    setNotice('Message reported to HealSpace moderators.');
  };

  const blockAlias = async (alias: string) => {
    if (!user) {
      onOpenAuth();
      return;
    }
    await apiFetch('/api/safety/block', {
      method: 'POST',
      body: JSON.stringify({ alias }),
    });
    setMessages((prev) => prev.filter((m) => m.anon_alias !== alias));
    setNotice(`Blocked ${alias} from your view.`);
  };

  return (
    <div className="max-w-6xl mx-auto px-6 py-8 space-y-6">
      <div>
        <h1 className="font-display text-3xl font-medium text-[#242230]">HealSpace Community</h1>
        <p className="text-sm text-[#5C586E] mt-1">
          Moderated, topic-based support groups with anonymous aliases—never unrestricted stranger-to-stranger messaging or contact sharing.
        </p>
      </div>

      {/* Youth Safety Banner */}
      <div className="p-4 rounded-2xl bg-[#EAF4F1] border border-[#CBE4DC] text-xs text-[#235F50] flex items-start gap-2.5">
        <Shield className="w-4 h-4 shrink-0 mt-0.5" />
        <span>
          Protected by AI-assisted anti-bullying moderation and automatic removal of phone numbers, emails, links, and social handles.
          {user?.age_group === 'teen' && ' Youth Safeguards active: anonymous group support only.'}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* 7 Room Categories Sidebar */}
        <aside className="lg:col-span-4 space-y-2">
          {COMMUNITY_ROOMS.map((room) => {
            const active = room.id === activeRoomId;
            return (
              <button
                key={room.id}
                onClick={() => setActiveRoomId(room.id)}
                className={`w-full text-left p-4 rounded-2xl border transition-colors ${
                  active
                    ? 'bg-white border-[#6D5BA3] ring-1 ring-[#8B7BC7]/40 shadow-xs'
                    : 'bg-white/75 border-[#E5E0F3] hover:bg-white'
                }`}
              >
                <h2 className="font-medium text-sm text-[#242230]">{room.name[language]}</h2>
                <p className="text-xs text-[#5C586E] mt-1 line-clamp-2">{room.topic[language]}</p>
              </button>
            );
          })}
        </aside>

        {/* Live Discussion Room */}
        <div className="lg:col-span-8 rounded-3xl glass-surface overflow-hidden flex flex-col h-[62vh] min-h-[460px]">
          <div className="px-6 py-4 border-b border-[#E5E0F3] bg-white/80">
            <h2 className="font-display text-xl font-medium text-[#242230]">{activeRoom.name[language]}</h2>
            <p className="text-xs text-[#2D7A67] mt-0.5">{activeRoom.topic[language]}</p>
          </div>

          <div ref={listRef} className="flex-1 overflow-y-auto p-6 space-y-3">
            {messages.map((m) => (
              <div key={m.id} className="p-4 rounded-2xl bg-white/95 border border-[#EAE5F5] space-y-1.5">
                <div className="flex items-center justify-between text-xs text-[#6B6680]">
                  <span className="font-medium text-[#4A3B7A]">{m.anon_alias}</span>
                  <div className="flex items-center gap-2.5">
                    <button onClick={() => reportMsg(m.id)} className="hover:text-[#6F3144] inline-flex items-center gap-1">
                      <Flag className="w-3 h-3" /> Report
                    </button>
                    <button onClick={() => blockAlias(m.anon_alias)} className="hover:text-[#242230] inline-flex items-center gap-1">
                      <Ban className="w-3 h-3" /> Block
                    </button>
                  </div>
                </div>
                <p className="text-sm text-[#242230] leading-relaxed">{m.content}</p>
              </div>
            ))}
          </div>

          {error && <div className="mx-6 mb-2 p-2.5 rounded-xl bg-[#FAEEF2] text-xs text-[#6F3144]">{error}</div>}
          {notice && <div className="mx-6 mb-2 p-2.5 rounded-xl bg-[#EAF4F1] text-xs text-[#235F50]">{notice}</div>}

          <form onSubmit={sendMessage} className="p-4 border-t border-[#E5E0F3] bg-white/80 flex gap-2.5">
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={user ? 'Share a kind thought with this circle...' : 'Sign in to join this discussion circle'}
              className="flex-1 px-4 py-2.5 rounded-xl bg-white border border-[#DCD6EC] text-sm text-[#242230]"
            />
            <button
              type="submit"
              disabled={sending}
              className="px-5 py-2.5 rounded-xl bg-[#6D5BA3] hover:bg-[#5E4D92] text-white text-sm font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Send className="w-4 h-4" />
              <span>{user ? 'Send' : 'Sign In'}</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
