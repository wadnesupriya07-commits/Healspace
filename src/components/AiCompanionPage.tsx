import React, { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, PhoneCall, Send, Sparkles, Trash2, Volume2 } from 'lucide-react';
import type { Language, PageId, User } from '../types';
import { apiFetch } from '../utils/api';

interface AiCompanionPageProps {
  user: User | null;
  language: Language;
  onNavigate: (page: PageId) => void;
}

interface ChatMsg {
  id?: number;
  role: 'user' | 'assistant';
  content: string;
}

const STARTERS: Record<Language, string[]> = {
  en: [
    'I feel overwhelmed with everything on my plate today.',
    'Can you guide me through a short 2-minute grounding exercise?',
    'Give me a calm journaling prompt for tonight.',
    'Suggest a gentle morning routine that feels doable.',
  ],
  hi: [
    'आज मन थोड़ा भारी और परेशान लग रहा है।',
    'क्या आप मुझे 2 मिनट का शांत श्वास अभ्यास बता सकते हैं?',
    'आज रात डायरी में लिखने के लिए एक सुकून भरा विषय दें।',
    'एक हल्की और आसान सुबह की दिनचर्या सुझाएँ।',
  ],
  mr: [
    'आज मला थोडे दडपण आणि थकवा जाणवत आहे.',
    'मला २ मिनिटांचा शांत श्वसन सराव सांगाल का?',
    'आज रात्री डायरीमध्ये लिहिण्यासाठी एक छान विषय सुचवा.',
    'एक सोपी आणि शांत सकाळची दिनचर्या सुचवा.',
  ],
};

