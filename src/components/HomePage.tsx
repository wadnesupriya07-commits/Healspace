import React from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Compass,
  Feather,
  HeartHandshake,
  MessageCircleHeart,
  Music2,
  Sparkles,
  Sun,
  Waves,
} from 'lucide-react';
import { DAILY_INSPIRATIONS, IMAGES, UI_TEXT } from '../i18n';
import type { Language, PageId, User } from '../types';
import { BloomingLotusIcon } from './NatureParticles';

interface HomePageProps {
  language: Language;
  user: User | null;
  onNavigate: (page: PageId) => void;
  onOpenPeacefulMoment: () => void;
  onOpenAuth: () => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  language,
  user,
  onNavigate,
  onOpenPeacefulMoment,
  onOpenAuth,
}) => {
  const t = UI_TEXT[language];
  const todayQuote = DAILY_INSPIRATIONS[new Date().getDate() % DAILY_INSPIRATIONS.length];

  return (
    <div className="relative">
      {/* FULL-SCREEN NATURE HERO */}
      <section className="relative min-h-[88vh] flex items-center overflow-hidden">
        <img
          src={IMAGES.ganga}
          alt="Sunrise over the sacred Ganga river and lush Himalayan foothills"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover"
        />

        {/* Soft sunlight glow & contrast scrim */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(22,32,40,0.48) 0%, rgba(28,42,50,0.34) 55%, rgba(250,248,245,0.98) 100%)',
          }}
        />
        <div
          className="pointer-events-none absolute -top-24 right-[10%] w-96 h-96 rounded-full opacity-50 blur-3xl"
          style={{ background: 'radial-gradient(circle, rgba(255,222,168,0.65), transparent 70%)' }}
        />

        {/* Subtle flowing river shimmer */}
        <div
          className="animate-water pointer-events-none absolute inset-x-0 bottom-16 h-24 opacity-45"
          style={{
            background:
              'linear-gradient(90deg, transparent 0%, rgba(165,203,228,0.4) 40%, rgba(156,207,192,0.4) 65%, transparent 100%)',
          }}
        />

        <div className="relative z-10 max-w-6xl mx-auto px-6 py-24 w-full">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-3xl"
          >
            <p className="text-sm font-medium tracking-wide text-white/90 mb-4">
              {t.tagline}
            </p>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-medium text-white leading-[1.12] drop-shadow-sm">
              {t.heroHeadline}
            </h1>
            <p className="mt-5 text-base sm:text-lg text-white/92 max-w-2xl leading-relaxed">
              {t.heroSub}
            </p>

            {/* 4 Primary Hero Actions */}
            <div className="mt-9 flex flex-wrap items-center gap-3.5">
              <button
                onClick={() => (user ? onNavigate('dashboard') : onOpenAuth())}
                className="px-6 py-3.5 rounded-xl bg-[#6D5BA3] hover:bg-[#5E4D92] text-white text-sm font-medium shadow-md transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                <span>{user ? t.ctaDashboard : t.ctaJourney}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                onClick={onOpenPeacefulMoment}
                className="px-6 py-3.5 rounded-xl bg-white/92 hover:bg-white text-[#242230] text-sm font-medium shadow-sm transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                <Sun className="w-4 h-4 text-[#2D7A67]" />
                <span>{t.btnPeacefulMoment}</span>
              </button>

              <button
                onClick={() => onNavigate('nature')}
                className="px-5 py-3.5 rounded-xl bg-white/20 hover:bg-white/30 backdrop-blur-md border border-white/35 text-white text-sm font-medium transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                <Compass className="w-4 h-4" />
                <span>{t.btnExploreNature}</span>
              </button>

              <button
                onClick={() => onNavigate('ai')}
                className="px-5 py-3.5 rounded-xl bg-white/20 hover:bg-white/30 backdrop-blur-md border border-white/35 text-white text-sm font-medium transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                <MessageCircleHeart className="w-4 h-4" />
                <span>{t.btnTalkAI}</span>
              </button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* SIGNATURE FEATURE: GANGA KE KINARE */}
      <section className="max-w-6xl mx-auto px-6 py-16">
        <div className="rounded-3xl overflow-hidden glass-surface-tint grid grid-cols-1 lg:grid-cols-12 items-stretch shadow-sm">
          <div className="lg:col-span-7 relative min-h-[320px] lg:min-h-[420px]">
            <img
              src={IMAGES.ganga}
              alt="Ganga Ke Kinare panoramic sanctuary view"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#16222A]/65 via-transparent to-transparent" />
            <div className="absolute bottom-5 left-6 right-6 text-white">
              <p className="text-xs text-white/85">360° Interactive Sanctuary · Flowing River & Himalayan Dawn</p>
              <p className="font-display text-2xl mt-1">{t.gangaQuote}</p>
            </div>
          </div>

          <div className="lg:col-span-5 p-8 sm:p-10 flex flex-col justify-center">
            <BloomingLotusIcon className="w-11 h-11 mb-4" />
            <h2 className="font-display text-3xl font-medium text-[#242230]">
              Ganga Ke Kinare
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[#4F4B61] leading-relaxed">
              Step onto quiet Himalayan riverbanks at sunrise. Look around in full 360° view, listen to flowing water and morning birds, and rest inside a guided breathing circle.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                onClick={() => onNavigate('ganga')}
                className="px-6 py-3 rounded-xl bg-[#2D7A67] hover:bg-[#246353] text-white text-sm font-medium transition-colors whitespace-nowrap"
              >
                {t.enterGanga}
              </button>
              <button
                onClick={() => onNavigate('music')}
                className="px-5 py-3 rounded-xl bg-white border border-[#DCD6EC] hover:bg-[#F3F1F8] text-[#242230] text-sm font-medium transition-colors whitespace-nowrap"
              >
                Ganga Meditation Audio
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ASYMMETRIC SANCTUARY SPACES GRID */}
      <section className="max-w-6xl mx-auto px-6 py-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display text-3xl font-medium text-[#242230]">
              Quiet Tools For Everyday Calm
            </h2>
            <p className="mt-1.5 text-sm text-[#5C586E]">
              Move gently between reflection, nature, sound, and supportive conversation—without pressure.
            </p>
          </div>
          <button
            onClick={() => onNavigate('inspiration')}
            className="text-sm font-medium text-[#6D5BA3] hover:underline whitespace-nowrap"
          >
            Read Daily Inspiration →
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          {/* Featured Healing Music Card */}
          <div
            onClick={() => onNavigate('music')}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === 'Enter' && onNavigate('music')}
            className="md:col-span-7 rounded-2xl overflow-hidden glass-surface hover:shadow-md transition-shadow cursor-pointer grid grid-cols-1 sm:grid-cols-2 items-stretch"
          >
            <img
              src={IMAGES.lotus}
              alt="Blooming lotus on calm water"
              referrerPolicy="no-referrer"
              className="w-full h-56 sm:h-full object-cover"
            />
            <div className="p-6 flex flex-col justify-between">
              <div>
                <p className="text-xs text-[#2D7A67] font-medium">HealSpace Melodies · 13 Categories</p>
                <h3 className="font-display text-2xl font-medium text-[#242230] mt-2">
                  Healing Music & Nature Soundscapes
                </h3>
                <p className="mt-2 text-sm text-[#5C586E] leading-relaxed">
                  Ganga Meditation, Forest Dreams, Rainy Peace, gentle flute, piano, sleep timers, and custom playlists.
                </p>
              </div>
              <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-[#6D5BA3]">
                <Music2 className="w-4 h-4" /> Open Music Player
              </span>
            </div>
          </div>

          {/* Daily Inspiration Highlight */}
          <div className="md:col-span-5 rounded-2xl p-7 bg-gradient-to-br from-[#F3F0FA] via-[#FAF8F5] to-[#ECF6F3] border border-[#DCD6EC] flex flex-col justify-between">
            <div>
              <p className="text-xs text-[#6D5BA3] font-medium">Today’s Reflection</p>
              <p className="font-display text-xl text-[#242230] mt-3 leading-snug">
                “{todayQuote.quote}”
              </p>
              <p className="mt-3 text-sm text-[#5C586E]">{todayQuote.reflection}</p>
            </div>
            <button
              onClick={() => onNavigate('journal')}
              className="mt-6 self-start inline-flex items-center gap-2 text-sm font-medium text-[#2D7A67] hover:underline"
            >
              <Feather className="w-4 h-4" /> Write in Private Journal
            </button>
          </div>

          {/* Secondary interactive pathways */}
          <button
            onClick={() => onNavigate('ai')}
            className="md:col-span-4 text-left p-6 rounded-2xl glass-surface hover:bg-white transition-colors"
          >
            <Sparkles className="w-5 h-5 text-[#6D5BA3]" />
            <h3 className="font-display text-xl font-medium text-[#242230] mt-3">HealSpace AI Companion</h3>
            <p className="mt-1.5 text-sm text-[#5C586E]">
              Supportive text & voice check-ins in English, Hindi, or Marathi with gentle grounding ideas.
            </p>
          </button>

          <button
            onClick={() => onNavigate('feelings')}
            className="md:col-span-4 text-left p-6 rounded-2xl glass-surface hover:bg-white transition-colors"
          >
            <HeartHandshake className="w-5 h-5 text-[#2D7A67]" />
            <h3 className="font-display text-xl font-medium text-[#242230] mt-3">Share Your Feelings</h3>
            <p className="mt-1.5 text-sm text-[#5C586E]">
              Express thoughts anonymously with auto-generated nature aliases and AI-moderated kindness.
            </p>
          </button>

          <button
            onClick={() => onNavigate('yoga')}
            className="md:col-span-4 text-left p-6 rounded-2xl glass-surface hover:bg-white transition-colors"
          >
            <Waves className="w-5 h-5 text-[#3B82A6]" />
            <h3 className="font-display text-xl font-medium text-[#242230] mt-3">Yoga & Breathing Library</h3>
            <p className="mt-1.5 text-sm text-[#5C586E]">
              Beginner stretches, guided breath pacing, and gentle voice instructions at your own comfort.
            </p>
          </button>
        </div>
      </section>

      {/* SAFETY & NON-CLINICAL TRANSPARENCY */}
      <section className="max-w-6xl mx-auto px-6 py-10">
        <div className="rounded-2xl p-6 bg-[#F2F6F5] border border-[#D4E6E1] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-xs sm:text-sm text-[#3F5751] leading-relaxed max-w-3xl">
            {t.disclaimer}
          </p>
          <button
            onClick={() => onNavigate('community')}
            className="px-4 py-2.5 rounded-xl bg-white border border-[#C6DDD6] text-xs font-medium text-[#2D7A67] hover:bg-[#EAF4F1] transition-colors whitespace-nowrap shrink-0"
          >
            Visit Safe Community
          </button>
        </div>
      </section>
    </div>
  );
};
