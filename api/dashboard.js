// GET /api/dashboard — today's overview, weekly volume, response times, SLA, CSAT and fraud alerts.
import { getSql } from '../lib/db.js';
import { route } from '../lib/http.js';
import { requireAgent } from '../lib/auth.js';

const WEEKLY_TARGET = 20; // tickets the team aims to close every 7 days

export default route({
  GET: async (req) => {
    await requireAgent(req);
    const sql = getSql();

    const [counts, volume, timing, fraud, nextUp] = await Promise.all([
      sql`
        SELECT
          count(*) FILTER (WHERE status = 'Open')::int AS open,
          count(*) FILTER (WHERE status = 'Pending')::int AS pending,
          count(*) FILTER (WHERE resolved_at >= date_trunc('day', now()))::int AS resolved_today,
          count(*) FILTER (WHERE resolved_at >= now() - interval '7 days')::int AS resolved_week
        FROM tickets`,
      sql`
        SELECT to_char(d, 'Dy') AS day,
          (SELECT count(*)::int FROM tickets WHERE created_at >= d AND created_at < d + interval '1 day') AS tickets,
          (SELECT count(*)::int FROM tickets WHERE resolved_at >= d AND resolved_at < d + interval '1 day') AS resolved
        FROM generate_series(date_trunc('day', now()) - interval '6 days', date_trunc('day', now()), interval '1 day') AS d
        ORDER BY d`,
      sql`
        SELECT
          (SELECT extract(epoch FROM avg(first_response_at - created_at))::float8 FROM tickets
             WHERE first_response_at IS NOT NULL AND created_at >= now() - interval '30 days') AS avg_sec,
          (SELECT extract(epoch FROM avg(first_response_at - created_at))::float8 FROM tickets
             WHERE first_response_at IS NOT NULL AND created_at >= now() - interval '7 days') AS avg_sec_week,
          (SELECT extract(epoch FROM avg(first_response_at - created_at))::float8 FROM tickets
             WHERE first_response_at IS NOT NULL AND created_at >= now() - interval '14 days' AND created_at < now() - interval '7 days') AS avg_sec_prev_week,
          (SELECT extract(epoch FROM avg(first_response_at - created_at))::float8 FROM tickets
             WHERE first_response_at IS NOT NULL AND category = 'Fraud') AS fraud_avg_sec,
          (SELECT round(100.0 * avg((first_response_at - created_at <= CASE priority
               WHEN 'Urgent' THEN interval '15 minutes' WHEN 'High' THEN interval '1 hour'
               WHEN 'Medium' THEN interval '4 hours' ELSE interval '8 hours' END)::int))::int
             FROM tickets WHERE first_response_at IS NOT NULL AND created_at >= now() - interval '30 days') AS sla_met,
          (SELECT round(100.0 * avg((rating >= 4)::int))::int FROM feedback WHERE created_at >= now() - interval '30 days') AS csat`,
      sql`
        SELECT t.ticket_ref, t.created_at, c.full_name AS customer_name
        FROM tickets t JOIN customers c ON c.id = t.customer_id
        WHERE t.category = 'Fraud' AND t.status <> 'Resolved'
        ORDER BY t.created_at DESC`,
      sql`
        SELECT ticket_ref, subject, priority FROM tickets WHERE status = 'Open'
        ORDER BY CASE priority WHEN 'Urgent' THEN 0 WHEN 'High' THEN 1 WHEN 'Medium' THEN 2 ELSE 3 END, created_at DESC
        LIMIT 4`,
    ]);

    const c = counts[0];
    const t = timing[0];
    const delta =
      t.avg_sec_week && t.avg_sec_prev_week ? Math.round(((t.avg_sec_week - t.avg_sec_prev_week) / t.avg_sec_prev_week) * 100) : null;

    return {
      open: c.open,
      pending: c.pending,
      resolvedToday: c.resolved_today,
      volume,
      weekTotals: {
        received: volume.reduce((s, d) => s + d.tickets, 0),
        resolved: volume.reduce((s, d) => s + d.resolved, 0),
      },
      firstResponseSec: Math.round(t.avg_sec ?? 0),
      firstResponseDelta: delta,
      fraudFirstResponseSec: Math.round(t.fraud_avg_sec ?? 0),
      slaMet: t.sla_met ?? 0,
      csat: t.csat ?? 0,
      closedWeek: c.resolved_week,
      weeklyTarget: WEEKLY_TARGET,
      closedVsTarget: Math.min(100, Math.round((c.resolved_week / WEEKLY_TARGET) * 100)),
      fraud: { count: fraud.length, latest: fraud.slice(0, 3).map((f) => ({ ref: f.ticket_ref, customerName: f.customer_name, createdAt: f.created_at })) },
      nextUp: nextUp.map((n) => ({ ref: n.ticket_ref, subject: n.subject, priority: n.priority })),
    };
  },
});
