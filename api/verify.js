// POST /api/verify
//   { ticketId, action: 'send_otp' }                         — "sends" a one-time code to the customer's mobile
//   { ticketId, action: 'check', checkType, value }          — checks dob | card_last4 | otp on the server
//
// Every check is written to verification_logs. When all three pass within the window,
// the ticket is marked verified. Date of birth and card digits never leave the server.
import crypto from 'node:crypto';
import { getSql } from '../lib/db.js';
import { route, body, oneOf, HttpError } from '../lib/http.js';
import { requireAgent } from '../lib/auth.js';
import { phoneTail } from '../lib/mask.js';
import { findTicket, addSystemMessage, passedChecks, VERIFY_CHECKS } from '../lib/tickets.js';

const MAX_FAILURES = 5; // per ticket, per 15 minutes
const OTP_WINDOW_MS = 10 * 60 * 1000;

// No SMS gateway yet: the code is derived from the ticket and time window, so it can be
// re-computed for checking without being stored. Swap this for a real SMS/OTP provider later.
function otpFor(ticketId, windowIndex) {
  const mac = crypto.createHmac('sha256', process.env.JWT_SECRET).update(`otp:${ticketId}:${windowIndex}`).digest();
  return String(mac.readUInt32BE(0) % 1_000_000).padStart(6, '0');
}

const safeEqual = (a, b) => {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};

export default route({
  POST: async (req) => {
    const agent = await requireAgent(req);
    const sql = getSql();
    const b = body(req);
    const t = await findTicket(sql, b.ticketId);
    const action = oneOf(b.action, ['send_otp', 'check'], 'action');

    if (t.is_verified) return { verified: true, checks: [...VERIFY_CHECKS] };

    const [{ failures }] = await sql`
      SELECT count(*)::int AS failures FROM verification_logs
      WHERE ticket_id = ${t.id} AND NOT passed AND created_at > now() - interval '15 minutes'`;
    if (failures >= MAX_FAILURES) {
      throw new HttpError(429, 'Too many failed checks. For the customer’s safety, verification is paused for 15 minutes.', 'locked');
    }

    if (action === 'send_otp') {
      const code = otpFor(t.id, Math.floor(Date.now() / OTP_WINDOW_MS));
      // Stand-in for the SMS gateway: the code appears in the server terminal only.
      console.log(`\n  📱 [demo SMS to mobile ending ${phoneTail(t.customer_phone)}] Ecaakit Resolvo code for ${t.ticket_ref}: ${code}\n`);
      await addSystemMessage(sql, t.id, `One-time passcode sent to mobile ending ${phoneTail(t.customer_phone)}`);
      return { sent: true, phoneTail: phoneTail(t.customer_phone) };
    }

    const checkType = oneOf(b.checkType, VERIFY_CHECKS, 'checkType');
    const value = String(b.value ?? '').trim();
    let passed;
    if (checkType === 'dob') passed = value === t.customer_dob;
    else if (checkType === 'card_last4') passed = /^\d{4}$/.test(value) && safeEqual(value, t.card_last4);
    else {
      const w = Math.floor(Date.now() / OTP_WINDOW_MS);
      passed = /^\d{6}$/.test(value) && (safeEqual(value, otpFor(t.id, w)) || safeEqual(value, otpFor(t.id, w - 1)));
    }

    await sql`
      INSERT INTO verification_logs (ticket_id, agent_id, check_type, passed)
      VALUES (${t.id}, ${agent.id}, ${checkType}, ${passed})`;

    const checks = await passedChecks(sql, t);
    const verified = VERIFY_CHECKS.every((c) => checks.includes(c));
    if (verified) {
      await sql.transaction([
        sql`UPDATE tickets SET is_verified = true WHERE id = ${t.id}`,
        addSystemMessage(sql, t.id, `Identity verified by ${agent.full_name} · DOB, card & OTP passed`),
      ]);
    }
    return { passed, checks, verified, attemptsLeft: passed ? undefined : Math.max(0, MAX_FAILURES - failures - 1) };
  },
});
