// GET /api/performance — resolved per agent per week, leaderboard, CSAT per agent, AI vs manual replies.
import { getSql } from '../lib/db.js';
import { route } from '../lib/http.js';
import { requireAgent } from '../lib/auth.js';

export default route({
  GET: async (req) => {
    await requireAgent(req);
    const sql = getSql();

    const [agents, weekly] = await Promise.all([
      sql`
        SELECT a.id, a.full_name, a.role, a.status,
          (SELECT count(*)::int FROM tickets t WHERE t.assigned_agent_id = a.id AND t.status = 'Resolved') AS resolved,
          (SELECT round(avg(f.rating), 2)::float8 FROM feedback f JOIN tickets t ON t.id = f.ticket_id WHERE t.assigned_agent_id = a.id) AS csat,
          (SELECT round((extract(epoch FROM avg(t.first_response_at - t.created_at)) / 60)::numeric, 1)::float8
             FROM tickets t WHERE t.assigned_agent_id = a.id AND t.first_response_at IS NOT NULL) AS first_response_min,
          (SELECT count(*)::int FROM messages m WHERE m.agent_id = a.id AND m.sender_type = 'agent' AND m.is_ai_assisted) AS ai_replies,
          (SELECT count(*)::int FROM messages m WHERE m.agent_id = a.id AND m.sender_type = 'agent' AND NOT m.is_ai_assisted) AS manual_replies
        FROM agents a
        ORDER BY resolved DESC, csat DESC NULLS LAST, a.full_name`,
      sql`
        SELECT to_char(w, 'DD Mon') AS week, a.full_name,
          (SELECT count(*)::int FROM tickets t
             WHERE t.assigned_agent_id = a.id AND t.resolved_at >= w AND t.resolved_at < w + interval '7 days') AS resolved
        FROM generate_series(date_trunc('week', now()) - interval '4 weeks', date_trunc('week', now()), interval '1 week') AS w
        CROSS JOIN agents a
        ORDER BY w`,
    ]);

    // Pivot to [{ week: '06 Oct', 'Layla Haddad': 3, ... }] for the line chart.
    const trend = [];
    for (const row of weekly) {
      let point = trend.find((p) => p.week === row.week);
      if (!point) trend.push((point = { week: row.week }));
      point[row.full_name] = row.resolved;
    }

    return {
      agents: agents.map((a) => ({
        id: a.id,
        name: a.full_name,
        role: a.role,
        status: a.status,
        resolved: a.resolved,
        csat: a.csat,
        firstResponseMin: a.first_response_min,
        aiReplies: a.ai_replies,
        manualReplies: a.manual_replies,
      })),
      trend,
    };
  },
});
