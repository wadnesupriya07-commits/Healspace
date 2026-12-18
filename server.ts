import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import { WebSocket, WebSocketServer } from 'ws';
import {
  generateCompanionReply,
  generateSpeechWav,
  moderateCommunityText,
  transcribeAudioBase64,
} from './src/server/ai.ts';
import {
  type AuthedRequest,
  createSession,
  hashPassword,
  isAdminConfigured,
  optionalAuth,
  requireAdmin,
  requireAuth,
  verifyAdminPasscode,
  verifyPassword,
} from './src/server/auth.ts';
import { db } from './src/server/db.ts';

const PORT = 3000;
const VALID_ROOMS = new Set([
  'talk-without-judgment',
  'motivation-corner',
  'study-stress',
  'nature-lovers',
  'positive-thoughts',
  'gratitude-circle',
  'emotional-wellness',
]);

const VALID_MOODS = new Set([
  'Happy',
  'Calm',
  'Excited',
  'Tired',
  'Stressed',
  'Sad',
  'Confused',
  'Overwhelmed',
]);

function makeAnonAlias(seed?: string): string {
  const adjectives = [
    'Quiet',
    'Gentle',
    'Soft',
    'River',
    'Lotus',
    'Morning',
    'Willow',
    'Cedar',
    'Meadow',
    'Lavender',
    'Sky',
    'Silver',
  ];
  const nouns = [
    'Breeze',
    'Pebble',
    'Mist',
    'Fern',
    'Cloud',
    'Stream',
    'Sparrow',
    'Petal',
    'Dew',
    'Leaf',
    'Moon',
    'Horizon',
  ];
  if (seed) {
    const hash = crypto.createHash('sha256').update(seed).digest();
    return `${adjectives[hash[0] % adjectives.length]} ${nouns[hash[1] % nouns.length]}`;
  }
  return `${adjectives[Math.floor(Math.random() * adjectives.length)]} ${nouns[Math.floor(Math.random() * nouns.length)]}`;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '6mb' }));

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws/community' });
  const roomSockets = new Map<string, Set<WebSocket>>();

  wss.on('connection', (ws) => {
    let currentRoom = 'talk-without-judgment';
    if (!roomSockets.has(currentRoom)) roomSockets.set(currentRoom, new Set());
    roomSockets.get(currentRoom)!.add(ws);

    ws.on('message', (raw) => {
      try {
        const msg = JSON.parse(String(raw)) as { type?: string; roomId?: string };
        if (msg.type === 'join' && msg.roomId && VALID_ROOMS.has(msg.roomId)) {
          roomSockets.get(currentRoom)?.delete(ws);
          currentRoom = msg.roomId;
          if (!roomSockets.has(currentRoom)) roomSockets.set(currentRoom, new Set());
          roomSockets.get(currentRoom)!.add(ws);
        }
      } catch {
        // Ignore malformed websocket frames
      }
    });

    ws.on('close', () => {
      roomSockets.get(currentRoom)?.delete(ws);
    });
  });

  function broadcastToRoom(roomId: string, payload: unknown) {
    const clients = roomSockets.get(roomId);
    if (!clients) return;
    const serialized = JSON.stringify(payload);
    for (const client of clients) {
      if (client.readyState === WebSocket.OPEN) {
        client.send(serialized);
      }
    }
  }

  // --- AUTH ROUTES ---
  app.post('/api/auth/register', (req, res) => {
    try {
      const { username, email, password, nickname, ageGroup, language } = req.body as Record<
        string,
        string | undefined
      >;
      const cleanUser = (username || '').trim().toLowerCase().replace(/[^a-z0-9_.-]/g, '');
      const cleanPass = password || '';
      const cleanNick = (nickname || cleanUser).trim().slice(0, 32);

      if (cleanUser.length < 3 || cleanUser.length > 28) {
        res.status(400).json({ error: 'Username must be between 3 and 28 characters (letters, numbers, _, ., -).' });
        return;
      }
      if (cleanPass.length < 6) {
        res.status(400).json({ error: 'Password must be at least 6 characters.' });
        return;
      }
      if (!cleanNick) {
        res.status(400).json({ error: 'Please choose a gentle nickname.' });
        return;
      }

      const existing = db.prepare('SELECT id FROM users WHERE username = ?').get(cleanUser);
      if (existing) {
        res.status(409).json({ error: 'That username is already taken. Try another.' });
        return;
      }

      const validAge = ['teen', 'young_adult', 'adult'].includes(ageGroup || '') ? ageGroup! : 'young_adult';
      const validLang = ['en', 'hi', 'mr'].includes(language || '') ? language! : 'en';
      const passwordHash = hashPassword(cleanPass);

      const info = db
        .prepare(
          `INSERT INTO users (username, email, password_hash, nickname, avatar_id, role, age_group, language)
           VALUES (?, ?, ?, ?, 'lotus', 'member', ?, ?)`
        )
        .run(cleanUser, email ? email.trim().slice(0, 120) : null, passwordHash, cleanNick, validAge, validLang);

      const userId = Number(info.lastInsertRowid);
      const token = createSession(userId);
      const user = db
        .prepare(
          `SELECT id, username, email, nickname, avatar_id, role, age_group, language,
                  privacy_anonymous_default, notifications_enabled, preferred_music_category,
                  is_suspended, created_at
           FROM users WHERE id = ?`
        )
        .get(userId);

      res.status(201).json({ token, user });
    } catch (err) {
      console.error('Register error:', err);
      res.status(500).json({ error: 'Unable to create your sanctuary account right now.' });
    }
  });

  app.post('/api/auth/login', (req, res) => {
    try {
      const { username, password } = req.body as { username?: string; password?: string };
      const clean = (username || '').trim().toLowerCase();
      if (!clean || !password) {
        res.status(400).json({ error: 'Please enter both username and password.' });
        return;
      }

      const row = db
        .prepare('SELECT * FROM users WHERE username = ? OR lower(email) = ?')
        .get(clean, clean) as (Record<string, unknown> & { id: number; password_hash: string; is_suspended: number }) | undefined;

      if (!row || !verifyPassword(password, row.password_hash)) {
        res.status(401).json({ error: 'Invalid username or password.' });
        return;
      }
      if (row.is_suspended) {
        res.status(403).json({ error: 'This account is currently paused by moderation.' });
        return;
      }

      const token = createSession(row.id);
      const { password_hash: _pw, ...safeUser } = row;
      res.json({ token, user: safeUser });
    } catch (err) {
      console.error('Login error:', err);
      res.status(500).json({ error: 'Unable to sign in right now.' });
    }
  });

  app.post('/api/auth/logout', requireAuth, (req: AuthedRequest, res) => {
    if (req.sessionToken) {
      db.prepare('DELETE FROM sessions WHERE token = ?').run(req.sessionToken);
    }
    res.json({ ok: true });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
    res.json({ user: req.user });
  });

  app.patch('/api/auth/profile', requireAuth, (req: AuthedRequest, res) => {
    try {
      const userId = req.user!.id;
      const body = req.body as Record<string, unknown>;
      const nickname =
        typeof body.nickname === 'string' && body.nickname.trim().length > 0
          ? body.nickname.trim().slice(0, 32)
          : req.user!.nickname;
      const avatarId =
        typeof body.avatar_id === 'string' && ['lotus', 'fern', 'river', 'mountain', 'sun', 'moon'].includes(body.avatar_id)
          ? body.avatar_id
          : req.user!.avatar_id;
      const language =
        typeof body.language === 'string' && ['en', 'hi', 'mr'].includes(body.language)
          ? body.language
          : req.user!.language;
      const ageGroup =
        typeof body.age_group === 'string' && ['teen', 'young_adult', 'adult'].includes(body.age_group)
          ? body.age_group
          : req.user!.age_group;
      const privacyAnon =
        typeof body.privacy_anonymous_default === 'boolean'
          ? body.privacy_anonymous_default
            ? 1
            : 0
          : req.user!.privacy_anonymous_default;
      const notificationsEnabled =
        typeof body.notifications_enabled === 'boolean'
          ? body.notifications_enabled
            ? 1
            : 0
          : req.user!.notifications_enabled;
      const preferredMusic =
        typeof body.preferred_music_category === 'string'
          ? body.preferred_music_category.slice(0, 60)
          : req.user!.preferred_music_category;

      db.prepare(
        `UPDATE users
         SET nickname = ?, avatar_id = ?, language = ?, age_group = ?,
             privacy_anonymous_default = ?, notifications_enabled = ?, preferred_music_category = ?
         WHERE id = ?`
      ).run(nickname, avatarId, language, ageGroup, privacyAnon, notificationsEnabled, preferredMusic, userId);

      const updated = db
        .prepare(
          `SELECT id, username, email, nickname, avatar_id, role, age_group, language,
                  privacy_anonymous_default, notifications_enabled, preferred_music_category,
                  is_suspended, created_at
           FROM users WHERE id = ?`
        )
        .get(userId);
      res.json({ user: updated });
    } catch (err) {
      console.error('Profile update error:', err);
      res.status(500).json({ error: 'Unable to update profile settings.' });
    }
  });

  app.delete('/api/auth/account', requireAuth, (req: AuthedRequest, res) => {
    try {
      db.prepare('DELETE FROM users WHERE id = ?').run(req.user!.id);
      res.json({ ok: true });
    } catch (err) {
      console.error('Delete account error:', err);
      res.status(500).json({ error: 'Unable to delete account.' });
    }
  });

  // --- ADMIN BOOTSTRAP & VERIFICATION ---
  app.get('/api/admin/status', optionalAuth, (req: AuthedRequest, res) => {
    res.json({
      configured: isAdminConfigured(),
      envManaged: Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0),
      isAdmin: req.user?.role === 'admin',
    });
  });

  app.post('/api/admin/claim', requireAuth, (req: AuthedRequest, res) => {
    try {
      const { passcode } = req.body as { passcode?: string };
      const cleanPasscode = (passcode || '').trim();
      if (cleanPasscode.length < 6) {
        res.status(400).json({ error: 'Admin passcode must be at least 6 characters.' });
        return;
      }

      if (!isAdminConfigured()) {
        const hash = hashPassword(cleanPasscode);
        db.prepare(
          `INSERT INTO admin_config (key, value) VALUES ('admin_passcode_hash', ?)
           ON CONFLICT(key) DO NOTHING`
        ).run(hash);
      }

      if (!verifyAdminPasscode(cleanPasscode)) {
        res.status(403).json({ error: 'Incorrect administrator passcode.' });
        return;
      }

      db.prepare("UPDATE users SET role = 'admin' WHERE id = ?").run(req.user!.id);
      const updated = db
        .prepare(
          `SELECT id, username, email, nickname, avatar_id, role, age_group, language,
                  privacy_anonymous_default, notifications_enabled, preferred_music_category,
                  is_suspended, created_at
           FROM users WHERE id = ?`
        )
        .get(req.user!.id);
      res.json({ user: updated });
    } catch (err) {
      console.error('Admin claim error:', err);
      res.status(500).json({ error: 'Failed to verify administrator access.' });
    }
  });

  // --- MOOD TRACKER ---
  app.get('/api/moods', requireAuth, (req: AuthedRequest, res) => {
    const rows = db
      .prepare('SELECT * FROM mood_logs WHERE user_id = ? ORDER BY logged_date DESC, created_at DESC LIMIT 90')
      .all(req.user!.id);
    res.json({ moods: rows });
  });

  app.post('/api/moods', requireAuth, (req: AuthedRequest, res) => {
    const { mood, intensity, note, loggedDate } = req.body as {
      mood?: string;
      intensity?: number;
      note?: string;
      loggedDate?: string;
    };
    if (!mood || !VALID_MOODS.has(mood)) {
      res.status(400).json({ error: 'Please select a valid mood.' });
      return;
    }
    const cleanIntensity = Math.min(5, Math.max(1, Number(intensity) || 3));
    const cleanDate = loggedDate && /^\d{4}-\d{2}-\d{2}$/.test(loggedDate)
      ? loggedDate
      : new Date().toISOString().slice(0, 10);
    const info = db
      .prepare('INSERT INTO mood_logs (user_id, mood, intensity, note, logged_date) VALUES (?, ?, ?, ?, ?)')
      .run(req.user!.id, mood, cleanIntensity, (note || '').trim().slice(0, 500), cleanDate);
    const created = db.prepare('SELECT * FROM mood_logs WHERE id = ?').get(Number(info.lastInsertRowid));
    res.status(201).json({ mood: created });
  });

  // --- PRIVATE JOURNAL ---
  app.get('/api/journal', requireAuth, (req: AuthedRequest, res) => {
    const entries = db
      .prepare('SELECT * FROM journal_entries WHERE user_id = ? ORDER BY entry_date DESC, updated_at DESC')
      .all(req.user!.id);
    res.json({ entries });
  });

  app.post('/api/journal', requireAuth, (req: AuthedRequest, res) => {
    const { title, content, moodTag, gratitudeNote, entryDate } = req.body as Record<string, string | undefined>;
    if (!title?.trim() || !content?.trim()) {
      res.status(400).json({ error: 'Please give your journal reflection a title and some thoughts.' });
      return;
    }
    const cleanDate = entryDate && /^\d{4}-\d{2}-\d{2}$/.test(entryDate)
      ? entryDate
      : new Date().toISOString().slice(0, 10);
    const cleanMood = moodTag && VALID_MOODS.has(moodTag) ? moodTag : 'Calm';
    const info = db
      .prepare(
        `INSERT INTO journal_entries (user_id, title, content, mood_tag, gratitude_note, entry_date)
         VALUES (?, ?, ?, ?, ?, ?)`
      )
      .run(
        req.user!.id,
        title.trim().slice(0, 120),
        content.trim().slice(0, 5000),
        cleanMood,
        (gratitudeNote || '').trim().slice(0, 500),
        cleanDate
      );
    const entry = db.prepare('SELECT * FROM journal_entries WHERE id = ?').get(Number(info.lastInsertRowid));
    res.status(201).json({ entry });
  });

  app.patch('/api/journal/:id', requireAuth, (req: AuthedRequest, res) => {
    const id = Number(req.params.id);
    const existing = db
      .prepare('SELECT * FROM journal_entries WHERE id = ? AND user_id = ?')
      .get(id, req.user!.id) as Record<string, unknown> | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Journal entry not found.' });
      return;
    }
    const { title, content, moodTag, gratitudeNote } = req.body as Record<string, string | undefined>;
    db.prepare(
      `UPDATE journal_entries
       SET title = ?, content = ?, mood_tag = ?, gratitude_note = ?, updated_at = datetime('now')
       WHERE id = ? AND user_id = ?`
    ).run(
      title?.trim().slice(0, 120) || String(existing.title),
      content?.trim().slice(0, 5000) || String(existing.content),
      moodTag && VALID_MOODS.has(moodTag) ? moodTag : String(existing.mood_tag),
      typeof gratitudeNote === 'string' ? gratitudeNote.trim().slice(0, 500) : String(existing.gratitude_note),
      id,
      req.user!.id
    );
    const updated = db.prepare('SELECT * FROM journal_entries WHERE id = ?').get(id);
    res.json({ entry: updated });
  });

  app.delete('/api/journal/:id', requireAuth, (req: AuthedRequest, res) => {
    const id = Number(req.params.id);
    const result = db.prepare('DELETE FROM journal_entries WHERE id = ? AND user_id = ?').run(id, req.user!.id);
    if (result.changes === 0) {
      res.status(404).json({ error: 'Journal entry not found.' });
      return;
    }
    res.json({ ok: true });
  });

  // --- DAILY WELLNESS ACTIVITIES & GOALS ---
  app.get('/api/activities', requireAuth, (req: AuthedRequest, res) => {
    const logs = db
      .prepare('SELECT * FROM daily_activities WHERE user_id = ? ORDER BY completed_date DESC LIMIT 120')
      .all(req.user!.id);
    const goals = db
      .prepare('SELECT * FROM wellness_goals WHERE user_id = ? ORDER BY created_at DESC')
      .all(req.user!.id);
    res.json({ logs, goals });
  });

  app.post('/api/activities/toggle', requireAuth, (req: AuthedRequest, res) => {
    const { activityKey, date } = req.body as { activityKey?: string; date?: string };
    if (!activityKey || activityKey.length > 50) {
      res.status(400).json({ error: 'Invalid activity.' });
      return;
    }
    const cleanDate = date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : new Date().toISOString().slice(0, 10);
    const existing = db
      .prepare('SELECT id FROM daily_activities WHERE user_id = ? AND activity_key = ? AND completed_date = ?')
      .get(req.user!.id, activityKey, cleanDate) as { id: number } | undefined;

    if (existing) {
      db.prepare('DELETE FROM daily_activities WHERE id = ?').run(existing.id);
      res.json({ completed: false });
    } else {
      db.prepare('INSERT INTO daily_activities (user_id, activity_key, completed_date) VALUES (?, ?, ?)').run(
        req.user!.id,
        activityKey,
        cleanDate
      );
      res.json({ completed: true });
    }
  });

  app.post('/api/goals', requireAuth, (req: AuthedRequest, res) => {
    const { title, targetPerWeek } = req.body as { title?: string; targetPerWeek?: number };
    if (!title?.trim()) {
      res.status(400).json({ error: 'Please write a gentle personal goal.' });
      return;
    }
    const target = Math.min(7, Math.max(1, Number(targetPerWeek) || 3));
    const info = db
      .prepare('INSERT INTO wellness_goals (user_id, title, target_per_week) VALUES (?, ?, ?)')
      .run(req.user!.id, title.trim().slice(0, 100), target);
    const goal = db.prepare('SELECT * FROM wellness_goals WHERE id = ?').get(Number(info.lastInsertRowid));
    res.status(201).json({ goal });
  });

  app.delete('/api/goals/:id', requireAuth, (req: AuthedRequest, res) => {
    db.prepare('DELETE FROM wellness_goals WHERE id = ? AND user_id = ?').run(Number(req.params.id), req.user!.id);
    res.json({ ok: true });
  });

  // --- ANONYMOUS FEELINGS SHARING ---
  app.get('/api/feelings', optionalAuth, (req: AuthedRequest, res) => {
    const blocked = new Set<string>();
    if (req.user) {
      const rows = db
        .prepare('SELECT blocked_alias FROM blocked_aliases WHERE blocker_user_id = ?')
        .all(req.user.id) as Array<{ blocked_alias: string }>;
      rows.forEach((r) => blocked.add(r.blocked_alias));
    }

    const posts = (
      db
        .prepare(
          `SELECT id, anon_alias, emotion, content, encouragements_count, status, created_at
           FROM feelings_posts
           WHERE status = 'approved'
           ORDER BY id DESC LIMIT 40`
        )
        .all() as Array<Record<string, unknown> & { id: number; anon_alias: string }>
    ).filter((p) => !blocked.has(p.anon_alias));

    const replies = db
      .prepare(
        `SELECT id, post_id, anon_alias, content, created_at
         FROM feelings_replies
         WHERE status = 'approved'
         ORDER BY id ASC`
      )
      .all() as Array<Record<string, unknown> & { post_id: number; anon_alias: string }>;

    const repliesByPost = new Map<number, Array<Record<string, unknown>>>();
    for (const r of replies) {
      if (blocked.has(r.anon_alias)) continue;
      if (!repliesByPost.has(r.post_id)) repliesByPost.set(r.post_id, []);
      repliesByPost.get(r.post_id)!.push(r);
    }

    res.json({
      posts: posts.map((p) => ({
        ...p,
        replies: repliesByPost.get(p.id) || [],
      })),
    });
  });

  app.post('/api/feelings', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const { emotion, content } = req.body as { emotion?: string; content?: string };
      const cleanContent = (content || '').trim();
      if (cleanContent.length < 6 || cleanContent.length > 1000) {
        res.status(400).json({ error: 'Please share between 6 and 1000 characters.' });
        return;
      }

      const mod = await moderateCommunityText(cleanContent);
      if (!mod.allowed) {
        res.status(400).json({ error: mod.reason });
        return;
      }

      const alias = makeAnonAlias(`${req.user!.id}:${new Date().toISOString().slice(0, 10)}`);
      const cleanEmotion = emotion && VALID_MOODS.has(emotion) ? emotion : 'Calm';
      const info = db
        .prepare(
          `INSERT INTO feelings_posts (user_id, anon_alias, emotion, content, status)
           VALUES (?, ?, ?, ?, 'approved')`
        )
        .run(req.user!.id, alias, cleanEmotion, cleanContent);

      const post = db
        .prepare(
          `SELECT id, anon_alias, emotion, content, encouragements_count, status, created_at
           FROM feelings_posts WHERE id = ?`
        )
        .get(Number(info.lastInsertRowid));
      res.status(201).json({ post: { ...post, replies: [] } });
    } catch (err) {
      console.error('Create feeling post error:', err);
      res.status(500).json({ error: 'Unable to share your reflection right now.' });
    }
  });

  app.post('/api/feelings/:id/encourage', requireAuth, (req: AuthedRequest, res) => {
    const id = Number(req.params.id);
    db.prepare('UPDATE feelings_posts SET encouragements_count = encouragements_count + 1 WHERE id = ?').run(id);
    const updated = db
      .prepare('SELECT id, encouragements_count FROM feelings_posts WHERE id = ?')
      .get(id);
    if (!updated) {
      res.status(404).json({ error: 'Post not found.' });
      return;
    }
    res.json(updated);
  });

  app.post('/api/feelings/:id/reply', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const postId = Number(req.params.id);
      const { content } = req.body as { content?: string };
      const cleanContent = (content || '').trim();
      if (cleanContent.length < 3 || cleanContent.length > 400) {
        res.status(400).json({ error: 'Supportive notes must be between 3 and 400 characters.' });
        return;
      }

      const mod = await moderateCommunityText(cleanContent);
      if (!mod.allowed) {
        res.status(400).json({ error: mod.reason });
        return;
      }

      const alias = makeAnonAlias(`${req.user!.id}:reply:${postId}`);
      const info = db
        .prepare(
          `INSERT INTO feelings_replies (post_id, user_id, anon_alias, content, status)
           VALUES (?, ?, ?, ?, 'approved')`
        )
        .run(postId, req.user!.id, alias, cleanContent);
      const reply = db
        .prepare('SELECT id, post_id, anon_alias, content, created_at FROM feelings_replies WHERE id = ?')
        .get(Number(info.lastInsertRowid));
      res.status(201).json({ reply });
    } catch (err) {
      console.error('Reply error:', err);
      res.status(500).json({ error: 'Unable to send supportive note.' });
    }
  });

  // --- COMMUNITY ROOMS ---
  app.get('/api/community/rooms/:roomId/messages', optionalAuth, (req: AuthedRequest, res) => {
    const roomId = req.params.roomId;
    if (!VALID_ROOMS.has(roomId)) {
      res.status(404).json({ error: 'Discussion room not found.' });
      return;
    }
    const blocked = new Set<string>();
    if (req.user) {
      const rows = db
        .prepare('SELECT blocked_alias FROM blocked_aliases WHERE blocker_user_id = ?')
        .all(req.user.id) as Array<{ blocked_alias: string }>;
      rows.forEach((r) => blocked.add(r.blocked_alias));
    }

    const messages = (
      db
        .prepare(
          `SELECT id, room_id, anon_alias, content, moderation_flag, created_at
           FROM community_messages
           WHERE room_id = ? AND moderation_flag != 'blocked'
           ORDER BY id ASC LIMIT 80`
        )
        .all(roomId) as Array<Record<string, unknown> & { anon_alias: string }>
    ).filter((m) => !blocked.has(m.anon_alias));

    res.json({ messages });
  });

  app.post('/api/community/rooms/:roomId/messages', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const roomId = req.params.roomId;
      if (!VALID_ROOMS.has(roomId)) {
        res.status(404).json({ error: 'Discussion room not found.' });
        return;
      }
      const { content } = req.body as { content?: string };
      const clean = (content || '').trim();
      if (clean.length < 2 || clean.length > 600) {
        res.status(400).json({ error: 'Message must be between 2 and 600 characters.' });
        return;
      }

      const mod = await moderateCommunityText(clean);
      if (!mod.allowed) {
        res.status(400).json({ error: mod.reason });
        return;
      }

      const alias =
        req.user!.privacy_anonymous_default === 1
          ? makeAnonAlias(`${req.user!.id}:${roomId}`)
          : req.user!.nickname;

      const info = db
        .prepare(
          `INSERT INTO community_messages (room_id, user_id, anon_alias, content, moderation_flag)
           VALUES (?, ?, ?, ?, ?)`
        )
        .run(roomId, req.user!.id, alias, clean, mod.flag);

      const message = db
        .prepare('SELECT id, room_id, anon_alias, content, moderation_flag, created_at FROM community_messages WHERE id = ?')
        .get(Number(info.lastInsertRowid));

      broadcastToRoom(roomId, { type: 'message:created', roomId, message });
      res.status(201).json({ message });
    } catch (err) {
      console.error('Community post error:', err);
      res.status(500).json({ error: 'Unable to send message right now.' });
    }
  });

  // --- SAFETY: REPORT & BLOCK ---
  app.post('/api/safety/report', requireAuth, (req: AuthedRequest, res) => {
    const { targetType, targetId, reason } = req.body as {
      targetType?: string;
      targetId?: number;
      reason?: string;
    };
    if (!['feeling_post', 'community_message', 'feeling_reply'].includes(targetType || '') || !targetId) {
      res.status(400).json({ error: 'Invalid report target.' });
      return;
    }
    db.prepare('INSERT INTO reports (reporter_user_id, target_type, target_id, reason) VALUES (?, ?, ?, ?)').run(
      req.user!.id,
      targetType!,
      Number(targetId),
      (reason || 'Reported for safety review').trim().slice(0, 300)
    );
    res.status(201).json({ ok: true });
  });

  app.get('/api/safety/blocked', requireAuth, (req: AuthedRequest, res) => {
    const rows = db
      .prepare('SELECT blocked_alias, created_at FROM blocked_aliases WHERE blocker_user_id = ?')
      .all(req.user!.id);
    res.json({ blocked: rows });
  });

  app.post('/api/safety/block', requireAuth, (req: AuthedRequest, res) => {
    const { alias } = req.body as { alias?: string };
    if (!alias?.trim()) {
      res.status(400).json({ error: 'Missing alias to block.' });
      return;
    }
    db.prepare('INSERT OR IGNORE INTO blocked_aliases (blocker_user_id, blocked_alias) VALUES (?, ?)').run(
      req.user!.id,
      alias.trim().slice(0, 60)
    );
    res.json({ ok: true });
  });

  app.delete('/api/safety/block/:alias', requireAuth, (req: AuthedRequest, res) => {
    db.prepare('DELETE FROM blocked_aliases WHERE blocker_user_id = ? AND blocked_alias = ?').run(
      req.user!.id,
      req.params.alias
    );
    res.json({ ok: true });
  });

  // --- PLAYLISTS & WELLNESS CONTENT ---
  app.get('/api/playlists', requireAuth, (req: AuthedRequest, res) => {
    const rows = db
      .prepare('SELECT id, name, track_ids_json, created_at FROM playlists WHERE user_id = ? ORDER BY id DESC')
      .all(req.user!.id) as Array<{ id: number; name: string; track_ids_json: string; created_at: string }>;
    res.json({
      playlists: rows.map((r) => ({
        id: r.id,
        name: r.name,
        trackIds: JSON.parse(r.track_ids_json) as string[],
        created_at: r.created_at,
      })),
    });
  });

  app.post('/api/playlists', requireAuth, (req: AuthedRequest, res) => {
    const { name, trackIds } = req.body as { name?: string; trackIds?: string[] };
    if (!name?.trim() || !Array.isArray(trackIds) || trackIds.length === 0) {
      res.status(400).json({ error: 'Please name your playlist and select at least one track.' });
      return;
    }
    const cleanIds = trackIds.slice(0, 25).map((t) => String(t).slice(0, 60));
    const info = db
      .prepare('INSERT INTO playlists (user_id, name, track_ids_json) VALUES (?, ?, ?)')
      .run(req.user!.id, name.trim().slice(0, 60), JSON.stringify(cleanIds));
    res.status(201).json({
      playlist: {
        id: Number(info.lastInsertRowid),
        name: name.trim().slice(0, 60),
        trackIds: cleanIds,
      },
    });
  });

  app.delete('/api/playlists/:id', requireAuth, (req: AuthedRequest, res) => {
    db.prepare('DELETE FROM playlists WHERE id = ? AND user_id = ?').run(Number(req.params.id), req.user!.id);
    res.json({ ok: true });
  });

  app.get('/api/wellness-content', (_req, res) => {
    const items = db
      .prepare('SELECT * FROM wellness_content WHERE is_active = 1 ORDER BY section, id')
      .all();
    res.json({ items });
  });

  // --- HEALSPACE AI COMPANION ---
  app.get('/api/ai/history', requireAuth, (req: AuthedRequest, res) => {
    const messages = db
      .prepare('SELECT id, role, content, language, created_at FROM ai_messages WHERE user_id = ? ORDER BY id ASC LIMIT 50')
      .all(req.user!.id);
    res.json({ messages });
  });

  app.delete('/api/ai/history', requireAuth, (req: AuthedRequest, res) => {
    db.prepare('DELETE FROM ai_messages WHERE user_id = ?').run(req.user!.id);
    res.json({ ok: true });
  });

  app.post('/api/ai/chat', optionalAuth, async (req: AuthedRequest, res) => {
    try {
      const { message, language, history } = req.body as {
        message?: string;
        language?: string;
        history?: Array<{ role: string; content: string }>;
      };
      const cleanMessage = (message || '').trim();
      if (!cleanMessage || cleanMessage.length > 2000) {
        res.status(400).json({ error: 'Please enter a message up to 2000 characters.' });
        return;
      }

      const activeLang = language && ['en', 'hi', 'mr'].includes(language)
        ? language
        : req.user?.language || 'en';

      let recentMood: string | undefined;
      let priorHistory: Array<{ role: string; content: string }> = Array.isArray(history) ? history : [];

      if (req.user) {
        const moodRow = db
          .prepare('SELECT mood FROM mood_logs WHERE user_id = ? ORDER BY id DESC LIMIT 1')
          .get(req.user.id) as { mood: string } | undefined;
        recentMood = moodRow?.mood;

        priorHistory = db
          .prepare('SELECT role, content FROM ai_messages WHERE user_id = ? ORDER BY id DESC LIMIT 10')
          .all(req.user.id)
          .reverse() as Array<{ role: string; content: string }>;
      }

      const { reply, needsSupportBanner } = await generateCompanionReply({
        message: cleanMessage,
        history: priorHistory,
        language: activeLang,
        ageGroup: req.user?.age_group || 'young_adult',
        recentMood,
      });

      if (req.user) {
        const insert = db.prepare('INSERT INTO ai_messages (user_id, role, content, language) VALUES (?, ?, ?, ?)');
        insert.run(req.user.id, 'user', cleanMessage, activeLang);
        insert.run(req.user.id, 'assistant', reply, activeLang);
      }

      res.json({ reply, needsSupportBanner });
    } catch (err) {
      console.error('HealSpace AI chat error:', err);
      const msg = err instanceof Error ? err.message : 'Unable to reach HealSpace AI right now.';
      res.status(500).json({ error: msg });
    }
  });

  app.post('/api/ai/tts', async (req, res) => {
    try {
      const { text, language } = req.body as { text?: string; language?: string };
      if (!text?.trim()) {
        res.status(400).json({ error: 'Text is required for voice playback.' });
        return;
      }
      const wavBase64 = await generateSpeechWav(text.trim(), language || 'en');
      res.json({ wavBase64 });
    } catch (err) {
      console.error('TTS error:', err);
      const msg = err instanceof Error ? err.message : 'Voice playback unavailable right now.';
      res.status(500).json({ error: msg });
    }
  });

  app.post('/api/ai/transcribe', async (req, res) => {
    try {
      const { audioBase64, mimeType } = req.body as { audioBase64?: string; mimeType?: string };
      if (!audioBase64) {
        res.status(400).json({ error: 'Audio data is required.' });
        return;
      }
      const transcript = await transcribeAudioBase64(audioBase64, mimeType || 'audio/webm');
      res.json({ transcript });
    } catch (err) {
      console.error('Transcription error:', err);
      const msg = err instanceof Error ? err.message : 'Audio transcription unavailable right now.';
      res.status(500).json({ error: msg });
    }
  });

  // --- ADMIN ROUTES ---
  app.get('/api/admin/overview', requireAdmin, (_req, res) => {
    const users = db
      .prepare(
        `SELECT id, username, nickname, role, age_group, language, is_suspended, created_at
         FROM users ORDER BY id DESC LIMIT 100`
      )
      .all();

    const reports = db
      .prepare('SELECT * FROM reports ORDER BY id DESC LIMIT 100')
      .all();

    const feelings = db
      .prepare('SELECT id, anon_alias, emotion, content, encouragements_count, status, created_at FROM feelings_posts ORDER BY id DESC LIMIT 60')
      .all();

    const communityMessages = db
      .prepare('SELECT id, room_id, anon_alias, content, moderation_flag, created_at FROM community_messages ORDER BY id DESC LIMIT 80')
      .all();

    const wellnessContent = db.prepare('SELECT * FROM wellness_content ORDER BY section, id').all();

    const stats = {
      totalUsers: (db.prepare('SELECT COUNT(*) as c FROM users').get() as { c: number }).c,
      totalMoodLogs: (db.prepare('SELECT COUNT(*) as c FROM mood_logs').get() as { c: number }).c,
      totalJournals: (db.prepare('SELECT COUNT(*) as c FROM journal_entries').get() as { c: number }).c,
      totalFeelings: (db.prepare('SELECT COUNT(*) as c FROM feelings_posts').get() as { c: number }).c,
      openReports: (db.prepare("SELECT COUNT(*) as c FROM reports WHERE status = 'open'").get() as { c: number }).c,
    };

    res.json({ users, reports, feelings, communityMessages, wellnessContent, stats });
  });

  app.patch('/api/admin/users/:id/suspend', requireAdmin, (req: AuthedRequest, res) => {
    const targetId = Number(req.params.id);
    if (targetId === req.user!.id) {
      res.status(400).json({ error: 'You cannot suspend your own admin account.' });
      return;
    }
    const { suspended } = req.body as { suspended?: boolean };
    db.prepare('UPDATE users SET is_suspended = ? WHERE id = ?').run(suspended ? 1 : 0, targetId);
    res.json({ ok: true });
  });

  app.patch('/api/admin/reports/:id', requireAdmin, (req, res) => {
    const { status } = req.body as { status?: string };
    if (!['open', 'resolved', 'dismissed'].includes(status || '')) {
      res.status(400).json({ error: 'Invalid status.' });
      return;
    }
    db.prepare('UPDATE reports SET status = ? WHERE id = ?').run(status!, Number(req.params.id));
    res.json({ ok: true });
  });

  app.delete('/api/admin/feelings/:id', requireAdmin, (req, res) => {
    db.prepare('DELETE FROM feelings_posts WHERE id = ?').run(Number(req.params.id));
    res.json({ ok: true });
  });

  app.delete('/api/admin/community-messages/:id', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    const row = db.prepare('SELECT room_id FROM community_messages WHERE id = ?').get(id) as
      | { room_id: string }
      | undefined;
    db.prepare('DELETE FROM community_messages WHERE id = ?').run(id);
    if (row) {
      broadcastToRoom(row.room_id, { type: 'message:deleted', roomId: row.room_id, messageId: id });
    }
    res.json({ ok: true });
  });

  app.post('/api/admin/wellness-content', requireAdmin, (req, res) => {
    const { section, category, title, description, durationMin, level } = req.body as Record<string, unknown>;
    if (typeof title !== 'string' || !title.trim() || typeof description !== 'string' || !description.trim()) {
      res.status(400).json({ error: 'Title and description are required.' });
      return;
    }
    const info = db
      .prepare(
        `INSERT INTO wellness_content (section, category, title, description, duration_min, level, is_active)
         VALUES (?, ?, ?, ?, ?, ?, 1)`
      )
      .run(
        String(section || 'yoga').slice(0, 30),
        String(category || 'Guided Practice').slice(0, 50),
        title.trim().slice(0, 100),
        description.trim().slice(0, 400),
        Math.max(1, Math.min(60, Number(durationMin) || 5)),
        String(level || 'Beginner').slice(0, 30)
      );
    const item = db.prepare('SELECT * FROM wellness_content WHERE id = ?').get(Number(info.lastInsertRowid));
    res.status(201).json({ item });
  });

  app.delete('/api/admin/wellness-content/:id', requireAdmin, (req, res) => {
    db.prepare('DELETE FROM wellness_content WHERE id = ?').run(Number(req.params.id));
    res.json({ ok: true });
  });

  app.get('/api/admin/export-zip', requireAdmin, (_req, res) => {
    const baseDir = path.resolve(process.cwd());
    const zipPath = path.resolve(baseDir, 'healspace-deploy.zip');
    if (!zipPath.startsWith(baseDir + path.sep) || !fs.existsSync(zipPath)) {
      res.status(404).json({ error: 'Deployment archive not found.' });
      return;
    }
    res.download(zipPath, 'healspace-deploy.zip');
  });

  // --- VITE / STATIC SERVING ---
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Build not found');
      }
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`HealSpace sanctuary running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start HealSpace server:', err);
  process.exit(1);
});
