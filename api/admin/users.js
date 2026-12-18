// GET /api/admin/users — signed-in Pi users, for choosing payout recipients.
import { isAdmin } from '../../lib/admin.js';
import { db } from '../../lib/pi.js';

export default async function handler(req, res) {
  if (!isAdmin(req)) return res.status(401).json({ error: 'Unauthorized' });
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method Not Allowed' });
  try {
    return res
      .status(200)
      .json(await db('pi_users?select=uid,username,last_login&order=last_login.desc&limit=100'));
  } catch (err) {
    console.error('admin users:', err.message);
    return res.status(500).json({ error: 'Server error' });
  }
}
