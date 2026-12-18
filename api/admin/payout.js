// POST /api/admin/payout { uid } — App-to-User payment on the Pi Testnet.
// Admin only. The amount is fixed here so a request can never choose it.
import { isAdmin } from '../../lib/admin.js';
import { db, readBody, validId } from '../../lib/pi.js';

const AMOUNT = 0.1;

export default async function handler(req, res) {
  if (!isAdmin(req)) return res.status(401).json({ error: 'Unauthorized' });
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method Not Allowed' });

  const { uid } = readBody(req);
  const apiKey = (process.env.PI_SECRET_KEY || '').trim();
  const seed = (process.env.PI_WALLET_PRIVATE_SEED || '').trim();
  if (!validId(uid)) return res.status(400).json({ error: 'Invalid uid' });
  if (!apiKey || !seed) return res.status(500).json({ error: 'Wallet is not configured' });

  let pi;
  try {
    // Only recipients who actually signed in to this app.
    const [user] = await db(`pi_users?uid=eq.${encodeURIComponent(uid)}&select=username`);
    if (!user) return res.status(404).json({ error: 'Unknown user' });

    const { default: PiNetwork } = await import('pi-backend');
    pi = new PiNetwork(apiKey, seed);
    const paymentId = await pi.createPayment({
      amount: AMOUNT,
      memo: 'buna test payout',
      metadata: { purpose: 'a2u-test' },
      uid,
    });
    const txid = await pi.submitPayment(paymentId);
    await pi.completePayment(paymentId, txid);
    return res.status(200).json({ ok: true, username: user.username, paymentId, txid });
  } catch (err) {
    console.error('payout:', uid, err.message);
    let pending = [];
    try { pending = (await pi?.getIncompleteServerPayments?.()) || []; } catch (_) {}
    return res.status(502).json({
      error: 'Payout failed',
      detail: String(err.message).slice(0, 200),
      pending: pending.map((p) => p.identifier),
    });
  }
}
