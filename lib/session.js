// Signed session issued after the Pi token is verified. Sent back as a Bearer
// header (some in-app browsers drop cookies), with the cookie as a fallback.
import { createHmac, timingSafeEqual } from 'node:crypto';

const WEEK = 7 * 86400;

function sign(data) {
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!secret) throw new Error('SUPABASE_SERVICE_ROLE_KEY not configured');
  return createHmac('sha256', `session:${secret}`).update(data).digest('base64url');
}

const cookie = (value, age) =>
  `buna_session=${value}; Path=/; Max-Age=${age}; HttpOnly; Secure; SameSite=Lax`;

export function startSession(res, { uid, username }) {
  const data = Buffer.from(
    JSON.stringify({ uid, username, exp: Date.now() + WEEK * 1000 })
  ).toString('base64url');
  const token = `${data}.${sign(data)}`;
  res.setHeader('Set-Cookie', cookie(token, WEEK));
  return token;
}

export function endSession(res) {
  res.setHeader('Set-Cookie', cookie('', 0));
}

export function readSession(req) {
  const match =
    /^Bearer ([\w-]+)\.([\w-]+)$/.exec(req.headers.authorization || '') ||
    /(?:^|;\s*)buna_session=([\w-]+)\.([\w-]+)/.exec(req.headers.cookie || '');
  if (!match) return null;
  const [, data, mac] = match;
  const expected = Buffer.from(sign(data));
  const given = Buffer.from(mac);
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  const s = JSON.parse(Buffer.from(data, 'base64url').toString());
  return s.exp > Date.now() ? { uid: s.uid, username: s.username } : null;
}
