import React, { useEffect, useRef, useState } from 'react';
import { Play, Square, Volume2 } from 'lucide-react';
import type { Language, WellnessContentItem } from '../types';
import { apiFetch } from '../utils/api';

interface YogaBreathingPageProps {
  language: Language;
}

export const YogaBreathingPage: React.FC<YogaBreathingPageProps> = ({ language }) => {
  const [items, setItems] = useState<WellnessContentItem[]>([]);
  const [filterSection, setFilterSection] = useState<string>('all');
  const [activeItem, setActiveItem] = useState<WellnessContentItem | null>(null);
  const [running, setRunning] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [breathStage, setBreathStage] = useState<'Inhale Gently' | 'Hold Softly' | 'Exhale Slowly'>('Inhale Gently');
  const [speaking, setSpeaking] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const res = await apiFetch<{ items: WellnessContentItem[] }>('/api/wellness-content');
        setItems(res.items);
        if (res.items[0]) setActiveItem(res.items[0]);
      } catch {
        // Ignore
      }
    })();
  }, []);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          return 0;
        }
        const cycle = (prev % 12);
        if (cycle >= 8) setBreathStage('Inhale Gently');
        else if (cycle >= 5) setBreathStage('Hold Softly');
        else setBreathStage('Exhale Slowly');
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running]);

  useEffect(() => {
    return () => {
      audioRef.current?.pause();
      window.speechSynthesis?.cancel();
    };
  }, []);

  const startPractice = (item: WellnessContentItem) => {
    setActiveItem(item);
    setSecondsLeft(item.duration_min * 60);
    setBreathStage('Inhale Gently');
    setRunning(true);
  };

  const playVoiceGuidance = async (item: WellnessContentItem) => {
    if (speaking) {
      audioRef.current?.pause();
      window.speechSynthesis?.cancel();
      setSpeaking(false);
      return;
    }
    const script = `${item.title}. ${item.description}. Move gently at your own pace, and pause immediately if anything feels uncomfortable.`;
    setSpeaking(true);
    try {
      const res = await apiFetch<{ wavBase64: string }>('/api/ai/tts', {
        method: 'POST',
        body: JSON.stringify({ text: script, language }),
      });
      const audio = new Audio(`data:audio/wav;base64,${res.wavBase64}`);
      audioRef.current?.pause();
      audioRef.current = audio;
      audio.onended = () => setSpeaking(false);
      await audio.play();
    } catch {
      if ('speechSynthesis' in window) {
        const u = new SpeechSynthesisUtterance(script);
        u.rate = 0.88;
        u.onend = () => setSpeaking(false);
        window.speechSynthesis.speak(u);
      } else {
        setSpeaking(false);
      }
    }
  };

  const visible =
    filterSection === 'all' ? items : items.filter((i) => i.section === filterSection);

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;

  return (
    <div className="max-w-6xl mx-auto px-6 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-medium text-[#242230]">Yoga & Breathing Library</h1>
          <p className="text-sm text-[#5C586E] mt-1">
            Beginner-friendly stretching, guided breathing, mindfulness, and short body relaxation breaks.
          </p>
        </div>

        <div className="flex p-1 rounded-xl bg-[#EFEAF8] gap-1">
          {[
            { id: 'all', label: 'All' },
            { id: 'yoga', label: 'Yoga & Stretch' },
            { id: 'breathing', label: 'Breathing' },
            { id: 'meditation', label: 'Mindfulness' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilterSection(tab.id)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                filterSection === tab.id ? 'bg-white text-[#242230] shadow-xs' : 'text-[#5C586E]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Safety reminder */}
      <div className="p-4 rounded-2xl bg-[#FDF5E6] border border-[#EAD5A8] text-xs sm:text-sm text-[#5D4516]">
        Comfort first: Keep every movement soft and pain-free. Stop immediately if any stretch or breathing exercise feels uncomfortable or dizzy.
      </div>

      {/* Active Guided Demonstration Panel */}
      {activeItem && (
        <div className="rounded-3xl p-6 sm:p-8 glass-surface-tint grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5 flex flex-col items-center justify-center">
            <div className="relative w-52 h-52 flex items-center justify-center">
              <div
                className={`absolute inset-4 rounded-full bg-gradient-to-br from-[#B8A9E3]/45 via-[#9CCFC0]/40 to-[#A5CBE4]/45 transition-transform duration-[3000ms] ease-in-out ${
                  running && breathStage === 'Inhale Gently'
                    ? 'scale-115'
                    : running && breathStage === 'Exhale Slowly'
                      ? 'scale-90'
                      : 'scale-100'
                }`}
              />
              {/* Animated gentle yoga/lotus figure SVG */}
              <svg viewBox="0 0 120 120" className="relative w-32 h-32" fill="none">
                <circle cx="60" cy="30" r="10" fill="#6D5BA3" fillOpacity="0.85" />
                <path
                  d="M60 44 C48 54 44 68 38 78 M60 44 C72 54 76 68 82 78"
                  stroke="#2D7A67"
                  strokeWidth="4"
                  strokeLinecap="round"
                />
                <path
                  d="M36 82 Q60 94 84 82"
                  stroke="#6D5BA3"
                  strokeWidth="5"
                  strokeLinecap="round"
                />
                <path
                  d="M60 42 L60 76"
                  stroke="#2D7A67"
                  strokeWidth="5"
                  strokeLinecap="round"
                />
              </svg>
            </div>
            <p className="text-sm font-medium text-[#242230] mt-2">
              {running ? breathStage : 'Ready when you are'}
            </p>
            <p className="font-mono text-2xl tabular-nums text-[#6D5BA3] mt-1">
              {running ? `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}` : `${activeItem.duration_min}:00`}
            </p>
          </div>

          <div className="lg:col-span-7 space-y-4">
            <p className="text-xs text-[#2D7A67] font-medium">
              {activeItem.category} · {activeItem.level} · {activeItem.duration_min} min
            </p>
            <h2 className="font-display text-3xl font-medium text-[#242230]">{activeItem.title}</h2>
            <p className="text-sm sm:text-base text-[#4A465C] leading-relaxed">{activeItem.description}</p>

            <div className="flex flex-wrap gap-3 pt-2">
              <button
                onClick={() => (running ? setRunning(false) : startPractice(activeItem))}
                className="px-5 py-3 rounded-xl bg-[#2D7A67] hover:bg-[#236252] text-white text-sm font-medium inline-flex items-center gap-2"
              >
                {running ? <Square className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                <span>{running ? 'Pause Session' : 'Begin Guided Timer'}</span>
              </button>

              <button
                onClick={() => playVoiceGuidance(activeItem)}
                className="px-5 py-3 rounded-xl bg-white border border-[#DCD6EC] hover:bg-[#F3F1F8] text-[#242230] text-sm font-medium inline-flex items-center gap-2"
              >
                <Volume2 className="w-4 h-4 text-[#6D5BA3]" />
                <span>{speaking ? 'Stop Voice Guide' : 'Voice Instructions'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Library Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {visible.map((item) => (
          <div key={item.id} className="p-5 rounded-2xl glass-surface flex flex-col justify-between">
            <div>
              <p className="text-xs text-[#6D5BA3] font-medium">
                {item.category} · {item.duration_min} min · {item.level}
              </p>
              <h3 className="font-display text-xl font-medium text-[#242230] mt-1.5">{item.title}</h3>
              <p className="text-sm text-[#5C586E] mt-2 leading-relaxed">{item.description}</p>
            </div>
            <button
              onClick={() => startPractice(item)}
              className="mt-5 w-full py-2.5 rounded-xl bg-[#EFEAF8] hover:bg-[#E4DCF4] text-[#4A3B7A] text-xs font-medium"
            >
              Open Practice
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
