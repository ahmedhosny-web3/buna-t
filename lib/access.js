// 24h free trial from first sign-in, then a paid subscription. Server-side only.
import { db } from './pi.js';

export const TRIAL_HOURS = 24;

export async function getAccess({ uid, username }) {
  const [user] = await db(`pi_users?uid=eq.${encodeURIComponent(uid)}&select=trial_started_at`);
  const [profile] = await db(
    `user_profiles?username=eq.${encodeURIComponent(username)}&select=subscription_expiry`
  );
  const trialEnd = user ? Date.parse(user.trial_started_at) + TRIAL_HOURS * 3600000 : 0;
  const paidEnd = Date.parse(profile?.subscription_expiry) || 0;
  const until = Math.max(trialEnd, paidEnd);
  return {
    active: until > Date.now(),
    paid: paidEnd > Date.now(),
    until: until ? new Date(until).toISOString() : null,
  };
}
