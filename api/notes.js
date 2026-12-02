// POST /api/notes — { ticketId: 'RSV-1001', body }  (internal notes are never shown to customers)
import { getSql } from '../lib/db.js';
import { route, body, text } from '../lib/http.js';
import { requireAgent } from '../lib/auth.js';
import { findTicket } from '../lib/tickets.js';

export default route({
  POST: async (req) => {
    const agent = await requireAgent(req);
    const sql = getSql();
    const b = body(req);
    const t = await findTicket(sql, b.ticketId);
    const noteText = text(b.body, 'Note', { max: 2000 });
    const [note] = await sql`
      INSERT INTO internal_notes (ticket_id, agent_id, body) VALUES (${t.id}, ${agent.id}, ${noteText})
      RETURNING id, body, created_at`;
    return { note: { id: note.id, text: note.body, author: agent.full_name, createdAt: note.created_at } };
  },
});
