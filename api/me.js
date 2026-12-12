// POST /api/me — verify the Pi token, then save uid + username.
import { db, piUser, readBody } from '../lib/pi.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method Not Allowed' });
  try {
    const user = await piUser(readBody(req).accessToken);
    if (!user) return res.status(401).json({ error: 'Invalid Pi access token' });
    await db('pi_users?on_conflict=uid', {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify({ ...user, last_login: new Date().toISOString() }),
    });
    return res.status(200).json(user);
  } catch (err) {
    console.error('me:', err.message);
    return res.status(500).json({ error: 'Server error' });
  }
}
