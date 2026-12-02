// GET   /api/tickets/RSV-1001            — conversation, masked customer info, past tickets, notes, verification state
// GET   /api/tickets/RSV-1001?reveal=1   — also returns full email/phone, only if the ticket is verified
// PATCH /api/tickets/RSV-1001            — { action: 'assign' | 'escalate' | 'resolve' | 'sensitive', ... }
import crypto from 'node:crypto';
import { getSql } from '../../lib/db.js';
import { route, body, oneOf, HttpError, isUuid } from '../../lib/http.js';
import { requireAgent } from '../../lib/auth.js';
import { maskEmail, maskPhone } from '../../lib/mask.js';
import { findTicket, addSystemMessage, passedChecks, publicMessage } from '../../lib/tickets.js';

// Simulated core-banking lookup: loan figures derived from the customer id (no loans table yet).
function loanDetails(customerId) {
  const h = crypto.createHash('sha256').update(customerId).digest();
  const outstanding = 5000 + h.readUInt16BE(0) * 1.3;
  const remaining = 6 + (h[2] % 40);
  const due = new Date();
  due.setMonth(due.getMonth() + 1, 1);
  return {
    product: h[3] % 2 ? 'Personal loan' : 'Car loan',
    outstanding: `AED ${outstanding.toLocaleString('en-US', { maximumFractionDigits: 2, minimumFractionDigits: 2 })}`,
    monthly: `AED ${(outstanding / remaining).toLocaleString('en-US', { maximumFractionDigits: 2, minimumFractionDigits: 2 })}`,
    nextDue: due.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }),
    apr: `${(4 + (h[4] % 50) / 10).toFixed(1)}%`,
    remaining: `${remaining} payments`,
  };
}

export default route({
  GET: async (req) => {
    await requireAgent(req);
    const sql = getSql();
    const t = await findTicket(sql, req.query.id);
    const reveal = req.query.reveal === '1';
    if (reveal && !t.is_verified) throw new HttpError(403, 'Verify the customer before revealing their contact details.', 'not_verified');

    const [messages, notes, past, agents, quickReplies, checks] = await Promise.all([
      sql`
        SELECT m.*, a.full_name AS agent_name FROM messages m LEFT JOIN agents a ON a.id = m.agent_id
        WHERE m.ticket_id = ${t.id} ORDER BY m.created_at, m.id`,
      sql`
        SELECT n.id, n.body, n.created_at, coalesce(a.full_name, 'System') AS author
        FROM internal_notes n LEFT JOIN agents a ON a.id = n.agent_id
        WHERE n.ticket_id = ${t.id} ORDER BY n.created_at`,
      sql`
        SELECT ticket_ref, subject, status, created_at FROM tickets
        WHERE customer_id = ${t.customer_id} AND id <> ${t.id} ORDER BY created_at DESC LIMIT 5`,
      sql`SELECT id, full_name, role, status FROM agents ORDER BY full_name`,
      sql`
        SELECT id, title, body FROM quick_replies WHERE category IS NULL OR category = ${t.category}
        ORDER BY category NULLS FIRST, title`,
      passedChecks(sql, t),
    ]);

    const assignee = agents.find((a) => a.id === t.assigned_agent_id);
    return {
      ticket: {
        ref: t.ticket_ref,
        subject: t.subject,
        category: t.category,
        channel: t.channel,
        status: t.status,
        priority: t.priority,
        isVerified: t.is_verified,
        createdAt: t.created_at,
        resolvedAt: t.resolved_at,
        assigneeId: t.assigned_agent_id,
        assignee: assignee?.full_name ?? 'Unassigned',
      },
      customer: {
        name: t.customer_name,
        email: reveal ? t.customer_email : maskEmail(t.customer_email),
        phone: reveal ? t.customer_phone : maskPhone(t.customer_phone),
        maskedAccount: t.masked_account,
        since: new Date(t.customer_since).getFullYear(),
        revealed: reveal,
      },
      messages: messages.map(publicMessage),
      notes: notes.map((n) => ({ id: n.id, text: n.body, author: n.author, createdAt: n.created_at })),
      pastTickets: past.map((p) => ({ ref: p.ticket_ref, subject: p.subject, status: p.status, createdAt: p.created_at })),
      agents: agents.map((a) => ({ id: a.id, name: a.full_name, role: a.role, status: a.status })),
      quickReplies,
      verification: { checks, verified: t.is_verified },
    };
  },

  PATCH: async (req) => {
    const agent = await requireAgent(req);
    const sql = getSql();
    const t = await findTicket(sql, req.query.id);
    const b = body(req);
    const action = oneOf(b.action, ['assign', 'escalate', 'resolve', 'sensitive'], 'action');

    if (action === 'assign') {
      const [target] = isUuid(b.agentId) ? await sql`SELECT id, full_name FROM agents WHERE id = ${b.agentId}` : [];
      if (!target) throw new HttpError(400, 'That agent does not exist.', 'invalid_input');
      await sql.transaction([
        sql`UPDATE tickets SET assigned_agent_id = ${target.id} WHERE id = ${t.id}`,
        addSystemMessage(sql, t.id, `Assigned to ${target.full_name} by ${agent.full_name}`),
      ]);
      return { ok: true, assignee: target.full_name, assigneeId: target.id };
    }

    if (action === 'escalate') {
      if (t.status === 'Resolved') throw new HttpError(409, 'This ticket is already resolved.', 'invalid_state');
      await sql.transaction([
        sql`UPDATE tickets SET status = 'Escalated' WHERE id = ${t.id}`,
        addSystemMessage(sql, t.id, `Escalated to Tier 2 by ${agent.full_name} · Fraud & Disputes team`),
      ]);
      return { ok: true, status: 'Escalated' };
    }

    if (action === 'resolve') {
      if (t.status === 'Resolved') return { ok: true, status: 'Resolved' };
      await sql.transaction([
        // The agent who resolves the ticket gets the credit on Team Performance.
        sql`UPDATE tickets SET status = 'Resolved', resolved_at = now(), assigned_agent_id = ${agent.id} WHERE id = ${t.id}`,
        addSystemMessage(sql, t.id, `Ticket resolved by ${agent.full_name}`),
      ]);
      return { ok: true, status: 'Resolved' };
    }

    // Sensitive actions: the server decides, not the browser.
    const kind = oneOf(b.kind, ['block', 'reverse', 'loan'], 'kind');
    if (!t.is_verified) throw new HttpError(403, 'Please verify the customer’s identity before taking sensitive actions.', 'not_verified');
    if (kind === 'loan') return { ok: true, loan: loanDetails(t.customer_id) };
    const text =
      kind === 'block'
        ? `Debit card blocked by ${agent.full_name} · replacement ordered`
        : `Transfer reversal submitted by ${agent.full_name} · ref TRV-${t.ticket_ref.slice(-4)}`;
    await addSystemMessage(sql, t.id, text);
    return { ok: true };
  },
});
