// Shared server helpers (Vercel). Not a route.
const PI_API = 'https://api.minepi.com/v2';

// Prices live on the server only. TESTNET PLACEHOLDERS — edit to your real plans.
export const PLANS = {
  standard: { amount: 1, days: 30 },
  pro: { amount: 3, days: 30 },
};

// Strips invisible characters that once broke the Authorization header.
const apiKey = () => (process.env.PI_SECRET_KEY || '').replace(/[^\x20-\x7E]/g, '').trim();

export const validId = (v) => typeof v === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(v);

export function readBody(req) {
  try {
    return (typeof req.body === 'string' ? JSON.parse(req.body) : req.body) || {};
  } catch {
    return {};
  }
}

// Call the Pi Platform API with the app's server key.
export async function piServer(path, options = {}) {
  if (!apiKey()) throw new Error('PI_SECRET_KEY is not configured');
  const r = await fetch(`${PI_API}${path}`, {
    ...options,
    headers: { Authorization: `Key ${apiKey()}`, 'Content-Type': 'application/json' },
  });
  return { ok: r.ok, status: r.status, data: await r.json().catch(() => ({})) };
}

// Verify a user's access token. Returns { uid, username } or null.
export async function piUser(accessToken) {
  if (typeof accessToken !== 'string' || !accessToken) return null;
  const r = await fetch(`${PI_API}/me`, { headers: { Authorization: `Bearer ${accessToken}` } });
  if (!r.ok) return null;
  const u = await r.json();
  return u.uid ? { uid: u.uid, username: u.username } : null;
}

// Supabase REST with the service role key only: the browser must never write these tables.
export async function db(path, options = {}) {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error('SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY not configured');
  const r = await fetch(`${url}/rest/v1/${path}`, {
    ...options,
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });
  if (!r.ok) throw new Error(`Supabase ${r.status}: ${(await r.text()).slice(0, 200)}`);
  const text = await r.text();
  return text ? JSON.parse(text) : null;
}
