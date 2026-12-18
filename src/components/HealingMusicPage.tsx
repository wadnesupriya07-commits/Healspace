import React, { useEffect, useRef, useState } from 'react';
import {
  Clock,
  ListMusic,
  Pause,
  Play,
  Plus,
  Repeat,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { HEALING_TRACKS, MUSIC_CATEGORIES } from '../i18n';
import type { HealingTrack, Playlist, User } from '../types';
import { apiFetch } from '../utils/api';
import { soundEngine } from '../utils/soundEngine';

interface HealingMusicPageProps {
  user: User | null;
  currentTrack: HealingTrack | null;
  isPlaying: boolean;
  onSelectAndPlay: (track: HealingTrack) => void;
  onTogglePlay: () => void;
  onStopAll: () => void;
  onOpenAuth: () => void;
}

function formatSec(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const HealingMusicPage: React.FC<HealingMusicPageProps> = ({
  user,
  currentTrack,
  isPlaying,
  onSelectAndPlay,
  onTogglePlay,
  onStopAll,
  onOpenAuth,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [volume, setVolume] = useState<number>(soundEngine.getVolume());
  const [muted, setMuted] = useState(false);
  const [repeat, setRepeat] = useState(true);
  const [elapsed, setElapsed] = useState(0);
  const [sleepTimerMin, setSleepTimerMin] = useState<number>(0);
  const [sleepRemainingSec, setSleepRemainingSec] = useState<number>(0);
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [newPlaylistName, setNewPlaylistName] = useState('');
  const [selectedForPlaylist, setSelectedForPlaylist] = useState<string[]>([]);
  const [bars, setBars] = useState<number[]>(Array(18).fill(14));
  const binsRef = useRef<Uint8Array>(new Uint8Array(32));

  const activeTrack = currentTrack || HEALING_TRACKS[0];

  useEffect(() => {
    if (!user) return;
    void (async () => {
      try {
        const res = await apiFetch<{ playlists: Playlist[] }>('/api/playlists');
        setPlaylists(res.playlists);
      } catch {
        // Ignore
      }
    })();
  }, [user?.id]);

  // Elapsed timer + soundwave animation
  useEffect(() => {
    setElapsed(0);
  }, [activeTrack.id]);

  useEffect(() => {
    if (!isPlaying) {
      setBars(Array(18).fill(12));
      return;
    }
    const id = window.setInterval(() => {
      setElapsed((prev) => {
        if (prev + 1 >= activeTrack.durationSec) {
          if (repeat) return 0;
          onStopAll();
          return 0;
        }
        return prev + 1;
      });
    }, 1000);

    let rafId = 0;
    const updateWave = () => {
      const ok = soundEngine.getFrequencyBins(binsRef.current);
      if (ok) {
        const next: number[] = [];
        for (let i = 0; i < 18; i++) {
          const val = binsRef.current[i] || 0;
          next.push(Math.max(10, Math.min(100, Math.round((val / 255) * 92 + 12))));
        }
        setBars(next);
      }
      rafId = requestAnimationFrame(updateWave);
    };
    rafId = requestAnimationFrame(updateWave);

    return () => {
      window.clearInterval(id);
      cancelAnimationFrame(rafId);
    };
  }, [isPlaying, activeTrack.id, repeat]);

  // Sleep timer countdown
  useEffect(() => {
    if (sleepRemainingSec <= 0) return;
    const id = window.setInterval(() => {
      setSleepRemainingSec((prev) => {
        if (prev <= 1) {
          onStopAll();
          setSleepTimerMin(0);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [sleepRemainingSec > 0]);

  const handleVolumeChange = (val: number) => {
    setVolume(val);
    setMuted(val === 0);
    soundEngine.setVolume(val);
  };

  const toggleMute = () => {
    if (muted) {
      const restored = volume > 0 ? volume : 0.55;
      setVolume(restored);
      setMuted(false);
      soundEngine.setVolume(restored);
    } else {
      setMuted(true);
      soundEngine.setVolume(0);
    }
  };

  const handleSleepTimer = (minutes: number) => {
    setSleepTimerMin(minutes);
    setSleepRemainingSec(minutes * 60);
  };

  const handleCreatePlaylist = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onOpenAuth();
      return;
    }
    if (!newPlaylistName.trim() || selectedForPlaylist.length === 0) return;
    const res = await apiFetch<{ playlist: Playlist }>('/api/playlists', {
      method: 'POST',
      body: JSON.stringify({ name: newPlaylistName.trim(), trackIds: selectedForPlaylist }),
    });
    setPlaylists((prev) => [res.playlist, ...prev]);
    setNewPlaylistName('');
    setSelectedForPlaylist([]);
  };

  const deletePlaylist = async (id: number) => {
    await apiFetch(`/api/playlists/${id}`, { method: 'DELETE' });
    setPlaylists((prev) => prev.filter((p) => p.id !== id));
  };

  const specialExperiences = HEALING_TRACKS.filter((t) => Boolean(t.specialExperience));
  const filteredTracks =
    selectedCategory === 'All'
      ? HEALING_TRACKS
      : HEALING_TRACKS.filter((t) => t.category === selectedCategory);

  return (
    <div className="max-w-6xl mx-auto px-6 py-8 space-y-10">
      <div>
        <h1 className="font-display text-3xl font-medium text-[#242230]">HealSpace Melodies</h1>
        <p className="text-sm text-[#5C586E] mt-1">
          Original ambient soundscapes, river & forest atmospheres, and slow instrumentals designed for gentle rest and focus.
        </p>
      </div>

      {/* Main Immersive Visualizer Player */}
      <div className="relative rounded-3xl overflow-hidden text-white shadow-md min-h-[340px]">
        <img
          src={activeTrack.image}
          alt={activeTrack.title}
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(125deg, rgba(22,28,38,0.86) 0%, rgba(34,42,56,0.72) 55%, rgba(28,50,48,0.84) 100%)',
          }}
        />

        <div className="relative z-10 p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Rotating Visualizer Disc */}
          <div className="lg:col-span-4 flex justify-center">
            <div className="relative w-48 h-48 flex items-center justify-center">
              <div
                className={`w-44 h-44 rounded-full border-2 border-white/25 p-2 ${
                  isPlaying ? 'animate-spin-slow' : ''
                }`}
                style={{
                  background:
                    'conic-gradient(from 0deg, rgba(184,169,227,0.45), rgba(156,207,192,0.4), rgba(165,203,228,0.45), rgba(184,169,227,0.45))',
                }}
              >
                <img
                  src={activeTrack.image}
                  alt={activeTrack.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full rounded-full object-cover opacity-90"
                />
              </div>
              <button
                onClick={currentTrack?.id === activeTrack.id ? onTogglePlay : () => onSelectAndPlay(activeTrack)}
                aria-label={isPlaying && currentTrack?.id === activeTrack.id ? 'Pause melody' : 'Play melody'}
                className="absolute w-14 h-14 rounded-full bg-white text-[#242230] hover:scale-105 transition-transform flex items-center justify-center shadow-lg"
              >
                {isPlaying && currentTrack?.id === activeTrack.id ? (
                  <Pause className="w-6 h-6" />
                ) : (
                  <Play className="w-6 h-6 ml-0.5" />
                )}
              </button>
            </div>
          </div>

          {/* Track details + Animated Soundwaves + Controls */}
          <div className="lg:col-span-8 space-y-5">
            <div>
              <p className="text-xs text-[#A8D5C7]">{activeTrack.category}</p>
              <h2 className="font-display text-3xl font-medium mt-1">{activeTrack.title}</h2>
              <p className="text-sm text-white/80 mt-1">{activeTrack.subtitle}</p>
            </div>

            {/* Animated Sound Waves */}
            <div className="flex items-end gap-1.5 h-12" aria-hidden="true">
              {bars.map((h, i) => (
                <div
                  key={i}
                  className="flex-1 rounded-full bg-gradient-to-t from-[#9CCFC0] via-[#B8A9E3] to-white/90 transition-all duration-150"
                  style={{ height: `${h}%` }}
                />
              ))}
            </div>

            {/* Progress & Duration */}
            <div className="flex items-center gap-3 text-xs font-mono tabular-nums text-white/80">
              <span>{formatSec(elapsed)}</span>
              <div className="flex-1 h-1.5 rounded-full bg-white/20 overflow-hidden">
                <div
                  className="h-full bg-[#9CCFC0] rounded-full transition-all"
                  style={{ width: `${Math.min(100, (elapsed / activeTrack.durationSec) * 100)}%` }}
                />
              </div>
              <span>{formatSec(activeTrack.durationSec)}</span>
            </div>

            {/* Player Controls */}
            <div className="flex flex-wrap items-center gap-4 pt-1">
              <button
                onClick={toggleMute}
                aria-label={muted ? 'Unmute audio' : 'Mute audio'}
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 transition-colors"
              >
                {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>

              <input
                type="range"
                aria-label="Volume"
                min={0}
                max={1}
                step={0.02}
                value={muted ? 0 : volume}
                onChange={(e) => handleVolumeChange(Number(e.target.value))}
                className="w-28 accent-[#9CCFC0]"
              />

              <button
                onClick={() => setRepeat((r) => !r)}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 border ${
                  repeat ? 'bg-[#6D5BA3] border-[#8B7BC7] text-white' : 'bg-white/10 border-white/15 text-white/80'
                }`}
              >
                <Repeat className="w-3.5 h-3.5" />
                <span>Repeat</span>
              </button>

              <div className="inline-flex items-center gap-1.5 text-xs">
                <Clock className="w-3.5 h-3.5 text-[#A8D5C7]" />
                <select
                  aria-label="Sleep timer"
                  value={sleepTimerMin}
                  onChange={(e) => handleSleepTimer(Number(e.target.value))}
                  className="px-2.5 py-1.5 rounded-xl bg-white/15 border border-white/20 text-xs text-white focus:outline-none"
                >
                  <option value={0} className="text-[#242230]">Sleep Timer: Off</option>
                  <option value={5} className="text-[#242230]">5 minutes</option>
                  <option value={15} className="text-[#242230]">15 minutes</option>
                  <option value={30} className="text-[#242230]">30 minutes</option>
                  <option value={60} className="text-[#242230]">60 minutes</option>
                </select>
                {sleepRemainingSec > 0 && (
                  <span className="font-mono tabular-nums text-[#A8D5C7]">
                    {formatSec(sleepRemainingSec)}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 5 Special Music Experiences */}
      <section>
        <h2 className="font-display text-2xl font-medium text-[#242230] mb-4">Special Music Experiences</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {specialExperiences.map((track) => {
            const active = currentTrack?.id === track.id && isPlaying;
            return (
              <button
                key={track.id}
                onClick={() => onSelectAndPlay(track)}
                className={`text-left rounded-2xl overflow-hidden border transition-all ${
                  active ? 'border-[#6D5BA3] ring-2 ring-[#8B7BC7]/40 bg-white shadow-sm' : 'border-[#E5E0F3] bg-white/85 hover:bg-white'
                }`}
              >
                <img src={track.image} alt={track.title} referrerPolicy="no-referrer" className="w-full h-28 object-cover" />
                <div className="p-3.5">
                  <p className="text-[11px] font-medium text-[#2D7A67]">{active ? 'Playing Now' : formatSec(track.durationSec)}</p>
                  <h3 className="font-medium text-sm text-[#242230] mt-0.5">{track.title}</h3>
                  <p className="text-xs text-[#5C586E] mt-1 line-clamp-2">{track.subtitle}</p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 13 Categories Filter + Full Library */}
      <section className="space-y-4">
        <h2 className="font-display text-2xl font-medium text-[#242230]">Explore All 13 Categories</h2>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setSelectedCategory('All')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap ${
              selectedCategory === 'All' ? 'bg-[#6D5BA3] text-white' : 'bg-[#EFEAF8] text-[#4A465C] hover:bg-[#E5DFF3]'
            }`}
          >
            All Categories
          </button>
          {MUSIC_CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap ${
                selectedCategory === cat ? 'bg-[#6D5BA3] text-white' : 'bg-[#EFEAF8] text-[#4A465C] hover:bg-[#E5DFF3]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredTracks.map((track) => {
            const active = currentTrack?.id === track.id && isPlaying;
            return (
              <div
                key={track.id}
                className="p-4 rounded-2xl glass-surface flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <img
                    src={track.image}
                    alt={track.title}
                    referrerPolicy="no-referrer"
                    className="w-14 h-14 rounded-xl object-cover shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-[11px] text-[#6D5BA3] truncate">{track.category} · {formatSec(track.durationSec)}</p>
                    <h3 className="font-medium text-sm text-[#242230] truncate">{track.title}</h3>
                    <p className="text-xs text-[#5C586E] truncate">{track.subtitle}</p>
                  </div>
                </div>
                <button
                  onClick={() => (active ? onTogglePlay() : onSelectAndPlay(track))}
                  className="px-4 py-2 rounded-xl bg-[#6D5BA3] hover:bg-[#5D4C92] text-white text-xs font-medium inline-flex items-center gap-1.5 shrink-0"
                >
                  {active ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>{active ? 'Pause' : 'Play'}</span>
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Custom Playlists */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form onSubmit={handleCreatePlaylist} className="lg:col-span-6 rounded-2xl p-6 glass-surface space-y-4">
          <div className="flex items-center gap-2">
            <ListMusic className="w-5 h-5 text-[#6D5BA3]" />
            <h2 className="font-display text-xl font-medium text-[#242230]">Create a Calm Playlist</h2>
          </div>

          <input
            type="text"
            value={newPlaylistName}
            onChange={(e) => setNewPlaylistName(e.target.value)}
            placeholder="Playlist name (e.g. Late Night Study Peace)"
            className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#DCD6EC] text-sm"
          />

          <div className="max-h-44 overflow-y-auto space-y-1.5 pr-1">
            {HEALING_TRACKS.map((t) => {
              const checked = selectedForPlaylist.includes(t.id);
              return (
                <label key={t.id} className="flex items-center gap-2.5 text-xs text-[#3F3B50] py-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() =>
                      setSelectedForPlaylist((prev) =>
                        checked ? prev.filter((id) => id !== t.id) : [...prev, t.id]
                      )
                    }
                    className="accent-[#6D5BA3]"
                  />
                  <span>{t.title}</span>
                  <span className="text-[#78738C]">· {t.category}</span>
                </label>
              );
            })}
          </div>

          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-[#2D7A67] hover:bg-[#236252] text-white text-sm font-medium inline-flex items-center justify-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>{user ? 'Save Playlist' : 'Sign In to Save Playlists'}</span>
          </button>
        </form>

        <div className="lg:col-span-6 rounded-2xl p-6 glass-surface space-y-3">
          <h2 className="font-display text-xl font-medium text-[#242230]">Your Saved Playlists</h2>
          {playlists.length === 0 ? (
            <p className="text-sm text-[#5C586E] py-6">
              {user
                ? 'Select tracks on the left to build your own calming mix.'
                : 'Sign in to save personal healing playlists.'}
            </p>
          ) : (
            playlists.map((pl) => (
              <div key={pl.id} className="p-4 rounded-xl bg-white border border-[#EAE5F5] flex items-center justify-between gap-3">
                <div>
                  <h3 className="font-medium text-sm text-[#242230]">{pl.name}</h3>
                  <p className="text-xs text-[#5C586E]">{pl.trackIds.length} tracks</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      const first = HEALING_TRACKS.find((t) => t.id === pl.trackIds[0]);
                      if (first) onSelectAndPlay(first);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-[#EFEAF8] text-xs font-medium text-[#4A3B7A]"
                  >
                    Play
                  </button>
                  <button
                    onClick={() => deletePlaylist(pl.id)}
                    aria-label="Delete playlist"
                    className="p-1.5 rounded-lg text-[#8C4A5E] hover:bg-[#FAEEF2]"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      <p className="text-xs text-[#6B6680]">
        Healing melodies and nature sounds are offered for relaxation, focus, and sleep comfort. They do not treat or cure health conditions.
      </p>
    </div>
  );
};
