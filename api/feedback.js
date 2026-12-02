// GET /api/feedback — recent ratings with comments, rating distribution and sentiment breakdown.
import { getSql } from '../lib/db.js';
import { route } from '../lib/http.js';
import { requireAgent } from '../lib/auth.js';

export default route({
  GET: async (req) => {
    await requireAgent(req);
    const sql = getSql();
    const [rows, sentiment] = await Promise.all([
      sql`
        SELECT f.id, f.rating, f.comment, f.sentiment, f.created_at, t.channel, t.ticket_ref,
               c.full_name AS customer_name, coalesce(a.full_name, 'Unassigned') AS agent_name
        FROM feedback f
        JOIN tickets t ON t.id = f.ticket_id
        JOIN customers c ON c.id = t.customer_id
        LEFT JOIN agents a ON a.id = t.assigned_agent_id
        ORDER BY f.created_at DESC
        LIMIT 60`,
      sql`
        SELECT sentiment, count(*)::int AS n FROM feedback
        WHERE created_at >= now() - interval '30 days' GROUP BY sentiment`,
    ]);

    const total = sentiment.reduce((s, r) => s + r.n, 0) || 1;
    const share = (k) => Math.round(((sentiment.find((r) => r.sentiment === k)?.n ?? 0) / total) * 100);
    const avg = rows.length ? rows.reduce((s, r) => s + r.rating, 0) / rows.length : 0;

    return {
      average: Math.round(avg * 10) / 10,
      distribution: [5, 4, 3, 2, 1].map((r) => ({ rating: r, count: rows.filter((x) => x.rating === r).length })),
      sentiment: [
        { name: 'Positive', value: share('positive'), color: '#34d399' },
        { name: 'Neutral', value: share('neutral'), color: '#a78bfa' },
        { name: 'Negative', value: share('negative'), color: '#fb7185' },
      ],
      feedback: rows.map((r) => ({
        id: r.id,
        rating: r.rating,
        comment: r.comment,
        sentiment: r.sentiment,
        createdAt: r.created_at,
        channel: r.channel,
        ticketRef: r.ticket_ref,
        customer: r.customer_name,
        agent: r.agent_name,
      })),
    };
  },
});
