// POST  /api/suggest-reply — { ticketId, tone?, attempt? }  → Gemini draft from the real conversation
// PATCH /api/suggest-reply — { id, action: 'inserted' | 'edited' | 'discarded' }
import { getSql } from '../lib/db.js';
import { route, body, oneOf, HttpError, isUuid } from '../lib/http.js';
import { requireAgent } from '../lib/auth.js';
import { findTicket } from '../lib/tickets.js';
import { generateReply } from '../lib/ai.js';

const TONES = ['empathetic', 'concise', 'formal'];

export default route({
  POST: async (req) => {
    const agent = await requireAgent(req);
    const sql = getSql();
    const b = body(req);
    const t = await findTicket(sql, b.ticketId);
    const tone = b.tone ? oneOf(b.tone, TONES, 'tone') : 'empathetic';

    const recent = await sql`
      SELECT sender_type, body FROM (
        SELECT sender_type, body, created_at FROM messages WHERE ticket_id = ${t.id}
        ORDER BY created_at DESC LIMIT 14
      ) m ORDER BY created_at`;

    // Only the first name and conversation go to the model — no account, card or DOB data.
    const result = await generateReply(
      {
        category: t.category,
        priority: t.priority,
        verified: t.is_verified,
        firstName: t.customer_name.split(' ')[0],
        agentName: agent.full_name.split(' ')[0],
        tone,
        transcript: recent,
      },
      Number(b.attempt) || 0,
    );

    const [saved] = await sql`
      INSERT INTO ai_suggestions (ticket_id, agent_id, tone, suggestion_text)
      VALUES (${t.id}, ${agent.id}, ${tone}, ${result.text}) RETURNING id`;

    return { id: saved.id, text: result.text, model: result.model, fallback: result.fallback, notice: result.notice ?? null };
  },

  PATCH: async (req) => {
    const agent = await requireAgent(req);
    const b = body(req);
    const action = oneOf(b.action, ['inserted', 'edited', 'discarded'], 'action');
    if (!isUuid(b.id)) throw new HttpError(404, 'Suggestion not found.', 'not_found');
    const [row] = await getSql()`
      UPDATE ai_suggestions SET action = ${action}
      WHERE id = ${String(b.id || '')} AND agent_id = ${agent.id} RETURNING id`;
    if (!row) throw new HttpError(404, 'Suggestion not found.', 'not_found');
    return { ok: true };
  },
});
