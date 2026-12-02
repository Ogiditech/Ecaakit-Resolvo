// Shared ticket helpers for the /api functions.
import { HttpError } from './http.js';

export const VERIFY_CHECKS = ['dob', 'card_last4', 'otp'];
export const VERIFY_WINDOW = '30 minutes'; // passed checks older than this must be redone

/** Loads a ticket by its public reference (e.g. RSV-1001) or throws 404. Includes sensitive customer fields — never return this row as-is. */
export async function findTicket(sql, ref) {
  const [t] = await sql`
    SELECT t.*, c.full_name AS customer_name, c.email AS customer_email, c.phone AS customer_phone,
           c.masked_account, c.date_of_birth::text AS customer_dob, c.card_last4, c.created_at AS customer_since
    FROM tickets t JOIN customers c ON c.id = t.customer_id
    WHERE t.ticket_ref = ${String(ref || '')}`;
  if (!t) throw new HttpError(404, "We couldn't find that ticket.", 'not_found');
  return t;
}

export function addSystemMessage(sql, ticketId, text) {
  return sql`INSERT INTO messages (ticket_id, sender_type, body, seen) VALUES (${ticketId}, 'system', ${text}, true)`;
}

export async function passedChecks(sql, ticket) {
  if (ticket.is_verified) return [...VERIFY_CHECKS];
  const rows = await sql`
    SELECT DISTINCT check_type FROM verification_logs
    WHERE ticket_id = ${ticket.id} AND passed AND created_at > now() - ${VERIFY_WINDOW}::interval`;
  return rows.map((r) => r.check_type);
}

export const publicMessage = (m) => ({
  id: m.id,
  from: m.sender_type,
  text: m.body,
  ai: m.is_ai_assisted,
  seen: m.seen,
  agentName: m.agent_name ?? null,
  createdAt: m.created_at,
});