export const AiCompanionPage: React.FC<AiCompanionPageProps> = ({ user, language, onNavigate }) => {
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [needsSupportBanner, setNeedsSupportBanner] = useState(false);
  const [listening, setListening] = useState(false);
  const [speakingIdx, setSpeakingIdx] = useState<number | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);

  useEffect(() => {
    if (!user) {
      setMessages([]);
      return;
    }
    void (async () => {
      try {
        const res = await apiFetch<{ messages: ChatMsg[] }>('/api/ai/history');
        setMessages(res.messages);
      } catch {
        // Ignore
      }
    })();
  }, [user?.id]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, sending]);

  useEffect(() => {
    return () => {
      audioRef.current?.pause();
    };
  }, []);

  const sendMessage = async (textOverride?: string) => {
    const content = (textOverride ?? input).trim();
    if (!content || sending) return;
    setError('');
    setInput('');
    const nextUserMsg: ChatMsg = { role: 'user', content };
    const snapshot = [...messages, nextUserMsg];
    setMessages(snapshot);
    setSending(true);

    try {
      const res = await apiFetch<{ reply: string; needsSupportBanner: boolean }>('/api/ai/chat', {
        method: 'POST',
        body: JSON.stringify({
          message: content,
          language,
          history: messages.slice(-8),
        }),
      });
      setMessages([...snapshot, { role: 'assistant', content: res.reply }]);
      if (res.needsSupportBanner) setNeedsSupportBanner(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to connect to HealSpace AI.');
    } finally {
      setSending(false);
    }
  };

  const toggleVoiceInput = async () => {
    if (listening) {
      mediaRecorderRef.current?.stop();
      setListening(false);
      return;
    }

    const SpeechRecognitionCtor =
      (window as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;

    if (SpeechRecognitionCtor) {
      const rec = new SpeechRecognitionCtor() as {
        lang: string;
        interimResults: boolean;
        onresult: (ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
      };
      rec.lang = language === 'hi' ? 'hi-IN' : language === 'mr' ? 'mr-IN' : 'en-IN';
      rec.interimResults = false;
      rec.onresult = (ev) => {
        const transcript = ev.results?.[0]?.[0]?.transcript || '';
        if (transcript) {
          setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
        }
      };
      rec.onerror = () => setListening(false);
      rec.onend = () => setListening(false);
      setListening(true);
      rec.start();
      return;
    }

    // MediaRecorder fallback calling Gemini 3.5 Transcribe
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
        const reader = new FileReader();
        reader.onloadend = async () => {
          const dataUrl = String(reader.result || '');
          const base64 = dataUrl.split(',')[1];
          if (!base64) return;
          try {
            const res = await apiFetch<{ transcript: string }>('/api/ai/transcribe', {
              method: 'POST',
              body: JSON.stringify({ audioBase64: base64, mimeType: blob.type || 'audio/webm' }),
            });
            if (res.transcript) {
              setInput((prev) => (prev ? `${prev} ${res.transcript}` : res.transcript));
            }
          } catch (err) {
            setError(err instanceof Error ? err.message : 'Voice transcription failed.');
          }
        };
        reader.readAsDataURL(blob);
      };
      mediaRecorderRef.current = recorder;
      setListening(true);
      recorder.start();
    } catch {
      setError('Microphone permission is needed for voice check-ins.');
      setListening(false);
    }
  };

  const speakMessage = async (text: string, idx: number) => {
    if (speakingIdx === idx) {
      audioRef.current?.pause();
      window.speechSynthesis?.cancel();
      setSpeakingIdx(null);
      return;
    }

    setSpeakingIdx(idx);
    try {
      const res = await apiFetch<{ wavBase64: string }>('/api/ai/tts', {
        method: 'POST',
        body: JSON.stringify({ text, language }),
      });
      const audio = new Audio(`data:audio/wav;base64,${res.wavBase64}`);
      audioRef.current?.pause();
      audioRef.current = audio;
      audio.onended = () => setSpeakingIdx(null);
      await audio.play();
    } catch {
      if ('speechSynthesis' in window) {
        const utter = new SpeechSynthesisUtterance(text);
        utter.lang = language === 'hi' ? 'hi-IN' : language === 'mr' ? 'mr-IN' : 'en-US';
        utter.rate = 0.92;
        utter.onend = () => setSpeakingIdx(null);
        window.speechSynthesis.speak(utter);
      } else {
        setSpeakingIdx(null);
      }
    }
  };

  const clearHistory = async () => {
    if (user) {
      await apiFetch('/api/ai/history', { method: 'DELETE' });
    }
    setMessages([]);
  };

  return (
    <div className="max-w-5xl mx-auto px-6 py-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="font-display text-3xl font-medium text-[#242230]">HealSpace AI Companion</h1>
          <p className="text-sm text-[#5C586E] mt-1">
            A calm, judgment-free space to talk, check in with your feelings, or explore gentle daily habits.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {messages.length > 0 && (
            <button
              onClick={clearHistory}
              className="px-3.5 py-2 rounded-xl border border-[#DCD6EC] bg-white text-xs font-medium text-[#5C586E] hover:text-[#242230] inline-flex items-center gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" /> Clear Conversation
            </button>
          )}
          <button
            onClick={() => onNavigate('yoga')}
            className="px-3.5 py-2 rounded-xl bg-[#EAF4F1] text-xs font-medium text-[#235F50] hover:bg-[#DCEEE8]"
          >
            Breathing Exercises
          </button>
        </div>
      </div>

      {needsSupportBanner && (
        <div className="mb-5 p-4 rounded-2xl bg-[#FDF5E6] border border-[#E9D19E] text-sm text-[#5D4516] flex items-start gap-3">
          <PhoneCall className="w-5 h-5 shrink-0 mt-0.5 text-[#9A6B16]" />
          <div>
            <p className="font-medium">You do not have to carry heavy feelings alone.</p>
            <p className="mt-1 text-xs leading-relaxed">
              HealSpace AI is here for everyday reflection, not crisis care or professional therapy. Please reach out to a trusted adult, family member, school counselor, or free confidential support: Tele-MANAS (India): <span className="font-mono">14416</span> · Kiran: <span className="font-mono">1800-599-0019</span> · US/Canada: <span className="font-mono">988</span> · International: <span className="font-mono">findahelpline.com</span>.
            </p>
          </div>
        </div>
      )}

      <div className="rounded-3xl glass-surface overflow-hidden flex flex-col h-[66vh] min-h-[460px]">
        <div ref={scrollRef} className="flex-1 overflow-y-auto p-6 space-y-4">
          {messages.length === 0 && (
            <div className="py-8 max-w-2xl mx-auto text-center">
              <Sparkles className="w-8 h-8 text-[#8B7BC7] mx-auto mb-3" />
              <h2 className="font-display text-2xl text-[#242230]">Take a breath. What’s on your mind?</h2>
              <p className="text-sm text-[#5C586E] mt-2">
                You can type or speak in English, Hindi, or Marathi. Everything here is free of judgment.
              </p>
              <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-left">
                {STARTERS[language].map((prompt, i) => (
                  <button
                    key={i}
                    onClick={() => sendMessage(prompt)}
                    className="p-3.5 rounded-xl bg-white/90 hover:bg-white border border-[#E5E0F3] text-xs sm:text-sm text-[#39354B] transition-colors"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((msg, idx) => (
            <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                  msg.role === 'user'
                    ? 'bg-[#6D5BA3] text-white'
                    : 'bg-white border border-[#E5E0F3] text-[#242230]'
                }`}
              >
                <p>{msg.content}</p>
                {msg.role === 'assistant' && (
                  <div className="mt-2 pt-2 border-t border-[#F2EFF9] flex items-center justify-between text-xs text-[#6B6680]">
                    <span>HealSpace AI · Supportive reflection</span>
                    <button
                      onClick={() => speakMessage(msg.content, idx)}
                      className="inline-flex items-center gap-1 text-[#6D5BA3] hover:underline"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>{speakingIdx === idx ? 'Stop Voice' : 'Listen'}</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}

          {sending && (
            <div className="flex justify-start">
              <div className="px-4 py-3 rounded-2xl bg-white border border-[#E5E0F3] text-sm text-[#5C586E]">
                Listening gently and composing a response...
              </div>
            </div>
          )}
        </div>

        {error && (
          <div className="mx-6 mb-3 p-3 rounded-xl bg-[#FAEEF2] border border-[#E5B8C6] text-xs text-[#6F3144]">
            {error}
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendMessage();
          }}
          className="p-4 border-t border-[#E6E1F2] bg-white/75 flex items-center gap-2.5"
        >
          <button
            type="button"
            onClick={toggleVoiceInput}
            aria-label={listening ? 'Stop voice input' : 'Start voice input'}
            className={`p-3 rounded-xl border transition-colors shrink-0 ${
              listening
                ? 'bg-[#FAEEF2] border-[#C2788D] text-[#6F3144]'
                : 'bg-white border-[#DCD6EC] text-[#5C586E] hover:text-[#242230]'
            }`}
          >
            {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </button>

          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              listening
                ? 'Listening gently...'
                : language === 'hi'
                  ? 'अपने मन की बात लिखें...'
                  : language === 'mr'
                    ? 'तुमच्या मनातील भावना लिहा...'
                    : 'Share how you are feeling today...'
            }
            className="flex-1 px-4 py-3 rounded-xl bg-white border border-[#DCD6EC] text-sm text-[#242230] focus:outline-none focus:ring-2 focus:ring-[#8B7BC7]"
          />

          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="px-5 py-3 rounded-xl bg-[#6D5BA3] hover:bg-[#5E4D92] text-white text-sm font-medium inline-flex items-center gap-1.5 disabled:opacity-50 shrink-0"
          >
            <Send className="w-4 h-4" />
            <span className="hidden sm:inline">Send</span>
          </button>
        </form>
      </div>

      <p className="mt-3 text-xs text-[#6B6680]">
        HealSpace AI never diagnoses conditions and never replaces qualified counselors, doctors, or trusted adults.
      </p>
    </div>
  );
};
