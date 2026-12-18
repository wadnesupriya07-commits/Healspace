import React, { useState } from 'react';
import { Compass, Volume2, Wind } from 'lucide-react';
import { IMAGES, NATURE_WORLDS, UI_TEXT } from '../i18n';
import type { Language } from '../types';
import { BloomingLotusIcon } from './NatureParticles';
import { Panorama360Viewer } from './Panorama360Viewer';

interface GangaKeKinarePageProps {
  language: Language;
}

export const GangaKeKinarePage: React.FC<GangaKeKinarePageProps> = ({ language }) => {
  const [immersiveOpen, setImmersiveOpen] = useState(false);
  const gangaEnv = NATURE_WORLDS[0];
  const t = UI_TEXT[language];

  return (
    <div className="max-w-6xl mx-auto px-6 py-8 space-y-8">
      {/* Arrival Showcase */}
      <div className="relative rounded-3xl overflow-hidden min-h-[540px] flex items-center justify-center text-center text-white shadow-md">
        <img
          src={IMAGES.ganga}
          alt="Ganga Ke Kinare Himalayan river sunrise"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(18,30,38,0.42) 0%, rgba(18,30,38,0.58) 55%, rgba(16,25,32,0.82) 100%)',
          }}
        />
        <div
          className="animate-water pointer-events-none absolute inset-x-0 bottom-0 h-32 opacity-40"
          style={{
            background:
              'linear-gradient(90deg, transparent 0%, rgba(165,203,228,0.35) 50%, transparent 100%)',
          }}
        />

        <div className="relative z-10 px-6 py-16 max-w-2xl mx-auto flex flex-col items-center">
          <BloomingLotusIcon className="w-16 h-16 mb-5" />
          <p className="text-xs tracking-wide text-[#B7E3D6]">
            Signature Sanctuary · Himalayan Riverbanks
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-medium mt-2 leading-tight">
            Ganga Ke Kinare
          </h1>
          <p className="font-display text-xl sm:text-2xl text-white/95 mt-4">
            {t.gangaQuote}
          </p>
          <p className="mt-4 text-sm sm:text-base text-white/85 leading-relaxed max-w-xl">
            Step into a 360° panoramic riverbank sanctuary framed by misty green mountains, golden dawn light, birdsong, and flowing river water.
          </p>

          <button
            onClick={() => setImmersiveOpen(true)}
            className="mt-8 px-8 py-4 rounded-2xl bg-white text-[#1C2A32] hover:bg-[#F3F8F6] text-sm font-semibold tracking-wide shadow-lg transition-transform active:scale-95"
          >
            {t.enterGanga}
          </button>

          <p className="mt-5 text-[11px] text-white/70">
            Interactive 360° panoramic sanctuary crafted from nature photography and procedural Web Audio (not a live camera feed).
          </p>
        </div>
      </div>

      {/* Inline preview & highlights */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="p-6 rounded-2xl glass-surface">
          <Compass className="w-5 h-5 text-[#2D7A67]" />
          <h2 className="font-display text-lg font-medium text-[#242230] mt-3">360° Look Around & VR</h2>
          <p className="mt-1.5 text-sm text-[#5C586E]">
            Drag smoothly across the river valley, enable mobile gyroscope motion, enter fullscreen, or switch into stereo VR split view.
          </p>
        </div>
        <div className="p-6 rounded-2xl glass-surface">
          <Volume2 className="w-5 h-5 text-[#3B82A6]" />
          <h2 className="font-display text-lg font-medium text-[#242230] mt-3">River, Birds & Wind Audio</h2>
          <p className="mt-1.5 text-sm text-[#5C586E]">
            Gentle flowing river waves layered with forest breeze and distant bird calls—switch between golden sunrise and sunset lighting.
          </p>
        </div>
        <div className="p-6 rounded-2xl glass-surface">
          <Wind className="w-5 h-5 text-[#6D5BA3]" />
          <h2 className="font-display text-lg font-medium text-[#242230] mt-3">Guided Breathing Circle</h2>
          <p className="mt-1.5 text-sm text-[#5C586E]">
            Follow the soft 4-4-6-2 breathing ring hovering calmly over the water whenever your mind needs stillness.
          </p>
        </div>
      </div>

      {/* Fullscreen Immersive Overlay */}
      {immersiveOpen && (
        <Panorama360Viewer
          environment={gangaEnv}
          environments={NATURE_WORLDS}
          isFullscreenOverlay
          showBreathingGuide
          headlineQuote={t.gangaQuote}
          onExit={() => setImmersiveOpen(false)}
        />
      )}
    </div>
  );
};
