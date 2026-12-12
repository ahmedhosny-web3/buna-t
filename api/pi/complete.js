// POST /api/pi/complete — complete the payment, then record the subscription.
// Everything (user, amount, plan) comes from Pi, never from the browser.
import { PLANS, db, piServer, readBody, validId } from '../../lib/pi.js';

async function record(payment, txid) {
  const plan = PLANS[payment.metadata?.plan];
  if (!plan || Number(payment.amount) !== plan.amount) throw new Error('Amount does not match plan');

  const [user] = await db(`pi_users?uid=eq.${encodeURIComponent(payment.user_uid)}&select=username`);
  if (!user) throw new Error('Unknown user');

  const seen = await db(`payments?payment_id=eq.${payment.identifier}&select=payment_id`);
  if (seen.length) return; // already recorded, do not extend twice

  // Renewing early keeps the days already paid for.
  const [profile] = await db(
    `user_profiles?username=eq.${encodeURIComponent(user.username)}&select=subscription_expiry`
  );
  const from = Math.max(Date.now(), Date.parse(profile?.subscription_expiry) || 0);
  const expiry = new Date(from + plan.days * 86400000).toISOString();
  await db('user_profiles?on_conflict=username', {
    method: 'POST',
    headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify({
      username: user.username,
      plan_type: payment.metadata.plan,
      subscription_expiry: expiry,
    }),
  });
  await db('payments', {
    method: 'POST',
    headers: { Prefer: 'return=minimal' },
    body: JSON.stringify({
      username: user.username,
      amount: payment.amount,
      payment_id: payment.identifier,
      txid,
      status: 'Success',
    }),
  });
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method Not Allowed' });
  const { paymentId, txid } = readBody(req);
  if (!validId(paymentId) || !validId(txid)) {
    return res.status(400).json({ error: 'Invalid paymentId or txid' });
  }
  try {
    const found = await piServer(`/payments/${paymentId}`);
    if (!found.ok) return res.status(found.status).json({ error: 'Payment not found' });
    const payment = found.data;

    if (!payment.status?.developer_completed) {
      const done = await piServer(`/payments/${paymentId}/complete`, {
        method: 'POST',
        body: JSON.stringify({ txid }),
      });
      if (!done.ok) return res.status(done.status).json({ error: done.data });
    } else if (payment.transaction?.txid !== txid) {
      return res.status(400).json({ error: 'txid does not match' });
    }

    // Safe to repeat: a failed recording can be retried with the same request.
    await record(payment, txid);
    return res.status(200).json({ completed: true });
  } catch (err) {
    console.error('complete:', paymentId, err.message);
    return res.status(500).json({ error: 'Payment not recorded' });
  }
}
