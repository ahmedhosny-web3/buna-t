// POST: verify Pi token, save user, start session. GET: who am I. DELETE: log out.
import { getAccess } from '../lib/access.js';
import { db, piUser, readBody } from '../lib/pi.js';
import { endSession, readSession, startSession } from '../lib/session.js';

export default async function handler(req, res) {
  try {
    if (req.method === 'GET') {
      const s = readSession(req);
      if (!s) return res.status(401).json({ error: 'Not signed in' });
      return res.status(200).json({ ...s, access: await getAccess(s) });
    }
    if (req.method === 'DELETE') {
      endSession(res);
      return res.status(200).json({ ok: true });
    }
    if (req.method !== 'POST') return res.status(405).json({ error: 'Method Not Allowed' });

    const user = await piUser(readBody(req).accessToken);
    if (!user) return res.status(401).json({ error: 'Invalid Pi access token' });
    await db('pi_users?on_conflict=uid', {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify({ ...user, last_login: new Date().toISOString() }),
    });
    const session = startSession(res, user);
    return res.status(200).json({ ...user, session, access: await getAccess(user) });
  } catch (err) {
    console.error('me:', err.message);
    return res.status(500).json({ error: 'Server error' });
  }
}
