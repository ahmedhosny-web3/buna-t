// POST /api/pi/approve — approve only if the amount matches the server price.
import { PLANS, piServer, readBody, validId } from '../../lib/pi.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method Not Allowed' });
  const { paymentId } = readBody(req);
  if (!validId(paymentId)) return res.status(400).json({ error: 'Invalid paymentId' });
  try {
    const found = await piServer(`/payments/${paymentId}`);
    if (!found.ok) return res.status(found.status).json({ error: 'Payment not found' });
    const plan = PLANS[found.data.metadata?.plan];
    if (!plan || Number(found.data.amount) !== plan.amount) {
      return res.status(400).json({ error: 'Amount does not match plan' });
    }
    const r = await piServer(`/payments/${paymentId}/approve`, { method: 'POST' });
    return res.status(r.ok ? 200 : r.status).json(r.ok ? { approved: true } : { error: r.data });
  } catch (err) {
    console.error('approve:', err.message);
    return res.status(500).json({ error: 'Server error' });
  }
}
