// GET /api/stats — public numbers for the landing page.
import { getSql } from '../lib/db.js';
import { route } from '../lib/http.js';

export default route({
  GET: async () => {
    const sql = getSql();
    const [row] = await sql`
      SELECT
        (SELECT count(*)::int FROM tickets WHERE status = 'Resolved') AS resolved,
        (SELECT extract(epoch FROM avg(first_response_at - created_at))::float8
           FROM tickets WHERE first_response_at IS NOT NULL) AS avg_response_sec,
        (SELECT round(100.0 * avg((rating >= 4)::int), 1)::float8 FROM feedback) AS csat,
        (SELECT count(*)::int FROM agents WHERE status = 'online') AS agents_online`;
    return {
      resolved: row.resolved,
      avgResponseSec: Math.round(row.avg_response_sec ?? 0),
      csat: row.csat ?? 0,
      agentsOnline: row.agents_online,
    };
  },
});
