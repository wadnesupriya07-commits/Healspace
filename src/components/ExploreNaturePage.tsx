import React, { useState } from 'react';
import { Compass } from 'lucide-react';
import { NATURE_WORLDS } from '../i18n';
import type { NatureEnvironment } from '../types';
import { Panorama360Viewer } from './Panorama360Viewer';

export const ExploreNaturePage: React.FC = () => {
  const [activeEnv, setActiveEnv] = useState<NatureEnvironment>(NATURE_WORLDS[1]);

  return (
    <div className="max-w-6xl mx-auto px-6 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-medium text-[#242230]">360° Nature World</h1>
          <p className="text-sm text-[#5C586E] mt-1">
            Move gently between forests, Himalayan lakes, rainy botanical gardens, coastal dawns, and peaceful riverbanks.
          </p>
        </div>
        <span className="text-xs text-[#6B6680] inline-flex items-center gap-1.5">
          <Compass className="w-4 h-4 text-[#2D7A67]" /> Drag to look around · Use dock for sound & fullscreen
        </span>
      </div>

      {/* Active Interactive 360° Canvas */}
      <Panorama360Viewer
        environment={activeEnv}
        environments={NATURE_WORLDS}
        onSelectEnvironment={setActiveEnv}
        showBreathingGuide={false}
      />

      {/* Environment Selector Grid */}
      <div>
        <h2 className="font-display text-xl font-medium text-[#242230] mb-4">Choose a Natural Sanctuary</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {NATURE_WORLDS.map((env) => {
            const active = env.id === activeEnv.id;
            return (
              <button
                key={env.id}
                onClick={() => setActiveEnv(env)}
                className={`text-left rounded-2xl overflow-hidden border transition-all ${
                  active
                    ? 'border-[#6D5BA3] ring-2 ring-[#8B7BC7]/40 bg-white shadow-sm'
                    : 'border-[#E5E0F3] bg-white/80 hover:bg-white'
                }`}
              >
                <img
                  src={env.image}
                  alt={env.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-28 object-cover"
                />
                <div className="p-3.5">
                  <p className="text-[11px] text-[#2D7A67] font-medium">{env.category}</p>
                  <h3 className="font-medium text-sm text-[#242230] mt-0.5 line-clamp-1">{env.title}</h3>
                  <p className="text-xs text-[#5C586E] mt-1 line-clamp-2">{env.subtitle}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
