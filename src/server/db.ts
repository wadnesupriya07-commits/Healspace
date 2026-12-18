import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const DATA_DIR = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DB_PATH = path.join(DATA_DIR, 'healspace.sqlite');
export const db = new DatabaseSync(DB_PATH);

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE,
    email TEXT,
    password_hash TEXT NOT NULL,
    nickname TEXT NOT NULL,
    avatar_id TEXT NOT NULL DEFAULT 'lotus',
    role TEXT NOT NULL DEFAULT 'member',
    age_group TEXT NOT NULL DEFAULT 'young_adult',
    language TEXT NOT NULL DEFAULT 'en',
    privacy_anonymous_default INTEGER NOT NULL DEFAULT 1,
    notifications_enabled INTEGER NOT NULL DEFAULT 1,
    preferred_music_category TEXT NOT NULL DEFAULT 'Ganga Meditation',
    is_suspended INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL,
    expires_at TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS admin_config (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS mood_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    mood TEXT NOT NULL,
    intensity INTEGER NOT NULL DEFAULT 3,
    note TEXT NOT NULL DEFAULT '',
    logged_date TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS journal_entries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    mood_tag TEXT NOT NULL DEFAULT 'Calm',
    gratitude_note TEXT NOT NULL DEFAULT '',
    entry_date TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS daily_activities (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    activity_key TEXT NOT NULL,
    completed_date TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE(user_id, activity_key, completed_date),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS wellness_goals (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    target_per_week INTEGER NOT NULL DEFAULT 3,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS feelings_posts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    anon_alias TEXT NOT NULL,
    emotion TEXT NOT NULL,
    content TEXT NOT NULL,
    encouragements_count INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'approved',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
  );

  CREATE TABLE IF NOT EXISTS feelings_replies (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    post_id INTEGER NOT NULL,
    user_id INTEGER,
    anon_alias TEXT NOT NULL,
    content TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'approved',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (post_id) REFERENCES feelings_posts(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
  );

  CREATE TABLE IF NOT EXISTS community_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    room_id TEXT NOT NULL,
    user_id INTEGER,
    anon_alias TEXT NOT NULL,
    content TEXT NOT NULL,
    moderation_flag TEXT NOT NULL DEFAULT 'clean',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
  );

  CREATE TABLE IF NOT EXISTS reports (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    reporter_user_id INTEGER NOT NULL,
    target_type TEXT NOT NULL,
    target_id INTEGER NOT NULL,
    reason TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'open',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (reporter_user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS blocked_aliases (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    blocker_user_id INTEGER NOT NULL,
    blocked_alias TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE(blocker_user_id, blocked_alias),
    FOREIGN KEY (blocker_user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS playlists (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    name TEXT NOT NULL,
    track_ids_json TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS ai_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    role TEXT NOT NULL,
    content TEXT NOT NULL,
    language TEXT NOT NULL DEFAULT 'en',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS wellness_content (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    section TEXT NOT NULL,
    category TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    duration_min INTEGER NOT NULL DEFAULT 5,
    level TEXT NOT NULL DEFAULT 'Beginner',
    is_active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
`);

function seedInitialSanctuaryData() {
  const feelingsCount = (db.prepare('SELECT COUNT(*) as c FROM feelings_posts').get() as { c: number }).c;
  if (feelingsCount === 0) {
    const insertPost = db.prepare(
      'INSERT INTO feelings_posts (user_id, anon_alias, emotion, content, encouragements_count, status) VALUES (NULL, ?, ?, ?, ?, ?)'
    );
    insertPost.run(
      'Quiet Willow',
      'Calm',
      'Sat by my window during sunset with a warm cup of herbal tea and put my phone on silent for 30 minutes. It felt like my shoulders finally dropped an inch.',
      14,
      'approved'
    );
    insertPost.run(
      'River Pebble',
      'Stressed',
      'Exams are piling up and everyone around me seems so ahead. Reminding myself tonight that going at my own steady pace is still moving forward.',
      21,
      'approved'
    );
    insertPost.run(
      'Morning Mist',
      'Happy',
      'Went for an early walk before the streets got noisy. Heard birds singing above the neem trees and felt genuinely thankful for small quiet mornings.',
      18,
      'approved'
    );

    const insertReply = db.prepare(
      'INSERT INTO feelings_replies (post_id, user_id, anon_alias, content, status) VALUES (?, NULL, ?, ?, ?)'
    );
    insertReply.run(2, 'Cedar Breeze', 'You do not have to match anyone else’s timeline. Take one gentle chapter at a time and pause to breathe.', 'approved');
    insertReply.run(1, 'Lotus Rain', 'That sounds deeply restorative. Protecting quiet evenings makes such a difference.', 'approved');
  }

  const msgCount = (db.prepare('SELECT COUNT(*) as c FROM community_messages').get() as { c: number }).c;
  if (msgCount === 0) {
    const insertMsg = db.prepare(
      'INSERT INTO community_messages (room_id, user_id, anon_alias, content, moderation_flag) VALUES (?, NULL, ?, ?, ?)'
    );
    insertMsg.run('talk-without-judgment', 'Gentle Lotus', 'Welcome to Talk Without Judgment. Share what is on your heart kindly—no real names or personal contacts needed.', 'clean');
    insertMsg.run('study-stress', 'Silver Fern', 'Using 25-minute gentle focus intervals with 5 minutes of breathing between rounds helped me stay calmer before finals.', 'clean');
    insertMsg.run('nature-lovers', 'Ganga Breeze', 'Listening to flowing river water while watching the sunrise sky always resets my mind.', 'clean');
    insertMsg.run('gratitude-circle', 'Soft Cloud', 'Today I am grateful for a friend who listened without trying to fix everything right away.', 'clean');
    insertMsg.run('motivation-corner', 'Sky Sparrow', 'Even a five-minute walk outdoors counts as taking care of yourself today.', 'clean');
    insertMsg.run('positive-thoughts', 'Mint Leaf', 'You are allowed to rest before you feel completely exhausted.', 'clean');
    insertMsg.run('emotional-wellness', 'Quiet River', 'Naming how you feel without judging it is already a meaningful step.', 'clean');
  }

  const contentCount = (db.prepare('SELECT COUNT(*) as c FROM wellness_content').get() as { c: number }).c;
  if (contentCount === 0) {
    const insertContent = db.prepare(
      'INSERT INTO wellness_content (section, category, title, description, duration_min, level, is_active) VALUES (?, ?, ?, ?, ?, ?, 1)'
    );
    insertContent.run('yoga', 'Beginner Yoga', 'Morning Sun Stretch', 'Slow shoulder rolls, gentle cat-cow spine waves, and seated side bends to release overnight stiffness.', 8, 'Beginner');
    insertContent.run('yoga', 'Gentle Stretching', 'Desk & Study Unwind', 'Seated neck ease, wrist circles, and chest-opening stretches designed for study breaks.', 6, 'Beginner');
    insertContent.run('yoga', 'Body Relaxation', 'Evening Grounding Flow', 'Soft floor-seated forward folds and legs-up-the-wall rest to quiet a busy mind.', 10, 'Gentle');
    insertContent.run('breathing', 'Guided Breathing', '4-4-6-2 River Breath', 'Inhale softly for 4 counts, rest for 4, exhale slowly like flowing water for 6, pause for 2.', 4, 'All Levels');
    insertContent.run('breathing', 'Guided Breathing', 'Calm Box Breathing', 'Equal 4-second inhale, hold, exhale, and rest rhythm to steady racing thoughts.', 5, 'All Levels');
    insertContent.run('meditation', 'Mindfulness', 'Leaves on the Ganga', 'Notice passing thoughts as floating leaves drifting calmly downstream without holding onto them.', 7, 'Beginner');
    insertContent.run('meditation', 'Short Meditation', 'Five-Sense Forest Anchor', 'Reconnect to the present room by gently noticing sound, breath, light, warmth, and stillness.', 5, 'Beginner');
  }
}

seedInitialSanctuaryData();
