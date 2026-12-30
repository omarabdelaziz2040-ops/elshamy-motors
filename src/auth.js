'use strict';
/** تسجيل الدخول والجلسات. */
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const DATA_DIR = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(__dirname, '..', 'data');
const SECRET_FILE = path.join(DATA_DIR, 'secret.key');
fs.mkdirSync(DATA_DIR, { recursive: true });

function loadSecret() {
  if (process.env.SESSION_SECRET) return process.env.SESSION_SECRET;
  try {
    const s = fs.readFileSync(SECRET_FILE, 'utf8').trim();
    if (s.length >= 32) return s;
  } catch {}
  const s = crypto.randomBytes(32).toString('hex');
  try {
    fs.writeFileSync(SECRET_FILE, s, { mode: 0o600 });
  } catch (err) {
    console.warn('[تحذير] مش قادر أكتب ملف السري، هستخدم سر مؤقت.', err.message);
  }
  return s;
}

const SECRET = loadSecret();
const COOKIE = 'showroom_sess';
const SESSION_TTL_MS = 1000 * 60 * 60 * 12; // 12 ساعة

/** مخزن الجلسات في الذاكرة: بسيط، وبيتصفّر مع إعادة تشغيل السيرفر. */
const sessions = new Map();

function sign(value) {
  return crypto.createHmac('sha256', SECRET).update(value).digest('base64url');
}

function createSession(adminId, username) {
  const id = crypto.randomBytes(18).toString('base64url');
  sessions.set(id, {
    adminId,
    username,
    csrf: crypto.randomBytes(18).toString('base64url'),
    expires: Date.now() + SESSION_TTL_MS,
  });
  return id;
}

function sessionCookie(id, secure) {
  const val = id + '.' + sign(id);
  return `${COOKIE}=${val}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}${secure ? '; Secure' : ''}`;
}

function clearCookie() {
  return `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;
}

function readSession(req) {
  const raw = parseCookies(req)[COOKIE];
  if (!raw) return null;
  const dot = raw.lastIndexOf('.');
  if (dot < 1) return null;
  const id = raw.slice(0, dot);
  const sig = raw.slice(dot + 1);
  const expected = sign(id);
  if (sig.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  const sess = sessions.get(id);
  if (!sess) return null;
  if (sess.expires < Date.now()) {
    sessions.delete(id);
    return null;
  }
  sess.expires = Date.now() + SESSION_TTL_MS; // تمديد
  return { id, ...sess };
}

function destroySession(req) {
  const raw = parseCookies(req)[COOKIE];
  if (!raw) return;
  sessions.delete(raw.slice(0, raw.lastIndexOf('.')));
}

function parseCookies(req) {
  const out = {};
  const header = req.headers.cookie;
  if (!header) return out;
  for (const part of header.split(';')) {
    const i = part.indexOf('=');
    if (i < 0) continue;
    out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

/* ----------------------------- كلمات السر ----------------------------- */

function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(String(password), salt, 64, { N: 16384, r: 8, p: 1 });
  return `scrypt$16384$${salt.toString('base64')}$${hash.toString('base64')}`;
}

function verifyPassword(password, stored) {
  try {
    const [algo, n, saltB64, hashB64] = String(stored).split('$');
    if (algo !== 'scrypt') return false;
    const salt = Buffer.from(saltB64, 'base64');
    const expected = Buffer.from(hashB64, 'base64');
    const actual = crypto.scryptSync(String(password), salt, expected.length, { N: Number(n), r: 8, p: 1 });
    return crypto.timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

/* --------------------------- حماية من التخمين -------------------------- */

const attempts = new Map(); // ip -> { count, until }

function isLockedOut(ip) {
  const rec = attempts.get(ip);
  if (!rec) return 0;
  if (rec.until && rec.until > Date.now()) return Math.ceil((rec.until - Date.now()) / 1000);
  if (rec.until && rec.until <= Date.now()) attempts.delete(ip);
  return 0;
}

function noteFailure(ip) {
  const rec = attempts.get(ip) || { count: 0, until: 0 };
  rec.count += 1;
  if (rec.count >= 5) {
    rec.until = Date.now() + Math.min(15 * 60 * 1000, 60 * 1000 * 2 ** (rec.count - 5));
    rec.count = 0;
  }
  attempts.set(ip, rec);
  return rec.until > Date.now();
}

function noteSuccess(ip) {
  attempts.delete(ip);
}

function checkCsrf(session, token) {
  if (!session || !token) return false;
  const a = Buffer.from(String(session.csrf));
  const b = Buffer.from(String(token));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

module.exports = {
  COOKIE,
  createSession,
  sessionCookie,
  clearCookie,
  readSession,
  destroySession,
  parseCookies,
  hashPassword,
  verifyPassword,
  isLockedOut,
  noteFailure,
  noteSuccess,
  checkCsrf,
};
