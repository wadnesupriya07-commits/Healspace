export type Language = 'en' | 'hi' | 'mr';

export type PageId =
  | 'home'
  | 'dashboard'
  | 'ai'
  | 'ganga'
  | 'nature'
  | 'music'
  | 'feelings'
  | 'community'
  | 'daily-peace'
  | 'yoga'
  | 'journal'
  | 'mood'
  | 'inspiration'
  | 'profile'
  | 'admin';

export interface User {
  id: number;
  username: string;
  email: string | null;
  nickname: string;
  avatar_id: 'lotus' | 'fern' | 'river' | 'mountain' | 'sun' | 'moon';
  role: 'member' | 'admin';
  age_group: 'teen' | 'young_adult' | 'adult';
  language: Language;
  privacy_anonymous_default: number;
  notifications_enabled: number;
  preferred_music_category: string;
  is_suspended: number;
  created_at: string;
}

export interface MoodLog {
  id: number;
  user_id: number;
  mood: string;
  intensity: number;
  note: string;
  logged_date: string;
  created_at: string;
}

export interface JournalEntry {
  id: number;
  user_id: number;
  title: string;
  content: string;
  mood_tag: string;
  gratitude_note: string;
  entry_date: string;
  created_at: string;
  updated_at: string;
}

export interface DailyActivityLog {
  id: number;
  user_id: number;
  activity_key: string;
  completed_date: string;
}

export interface WellnessGoal {
  id: number;
  user_id: number;
  title: string;
  target_per_week: number;
}

export interface FeelingReply {
  id: number;
  post_id: number;
  anon_alias: string;
  content: string;
  created_at: string;
}

export interface FeelingPost {
  id: number;
  anon_alias: string;
  emotion: string;
  content: string;
  encouragements_count: number;
  created_at: string;
  replies: FeelingReply[];
}

export interface CommunityMessage {
  id: number;
  room_id: string;
  anon_alias: string;
  content: string;
  moderation_flag: string;
  created_at: string;
}

export interface HealingTrack {
  id: string;
  title: string;
  subtitle: string;
  category: string;
  specialExperience?: string;
  durationSec: number;
  preset:
    | 'ganga'
    | 'forest'
    | 'rain'
    | 'morning'
    | 'sleep'
    | 'piano'
    | 'flute'
    | 'meditation'
    | 'waterfall'
    | 'focus'
    | 'breathing'
    | 'instrumental'
    | 'melody';
  image: string;
  accentColor: string;
}

export interface NatureEnvironment {
  id: string;
  title: string;
  subtitle: string;
  category: string;
  image: string;
  soundPreset: 'ganga' | 'forest' | 'rain' | 'morning' | 'sleep' | 'waterfall';
  skyTint: string;
  fogColor: string;
  particleType: 'fireflies' | 'leaves' | 'mist' | 'rain';
}

export interface WellnessContentItem {
  id: number;
  section: string;
  category: string;
  title: string;
  description: string;
  duration_min: number;
  level: string;
}

export interface Playlist {
  id: number;
  name: string;
  trackIds: string[];
}
