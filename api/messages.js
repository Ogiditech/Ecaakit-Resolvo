// POST /api/messages — { ticketId: 'RSV-1001', body, aiSuggestionId? }
//
// Demo mode (DEMO_CUSTOMER_REPLIES not set to "false"): because the customers are fictional,
// the server also stores a short customer acknowledgement a few seconds later so the live
// chat shows "seen" ticks and a typing indicator. Turn it off once real channels are connected.
import { getSql } from '../lib/db.js';
import { route, body, text, HttpError, isUuid } from '../lib/http.js';
import { requireAgent } from '../lib/auth.js';
import { findTicket, publicMessage } from '../lib/tickets.js';

const DEMO_REPLIES = [
  'Thank you so much, that really helps 🙏',
  'Okay, great. How long will that take?',
  "Perfect — I'll keep an eye on my app.",
  "That's a relief, thanks for being so quick.",
];

export default route({
  POST: async (req) => {
    const agent = await requireAgent(req);
    const sql = getSql();
    const b = body(req);
    const t = await findTicket(sql, b.ticketId);
    const messageText = text(b.body, 'Message', { max: 4000 });

    let aiAssisted = false;
    if (b.aiSuggestionId) {
      if (!isUuid(b.aiSuggestionId)) throw new HttpError(400, 'Unknown AI suggestion.', 'invalid_input');
      const [s] = await sql`SELECT id FROM ai_suggestions WHERE id = ${b.aiSuggestionId} AND ticket_id = ${t.id}`;
      if (!s) throw new HttpError(400, 'That AI suggestion does not belong to this ticket.', 'invalid_input');
      aiAssisted = true;
    }

    const [[message]] = await sql.transaction([
      sql`
        INSERT INTO messages (ticket_id, sender_type, agent_id, body, is_ai_assisted)
        VALUES (${t.id}, 'agent', ${agent.id}, ${messageText}, ${aiAssisted})
        RETURNING *, ${agent.full_name}::text AS agent_name`,
      sql`
        UPDATE tickets SET
          first_response_at = coalesce(first_response_at, now()),
          assigned_agent_id = coalesce(assigned_agent_id, ${agent.id}),
          status = CASE WHEN status IN ('Pending', 'Resolved') THEN 'Open' ELSE status END,
          resolved_at = CASE WHEN status = 'Resolved' THEN NULL ELSE resolved_at END
        WHERE id = ${t.id}`,
    ]);

    const demo = process.env.DEMO_CUSTOMER_REPLIES !== 'false' && t.status !== 'Resolved';
    if (demo) {
      const reply = DEMO_REPLIES[Math.floor(Math.random() * DEMO_REPLIES.length)];
      await sql.transaction([
        sql`UPDATE messages SET seen = true WHERE ticket_id = ${t.id} AND sender_type = 'agent'`,
        sql`INSERT INTO messages (ticket_id, sender_type, body, seen, created_at)
            VALUES (${t.id}, 'customer', ${reply}, true, now() + interval '3 seconds')`,
      ]);
    }

    return { message: publicMessage(message), demoReply: demo };
  },
});
