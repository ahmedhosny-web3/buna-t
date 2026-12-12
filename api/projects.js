// The signed-in Pi user's projects. Every query is scoped to the session uid.
import { getAccess } from '../lib/access.js';
import { db, readBody } from '../lib/pi.js';
import { readSession } from '../lib/session.js';

const isUuid = (v) => /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(v || '');

export default async function handler(req, res) {
  try {
    const session = readSession(req);
    if (!session) return res.status(401).json({ error: 'Not signed in' });
    if (req.method !== 'GET' && !(await getAccess(session)).active) {
      return res.status(402).json({ error: 'Subscription required' });
    }
    const mine = `owner_uid=eq.${encodeURIComponent(session.uid)}`;

    if (req.method === 'GET') {
      return res.status(200).json(
        await db(`projects?${mine}&select=id,name,data,updated_at&order=updated_at.desc`)
      );
    }

    const body = readBody(req);
    if (req.method === 'DELETE') {
      if (!isUuid(body.id)) return res.status(400).json({ error: 'Invalid id' });
      await db(`projects?id=eq.${body.id}&${mine}`, { method: 'DELETE' });
      return res.status(200).json({ ok: true });
    }

    if (req.method !== 'POST') return res.status(405).json({ error: 'Method Not Allowed' });
    const name = typeof body.name === 'string' ? body.name.trim().slice(0, 200) : '';
    if (!name || !body.data || typeof body.data !== 'object') {
      return res.status(400).json({ error: 'Invalid project' });
    }
    const row = { name, data: body.data, updated_at: new Date().toISOString() };
    const headers = { Prefer: 'return=representation' };

    if (isUuid(body.id)) {
      const updated = await db(`projects?id=eq.${body.id}&${mine}`, {
        method: 'PATCH', headers, body: JSON.stringify(row),
      });
      if (updated.length) return res.status(200).json({ id: updated[0].id });
    }
    const [created] = await db('projects', {
      method: 'POST', headers, body: JSON.stringify({ ...row, owner_uid: session.uid }),
    });
    return res.status(200).json({ id: created.id });
  } catch (err) {
    console.error('projects:', err.message);
    return res.status(500).json({ error: 'Server error' });
  }
}
