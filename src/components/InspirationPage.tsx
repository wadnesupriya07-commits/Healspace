import React from 'react';
import { Feather, Sparkles } from 'lucide-react';
import { DAILY_INSPIRATIONS, IMAGES } from '../i18n';
import type { PageId } from '../types';

interface InspirationPageProps {
  onNavigate: (page: PageId) => void;
}

export const InspirationPage: React.FC<InspirationPageProps> = ({ onNavigate }) => {
  return (
    <div className="max-w-5xl mx-auto px-6 py-8 space-y-8">
      <div className="rounded-3xl overflow-hidden relative min-h-[260px] flex items-end text-white">
        <img
          src={IMAGES.ocean}
          alt="Pastel sunrise sky over calm coastal cove"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#18242D]/85 via-[#18242D]/40 to-transparent" />
        <div className="relative z-10 p-8">
          <p className="text-xs text-[#BCE3D7]">Daily Inspiration</p>
          <h1 className="font-display text-3xl sm:text-4xl font-medium mt-1">
            Gentle Words & Nature Reflections
          </h1>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {DAILY_INSPIRATIONS.map((item, idx) => (
          <article key={idx} className="rounded-2xl p-6 glass-surface flex flex-col justify-between space-y-4">
            <div>
              <Sparkles className="w-4 h-4 text-[#6D5BA3] mb-3" />
              <p className="font-display text-xl text-[#242230] leading-snug">“{item.quote}”</p>
              <p className="mt-3 text-sm text-[#4F4B61]">{item.reflection}</p>
            </div>
            <div className="pt-3 border-t border-[#EFEAF8]">
              <p className="text-xs font-medium text-[#2D7A67]">Gratitude & Reflection Prompt</p>
              <p className="text-xs text-[#5C586E] mt-1">{item.prompt}</p>
            </div>
          </article>
        ))}
      </div>

      <div className="text-center">
        <button
          onClick={() => onNavigate('journal')}
          className="px-6 py-3 rounded-xl bg-[#6D5BA3] hover:bg-[#5E4D92] text-white text-sm font-medium inline-flex items-center gap-2"
        >
          <Feather className="w-4 h-4" /> Save a Thought in Your Private Journal
        </button>
      </div>
    </div>
  );
};
