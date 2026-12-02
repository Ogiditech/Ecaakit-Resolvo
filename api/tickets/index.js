// GET /api/tickets?status=&priority=&category=&q=   — filtered ticket list + status counts
// GET /api/tickets?view=summary                     — counts + notifications for the navbar
import { getSql } from '../../lib/db.js';
import { route, HttpError, CATEGORIES, STATUSES, PRIORITIES } from '../../lib/http.js';
import { requireAgent } from '../../lib/auth.js';

const filter = (value, allowed, field) => {
  if (!value || value === 'All') return null;
  if (!allowed.includes(value)) throw new HttpError(400, `Unknown ${field}: ${value}`, 'invalid_input');
  return value;
};

export default route({
  GET: async (req) => {
    await requireAgent(req);
    const sql = getSql();

    const countsQuery = sql`SELECT status, count(*)::int AS n FROM tickets GROUP BY status`;

    if (req.query.view === 'summary') {
      const [counts, notifications] = await Promise.all([
        countsQuery,
        sql`
          SELECT t.ticket_ref, t.subject, t.category, lm.created_at
          FROM tickets t
          JOIN LATERAL (
            SELECT sender_type, created_at FROM messages m
            WHERE m.ticket_id = t.id AND m.sender_type <> 'system'
            ORDER BY m.created_at DESC LIMIT 1
          ) lm ON true
          WHERE t.status IN ('Open', 'Escalated') AND lm.sender_type = 'customer'
          ORDER BY lm.created_at DESC LIMIT 8`,
      ]);
      return {
        counts: Object.fromEntries(STATUSES.map((s) => [s, counts.find((c) => c.status === s)?.n ?? 0])),
        notifications: notifications.map((n) => ({ ref: n.ticket_ref, title: n.subject, category: n.category, at: n.created_at })),
      };
    }

    const status = filter(req.query.status, STATUSES, 'status');
    const priority = filter(req.query.priority, PRIORITIES, 'priority');
    const category = filter(req.query.category, CATEGORIES, 'category');
    const q = String(req.query.q || '').trim().slice(0, 80) || null;
    const like = q ? `%${q.replace(/[%_\\]/g, (m) => `\\${m}`)}%` : null;

    const [rows, counts] = await Promise.all([
      sql`
        SELECT t.ticket_ref, t.subject, t.category, t.channel, t.status, t.priority, t.is_verified, t.created_at,
               c.full_name AS customer_name, c.masked_account, a.full_name AS assignee_name,
               lm.body AS preview, lm.sender_type AS last_sender
        FROM tickets t
        JOIN customers c ON c.id = t.customer_id
        LEFT JOIN agents a ON a.id = t.assigned_agent_id
        LEFT JOIN LATERAL (
          SELECT body, sender_type FROM messages m
          WHERE m.ticket_id = t.id AND m.sender_type <> 'system'
          ORDER BY m.created_at DESC LIMIT 1
        ) lm ON true
        WHERE (${status}::text IS NULL OR t.status = ${status})
          AND (${priority}::text IS NULL OR t.priority = ${priority})
          AND (${category}::text IS NULL OR t.category = ${category})
          AND (${like}::text IS NULL
               OR c.full_name ILIKE ${like}
               OR t.ticket_ref ILIKE ${like}
               OR c.masked_account ILIKE ${like}
               OR t.subject ILIKE ${like})
        ORDER BY (t.category = 'Fraud' AND t.status <> 'Resolved') DESC,
                 CASE t.priority WHEN 'Urgent' THEN 0 WHEN 'High' THEN 1 WHEN 'Medium' THEN 2 ELSE 3 END,
                 t.created_at DESC
        LIMIT 200`,
      countsQuery,
    ]);

    return {
      tickets: rows.map((r) => ({
        ref: r.ticket_ref,
        subject: r.subject,
        category: r.category,
        channel: r.channel,
        status: r.status,
        priority: r.priority,
        isVerified: r.is_verified,
        createdAt: r.created_at,
        customerName: r.customer_name,
        maskedAccount: r.masked_account,
        assignee: r.assignee_name,
        preview: r.preview,
        unread: r.last_sender === 'customer' && r.status !== 'Resolved',
      })),
      counts: Object.fromEntries(STATUSES.map((s) => [s, counts.find((c) => c.status === s)?.n ?? 0])),
    };
  },
});
