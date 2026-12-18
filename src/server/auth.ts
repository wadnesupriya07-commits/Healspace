import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { db } from './db.ts';

export interface AuthUser {
  id: number;
  username: string;
  email: string | null;
  nickname: string;
  avatar_id: string;
  role: 'member' | 'admin';
  age_group: 'teen' | 'young_adult' | 'adult';
  language: 'en' | 'hi' | 'mr';
  privacy_anonymous_default: number;
  notifications_enabled: number;
  preferred_music_category: string;
  is_suspended: number;
  created_at: string;
}

export interface AuthedRequest extends Request {
  user?: AuthUser;
  sessionToken?: string;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const expected = Buffer.from(keyHex, 'hex');
  const actual = crypto.scryptSync(password, salt, 64);
  if (expected.length !== actual.length) return false;
  return crypto.timingSafeEqual(expected, actual);
}

export function createSession(userId: number): string {
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
  db.prepare('INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)').run(token, userId, expiresAt);
  return token;
}

export function getUserByToken(token: string): AuthUser | null {
  const row = db
    .prepare(
      `SELECT u.id, u.username, u.email, u.nickname, u.avatar_id, u.role, u.age_group, u.language,
              u.privacy_anonymous_default, u.notifications_enabled, u.preferred_music_category,
              u.is_suspended, u.created_at, s.expires_at
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token = ?`
    )
    .get(token) as (AuthUser & { expires_at: string }) | undefined;

  if (!row) return null;
  if (new Date(row.expires_at).getTime() < Date.now()) {
    db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
    return null;
  }
  const { expires_at: _exp, ...user } = row;
  return user;
}

export function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice('Bearer '.length).trim();
  return token || null;
}

export function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Please sign in to access this sanctuary feature.' });
    return;
  }
  const user = getUserByToken(token);
  if (!user) {
    res.status(401).json({ error: 'Your session has expired. Please sign in again.' });
    return;
  }
  if (user.is_suspended) {
    res.status(403).json({ error: 'This account is currently paused by moderation.' });
    return;
  }
  req.user = user;
  req.sessionToken = token;
  next();
}

export function optionalAuth(req: AuthedRequest, _res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (token) {
    const user = getUserByToken(token);
    if (user && !user.is_suspended) {
      req.user = user;
      req.sessionToken = token;
    }
  }
  next();
}

export function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction): void {
  requireAuth(req, res, () => {
    if (!req.user || req.user.role !== 'admin') {
      res.status(403).json({ error: 'Administrator access required.' });
      return;
    }
    next();
  });
}

export function isAdminConfigured(): boolean {
  if (process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0) {
    return true;
  }
  const row = db.prepare("SELECT value FROM admin_config WHERE key = 'admin_passcode_hash'").get() as
    | { value: string }
    | undefined;
  return Boolean(row?.value);
}

export function verifyAdminPasscode(passcode: string): boolean {
  const envPasscode = process.env.ADMIN_PASSCODE?.trim();
  if (envPasscode) {
    const a = Buffer.from(passcode);
    const b = Buffer.from(envPasscode);
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  }
  const row = db.prepare("SELECT value FROM admin_config WHERE key = 'admin_passcode_hash'").get() as
    | { value: string }
    | undefined;
  if (!row?.value) return false;
  return verifyPassword(passcode, row.value);
}
