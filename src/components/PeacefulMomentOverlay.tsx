import React, { useEffect, useState } from 'react';
import { Volume2, VolumeX, X } from 'lucide-react';
import { IMAGES, UI_TEXT } from '../i18n';
import type { Language } from '../types';
import { soundEngine } from '../utils/soundEngine';
import { BloomingLotusIcon, NatureParticles } from './NatureParticles';

interface PeacefulMomentOverlayProps {
  isOpen: boolean;
  onClose: () => void;
  language: Language;
}

type BreathPhase = 'Inhale slowly' | 'Rest gently' | 'Exhale softly' | 'Pause';

export const PeacefulMomentOverlay: React.FC<PeacefulMomentOverlayProps> = ({
  isOpen,
  onClose,
  language,
}) => {
  const [audioOn, setAudioOn] = useState(false);
  const [phase, setPhase] = useState<BreathPhase>('Inhale slowly');
  const [count, setCount] = useState(4);

  useEffect(() => {
    if (!isOpen) {
      if (audioOn) {
        soundEngine.stop();
        setAudioOn(false);
      }
      return;
    }

    const cycle: Array<{ label: BreathPhase; seconds: number }> = [
      { label: 'Inhale slowly', seconds: 4 },
      { label: 'Rest gently', seconds: 4 },
      { label: 'Exhale softly', seconds: 6 },
      { label: 'Pause', seconds: 2 },
    ];
    let stepIdx = 0;
    let remaining = cycle[0].seconds;
    setPhase(cycle[0].label);
    setCount(remaining);

    const timer = window.setInterval(() => {
      remaining -= 1;
      if (remaining <= 0) {
        stepIdx = (stepIdx + 1) % cycle.length;
        remaining = cycle[stepIdx].seconds;
        setPhase(cycle[stepIdx].label);
      }
      setCount(remaining);
    }, 1000);

    return () => window.clearInterval(timer);
  }, [isOpen]);

  if (!isOpen) return null;

  const toggleAudio = () => {
    if (audioOn) {
      soundEngine.stop();
      setAudioOn(false);
    } else {
      soundEngine.startPreset('ganga');
      setAudioOn(true);
    }
  };

  const scaleClass =
    phase === 'Inhale slowly'
      ? 'scale-125'
      : phase === 'Rest gently'
        ? 'scale-125'
        : phase === 'Exhale softly'
          ? 'scale-95'
          : 'scale-95';

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-between overflow-hidden bg-[#182830] text-white">
      <img
        src={IMAGES.lake}
        alt="Calm Himalayan mountain lake at twilight"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover opacity-80"
      />
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 35%, rgba(255,235,205,0.22), rgba(20,34,42,0.58) 65%, rgba(16,25,32,0.82) 100%)',
        }}
      />

      {/* Gentle flowing river shimmer */}
      <div
        className="animate-water pointer-events-none absolute inset-x-0 bottom-0 h-1/3 opacity-40"
        style={{
          background:
            'linear-gradient(180deg, transparent 0%, rgba(122, 189, 209, 0.25) 55%, rgba(82, 168, 144, 0.28) 100%)',
        }}
      />

      <NatureParticles variant="all" />

      {/* Top controls */}
      <div className="relative z-10 flex items-center justify-between px-6 py-5">
        <button
          onClick={toggleAudio}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/20 text-sm font-medium transition-colors"
        >
          {audioOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          <span>{audioOn ? 'River & Healing Audio On' : 'Play River & Healing Audio'}</span>
        </button>

        <button
          onClick={() => {
            soundEngine.stop();
            setAudioOn(false);
            onClose();
          }}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/20 hover:bg-white/30 backdrop-blur-md border border-white/25 text-sm font-medium transition-colors"
        >
          <X className="w-4 h-4" />
          <span>{UI_TEXT[language].exitSanctuary}</span>
        </button>
      </div>

      {/* Center breathing sanctuary */}
      <div className="relative z-10 flex flex-col items-center justify-center text-center px-6 my-auto">
        <BloomingLotusIcon className="w-14 h-14 mb-4" />
        <h2 className="font-display text-3xl sm:text-4xl font-medium tracking-tight max-w-xl text-white drop-shadow-sm">
          {UI_TEXT[language].peacefulQuote}
        </h2>
        <p className="mt-2 text-sm text-white/80 max-w-md">
          Follow the gentle circle at your own pace. Unclench your jaw, drop your shoulders, and breathe.
        </p>

        <div className="mt-10 relative flex items-center justify-center w-56 h-56">
          <div
            className={`absolute inset-0 rounded-full bg-gradient-to-br from-[#B8A9E3]/40 via-[#88C5B0]/35 to-[#8FC7D9]/40 blur-md transition-transform duration-[4000ms] ease-in-out ${scaleClass}`}
          />
          <div
            className={`relative w-44 h-44 rounded-full border border-white/45 bg-white/15 backdrop-blur-md flex flex-col items-center justify-center transition-transform duration-[4000ms] ease-in-out ${scaleClass}`}
          >
            <span className="text-base font-medium text-white">{phase}</span>
            <span className="mt-1 font-mono text-2xl tabular-nums text-white/90">{count}</span>
          </div>
        </div>
      </div>

      <div className="relative z-10 text-center pb-6 px-6 text-xs text-white/75">
        Pause whenever you need. You can leave this space at any time.
      </div>
    </div>
  );
};
