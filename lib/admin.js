// Admin-only guard: requests must carry the ADMIN_TOKEN set in Vercel.
import { timingSafeEqual } from 'node:crypto';

export function isAdmin(req) {
  const expected = process.env.ADMIN_TOKEN || '';
  const given = String(req.headers['x-admin-token'] || '');
  if (expected.length < 16) return false; // refuse weak or missing tokens
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}
