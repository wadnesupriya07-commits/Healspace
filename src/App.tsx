import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Menu, Pause, Play, Square, Sun, X } from 'lucide-react';
import { AdminDashboardPage } from './components/AdminDashboardPage';
import { AiCompanionPage } from './components/AiCompanionPage';
import { NatureAvatar } from './components/Avatars';
import { AuthModal } from './components/AuthModal';
import { CommunityPage } from './components/CommunityPage';
import { DailyPeacePage } from './components/DailyPeacePage';
import { DashboardPage } from './components/DashboardPage';
import { ExploreNaturePage } from './components/ExploreNaturePage';
import { GangaKeKinarePage } from './components/GangaKeKinarePage';
import { HealingMusicPage } from './components/HealingMusicPage';
import { HomePage } from './components/HomePage';
import { InspirationPage } from './components/InspirationPage';
import { JournalPage } from './components/JournalPage';
import { MoodTrackerPage } from './components/MoodTrackerPage';
import { NatureParticles } from './components/NatureParticles';
import { PeacefulMomentOverlay } from './components/PeacefulMomentOverlay';
import { ProfileSettingsPage } from './components/ProfileSettingsPage';
import { ShareFeelingsPage } from './components/ShareFeelingsPage';
import { YogaBreathingPage } from './components/YogaBreathingPage';
import { UI_TEXT } from './i18n';
import type { HealingTrack, Language, PageId, User } from './types';
import { soundEngine } from './utils/soundEngine';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [language, setLanguage] = useState<Language>('en');
  const [activePage, setActivePage] = useState<PageId>('home');
  const [authOpen, setAuthOpen] = useState(false);
  const [peacefulOpen, setPeacefulOpen] = useState(false);
  const [sanctuaryMenuOpen, setSanctuaryMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Persistent background audio state
  const [currentTrack, setCurrentTrack] = useState<HealingTrack | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  const t = UI_TEXT[language];

  const navigate = (page: PageId) => {
    setActivePage(page);
    setSanctuaryMenuOpen(false);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectAndPlay = (track: HealingTrack) => {
    setCurrentTrack(track);
    soundEngine.startPreset(track.preset);
    setIsPlaying(true);
  };

  const handleTogglePlay = () => {
    if (!currentTrack) return;
    if (isPlaying) {
      soundEngine.stop();
      setIsPlaying(false);
    } else {
      soundEngine.startPreset(currentTrack.preset);
      setIsPlaying(true);
    }
  };

  const handleStopAudio = () => {
    soundEngine.stop();
    setIsPlaying(false);
  };

  const handleUserAuth = (authedUser: User) => {
    setUser(authedUser);
    setLanguage(authedUser.language || 'en');
    if (activePage === 'home') {
      navigate('dashboard');
    }
  };

  const sanctuaryLinks: Array<{ id: PageId; label: string }> = [
    ...(user ? [{ id: 'dashboard' as PageId, label: 'Dashboard' }] : []),
    { id: 'mood', label: 'Mood Tracker' },
    { id: 'journal', label: 'Private Journal' },
    { id: 'daily-peace', label: 'My Daily Peace' },
    { id: 'yoga', label: 'Yoga & Breathing' },
    { id: 'feelings', label: 'Share Feelings' },
    { id: 'community', label: 'Community Rooms' },
    { id: 'inspiration', label: 'Daily Inspiration' },
    ...(user ? [{ id: 'profile' as PageId, label: 'Profile & Settings' }] : []),
    { id: 'admin', label: 'Admin Sanctuary' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F5] text-[#242230] relative">
      <NatureParticles variant="leaves" />

      {/* STRICT 3-ZONE TOP BAR CONTRACT */}
      <header className="sticky top-0 z-40 bg-[#FAF8F5]/90 backdrop-blur-md border-b border-[#E8E3F3]">
        <div className="max-w-7xl mx-auto px-5 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element Brand Wordmark */}
          <button
            onClick={() => navigate('home')}
            className="font-display text-xl font-semibold tracking-tight text-[#242230] whitespace-nowrap shrink-0"
          >
            {t.brand}
          </button>

          {/* Zone 2: 5 concise single-line text nav links */}
          <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-[#4F4B61]">
            <button
              onClick={() => navigate('ganga')}
              className={`hover:text-[#242230] transition-colors whitespace-nowrap shrink-0 ${
                activePage === 'ganga' ? 'text-[#2D7A67] underline underline-offset-4' : ''
              }`}
            >
              {t.navGanga}
            </button>
            <button
              onClick={() => navigate('nature')}
              className={`hover:text-[#242230] transition-colors whitespace-nowrap shrink-0 ${
                activePage === 'nature' ? 'text-[#2D7A67] underline underline-offset-4' : ''
              }`}
            >
              {t.navNature}
            </button>
            <button
              onClick={() => navigate('music')}
              className={`hover:text-[#242230] transition-colors whitespace-nowrap shrink-0 ${
                activePage === 'music' ? 'text-[#6D5BA3] underline underline-offset-4' : ''
              }`}
            >
              {t.navMusic}
            </button>
            <button
              onClick={() => navigate('ai')}
              className={`hover:text-[#242230] transition-colors whitespace-nowrap shrink-0 ${
                activePage === 'ai' ? 'text-[#6D5BA3] underline underline-offset-4' : ''
              }`}
            >
              {t.navAI}
            </button>
            <div className="relative">
              <button
                onClick={() => setSanctuaryMenuOpen((v) => !v)}
                className="hover:text-[#242230] transition-colors whitespace-nowrap shrink-0"
              >
                {t.navMore} ▾
              </button>
              {sanctuaryMenuOpen && (
                <div className="absolute right-0 mt-3 w-56 rounded-2xl bg-white border border-[#E4DFF2] shadow-lg p-2 z-50">
                  {sanctuaryLinks.map((item) => (
                    <button
                      key={item.id}
                      onClick={() => navigate(item.id)}
                      className={`w-full text-left px-3.5 py-2 rounded-xl text-xs font-medium transition-colors ${
                        activePage === item.id
                          ? 'bg-[#EFEAF8] text-[#4A3B7A]'
                          : 'text-[#3F3B50] hover:bg-[#FAF8F5]'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </nav>

          {/* Zone 3: 1 Primary Action (+ mobile menu trigger on small screens) */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={() => (user ? navigate('dashboard') : setAuthOpen(true))}
              className="hidden sm:inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#6D5BA3] hover:bg-[#5E4D92] text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0"
            >
              {user && <NatureAvatar avatarId={user.avatar_id} size={20} />}
              <span>{user ? t.ctaDashboard : t.ctaJourney}</span>
            </button>

            <button
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="lg:hidden p-2 rounded-xl text-[#242230] hover:bg-[#EFEAF8]"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-[#E8E3F3] bg-[#FAF8F5] px-5 py-4 space-y-2">
            <div className="grid grid-cols-2 gap-2">
              {[
                { id: 'ganga' as PageId, label: t.navGanga },
                { id: 'nature' as PageId, label: t.navNature },
                { id: 'music' as PageId, label: t.navMusic },
                { id: 'ai' as PageId, label: t.navAI },
                ...sanctuaryLinks,
              ].map((item) => (
                <button
                  key={item.id}
                  onClick={() => navigate(item.id)}
                  className={`px-3 py-2.5 rounded-xl text-left text-xs font-medium ${
                    activePage === item.id ? 'bg-[#EFEAF8] text-[#4A3B7A]' : 'bg-white text-[#242230]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <div className="pt-2 flex items-center justify-between gap-3">
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  setPeacefulOpen(true);
                }}
                className="flex-1 py-2.5 rounded-xl bg-[#EAF4F1] text-[#235F50] text-xs font-medium inline-flex items-center justify-center gap-1.5"
              >
                <Sun className="w-3.5 h-3.5" /> Peaceful Moment
              </button>
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  user ? navigate('dashboard') : setAuthOpen(true);
                }}
                className="flex-1 py-2.5 rounded-xl bg-[#6D5BA3] text-white text-xs font-medium"
              >
                {user ? t.ctaDashboard : t.ctaJourney}
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Main Active Viewport */}
      <main className="flex-1 relative z-10 pb-20">
        <AnimatePresence mode="wait">
          <motion.div
            key={activePage}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
          >
            {activePage === 'home' && (
              <HomePage
                language={language}
                user={user}
                onNavigate={navigate}
                onOpenPeacefulMoment={() => setPeacefulOpen(true)}
                onOpenAuth={() => setAuthOpen(true)}
              />
            )}
            {activePage === 'dashboard' && user && (
              <DashboardPage
                user={user}
                language={language}
                onNavigate={navigate}
                onPlayTrack={handleSelectAndPlay}
                onOpenPeacefulMoment={() => setPeacefulOpen(true)}
              />
            )}
            {activePage === 'dashboard' && !user && (
              <HomePage
                language={language}
                user={null}
                onNavigate={navigate}
                onOpenPeacefulMoment={() => setPeacefulOpen(true)}
                onOpenAuth={() => setAuthOpen(true)}
              />
            )}
            {activePage === 'ai' && (
              <AiCompanionPage user={user} language={language} onNavigate={navigate} />
            )}
            {activePage === 'ganga' && <GangaKeKinarePage language={language} />}
            {activePage === 'nature' && <ExploreNaturePage />}
            {activePage === 'music' && (
              <HealingMusicPage
                user={user}
                currentTrack={currentTrack}
                isPlaying={isPlaying}
                onSelectAndPlay={handleSelectAndPlay}
                onTogglePlay={handleTogglePlay}
                onStopAll={handleStopAudio}
                onOpenAuth={() => setAuthOpen(true)}
              />
            )}
            {activePage === 'feelings' && (
              <ShareFeelingsPage user={user} onOpenAuth={() => setAuthOpen(true)} />
            )}
            {activePage === 'community' && (
              <CommunityPage user={user} language={language} onOpenAuth={() => setAuthOpen(true)} />
            )}
            {activePage === 'daily-peace' && (
              <DailyPeacePage user={user} language={language} onOpenAuth={() => setAuthOpen(true)} />
            )}
            {activePage === 'yoga' && <YogaBreathingPage language={language} />}
            {activePage === 'journal' && (
              <JournalPage user={user} onOpenAuth={() => setAuthOpen(true)} />
            )}
            {activePage === 'mood' && (
              <MoodTrackerPage user={user} onOpenAuth={() => setAuthOpen(true)} onNavigate={navigate} />
            )}
            {activePage === 'inspiration' && <InspirationPage onNavigate={navigate} />}
            {activePage === 'profile' && user && (
              <ProfileSettingsPage
                user={user}
                onUserUpdated={setUser}
                onLoggedOut={() => {
                  setUser(null);
                  navigate('home');
                }}
                onLanguageChange={setLanguage}
                onNavigate={navigate}
              />
            )}
            {activePage === 'admin' && (
              <AdminDashboardPage
                user={user}
                onUserUpdated={setUser}
                onOpenAuth={() => setAuthOpen(true)}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Persistent Compact Background Audio Pill (only visible when a track is loaded) */}
      {currentTrack && activePage !== 'music' && (
        <div className="fixed bottom-4 right-4 z-40 rounded-2xl bg-[#1E2B33]/92 text-white px-4 py-2.5 shadow-lg border border-white/15 flex items-center gap-3">
          <div className="min-w-0 max-w-[170px]">
            <p className="text-[11px] text-[#9CCFC0] truncate">Healing Audio</p>
            <p className="text-xs font-medium truncate">{currentTrack.title}</p>
          </div>
          <button
            onClick={handleTogglePlay}
            aria-label={isPlaying ? 'Pause audio' : 'Play audio'}
            className="p-2 rounded-xl bg-white/15 hover:bg-white/25"
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          </button>
          <button
            onClick={handleStopAudio}
            aria-label="Stop audio"
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20"
          >
            <Square className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Quiet Footer with Language Switcher & Quick Sanctuary Access */}
      <footer className="relative z-10 border-t border-[#E8E3F3] bg-white/70">
        <div className="max-w-7xl mx-auto px-6 py-8 flex flex-col md:flex-row md:items-center justify-between gap-6 text-xs text-[#5C586E]">
          <div>
            <p className="font-display text-base font-medium text-[#242230]">HealSpace</p>
            <p className="mt-1">{t.tagline} · Pause. Breathe. Listen. Heal.</p>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <button onClick={() => setPeacefulOpen(true)} className="text-[#2D7A67] font-medium hover:underline">
              {t.btnPeacefulMoment}
            </button>
            <button onClick={() => navigate('feelings')} className="hover:text-[#242230]">
              Share Feelings
            </button>
            <button onClick={() => navigate('community')} className="hover:text-[#242230]">
              Community
            </button>
            <button onClick={() => navigate('journal')} className="hover:text-[#242230]">
              Journal
            </button>
            <button onClick={() => navigate('mood')} className="hover:text-[#242230]">
              Mood Tracker
            </button>
            <button onClick={() => navigate('yoga')} className="hover:text-[#242230]">
              Yoga & Breathing
            </button>
            <button onClick={() => navigate('admin')} className="hover:text-[#242230]">
              Admin
            </button>

            <select
              aria-label="Select language"
              value={language}
              onChange={(e) => setLanguage(e.target.value as Language)}
              className="px-2.5 py-1.5 rounded-lg bg-white border border-[#DCD6EC] text-xs text-[#242230]"
            >
              <option value="en">English</option>
              <option value="hi">हिन्दी</option>
              <option value="mr">मराठी</option>
            </select>
          </div>
        </div>
      </footer>

      <AuthModal
        isOpen={authOpen}
        onClose={() => setAuthOpen(false)}
        onSuccess={handleUserAuth}
        language={language}
      />

      <PeacefulMomentOverlay
        isOpen={peacefulOpen}
        onClose={() => setPeacefulOpen(false)}
        language={language}
      />
    </div>
  );
}
