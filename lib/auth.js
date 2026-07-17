// lib/auth.js
// Helper sederhana untuk akun demo & session cookie (stateless, ditandatangani
// dengan HMAC) — tanpa perlu database terpisah. Dipakai oleh semua file di /api.

const crypto = require('crypto');

/**
 * ====== AKUN DEMO ======
 * Tambah / ubah / hapus akun langsung di sini. Ini pendekatan "demo
 * sederhana" tanpa database, cocok untuk beberapa akun tetap.
 * Kalau nanti butuh multi-user dinamis, ganti isi getUsers() supaya
 * query ke database — bagian lain (login.js, me.js, dst) tidak perlu diubah.
 */
function getUsers() {
  return [
    { email: 'admin@kamadjaja.com', password: 'admin123', name: 'Admin', role: 'admin' },
    { email: 'demo@kamadjaja.com', password: 'demo123', name: 'Demo User', role: 'agent' },
  ];
}

const COOKIE_NAME = 'kava_session';
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 hari

// WAJIB diisi lewat Environment Variable "SESSION_SECRET" di Vercel untuk
// production (lihat tutorial). Fallback ini hanya supaya tidak crash saat
// belum di-set / development lokal.
const SESSION_SECRET = process.env.SESSION_SECRET || 'dev-only-secret-change-me';

function b64url(input) {
  return Buffer.from(input).toString('base64url');
}

function signPayload(payloadObj) {
  const payload = b64url(JSON.stringify(payloadObj));
  const signature = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${signature}`;
}

function verifyToken(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const [payload, signature] = token.split('.');
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (data.exp && Date.now() > data.exp) return null; // kadaluarsa
    return data;
  } catch {
    return null;
  }
}

function parseCookies(req) {
  const header = req.headers.cookie;
  const out = {};
  if (!header) return out;
  header.split(';').forEach((part) => {
    const idx = part.indexOf('=');
    if (idx === -1) return;
    out[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim());
  });
  return out;
}

/** Dipanggil dari api/login.js setelah kredensial cocok. Return string Set-Cookie. */
function createSessionCookie(user) {
  const token = signPayload({
    email: user.email,
    name: user.name || user.email,
    role: user.role || 'agent',
    exp: Date.now() + SESSION_MAX_AGE_SECONDS * 1000,
  });
  const parts = [
    `${COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${SESSION_MAX_AGE_SECONDS}`,
  ];
  if (process.env.VERCEL_ENV) parts.push('Secure'); // Secure otomatis aktif di Vercel (https)
  return parts.join('; ');
}

/** String Set-Cookie untuk logout (menghapus cookie). */
function clearSessionCookie() {
  return `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;
}

/** Dipakai di setiap endpoint yang perlu proteksi login. Return session object atau null. */
function getSessionFromRequest(req) {
  const cookies = parseCookies(req);
  return verifyToken(cookies[COOKIE_NAME]);
}

module.exports = {
  getUsers,
  createSessionCookie,
  clearSessionCookie,
  getSessionFromRequest,
};
