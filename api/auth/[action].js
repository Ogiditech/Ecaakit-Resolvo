// /api/auth/signup · /api/auth/login · /api/auth/logout · /api/auth/me
// /api/auth/profile (also served at /api/profile via a rewrite in vercel.json)
// One function handles all auth routes to stay within Vercel's Hobby function limit.
import bcrypt from 'bcryptjs';
import { getSql } from '../../lib/db.js';
import { route, body, text, oneOf, HttpError, ROLES, SHIFTS } from '../../lib/http.js';
import { startSession, endSession, currentAgent, requireAgent, publicAgent } from '../../lib/auth.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function signup(req, res) {
  const b = body(req);
  const fullName = text(b.fullName, 'Full name', { max: 80 });
  const email = text(b.email, 'Email', { max: 120 }).toLowerCase();
  if (!EMAIL_RE.test(email)) throw new HttpError(400, 'Please enter a valid email address.', 'invalid_input');
  const password = typeof b.password === 'string' ? b.password : '';
  if (password.length < 8) throw new HttpError(400, 'Password must be at least 8 characters.', 'invalid_input');
  const role = oneOf(b.role, ROLES, 'Role');
  const shift = oneOf(b.shift, SHIFTS, 'Shift');

  const hash = await bcrypt.hash(password, 10);
  const sql = getSql();
  try {
    const [agent] = await sql`
      INSERT INTO agents (email, password_hash, full_name, role, shift)
      VALUES (${email}, ${hash}, ${fullName}, ${role}, ${shift})
      RETURNING id, email, full_name, role, status, shift, created_at`;
    await startSession(res, agent);
    return { agent: publicAgent(agent) };
  } catch (err) {
    if (err.code === '23505') throw new HttpError(409, 'An account with this email already exists. Try logging in instead.', 'email_taken');
    throw err;
  }
}

async function login(req, res) {
  const b = body(req);
  const email = String(b.email || '').trim().toLowerCase();
  const password = typeof b.password === 'string' ? b.password : '';
  const sql = getSql();
  const [row] = await sql`SELECT * FROM agents WHERE email = ${email}`;
  // Same message whether the email or the password is wrong.
  if (!row || !(await bcrypt.compare(password, row.password_hash))) {
    throw new HttpError(401, 'That email and password combination is not right. Please try again.', 'invalid_credentials');
  }
  const [agent] = await sql`
    UPDATE agents SET status = 'online' WHERE id = ${row.id}
    RETURNING id, email, full_name, role, status, shift, created_at`;
  await startSession(res, agent);
  return { agent: publicAgent(agent) };
}

async function profile(agent) {
  const sql = getSql();
  const [stats] = await sql`
    SELECT
      (SELECT count(*)::int FROM tickets WHERE assigned_agent_id = ${agent.id} AND status = 'Resolved') AS resolved,
      (SELECT count(*)::int FROM tickets WHERE assigned_agent_id = ${agent.id} AND status = 'Resolved' AND category = 'Fraud') AS fraud_resolved,
      (SELECT round(avg(f.rating), 1)::float8 FROM feedback f JOIN tickets t ON t.id = f.ticket_id WHERE t.assigned_agent_id = ${agent.id}) AS csat,
      (SELECT count(*)::int FROM messages WHERE agent_id = ${agent.id} AND is_ai_assisted) AS ai_replies,
      (SELECT count(DISTINCT created_at::date)::int FROM messages WHERE agent_id = ${agent.id}) AS active_days,
      (SELECT extract(epoch FROM avg(first_response_at - created_at))::float8 / 60
         FROM tickets WHERE assigned_agent_id = ${agent.id} AND first_response_at IS NOT NULL) AS avg_first_response_min,
      (SELECT count(*)::int FROM tickets WHERE assigned_agent_id = ${agent.id} AND first_response_at IS NOT NULL) AS responded`;
  const ratings = await sql`
    SELECT f.rating FROM feedback f JOIN tickets t ON t.id = f.ticket_id
    WHERE t.assigned_agent_id = ${agent.id} ORDER BY f.created_at DESC LIMIT 50`;
  let streak = 0;
  for (const r of ratings) {
    if (r.rating !== 5) break;
    streak++;
  }

  const pct = (v, goal) => Math.min(100, Math.round((v / goal) * 100));
  const fast = stats.responded >= 10 && stats.avg_first_response_min !== null && stats.avg_first_response_min < 5;
  const achievements = [
    { id: 'a1', title: '100 Tickets Resolved', desc: `${stats.resolved} of 100 tickets closed`, icon: 'check', progress: pct(stats.resolved, 100) },
    { id: 'a2', title: '5-Star Streak', desc: '5 five-star ratings in a row', icon: 'star', progress: pct(streak, 5) },
    { id: 'a3', title: 'Fraud Fighter', desc: `${stats.fraud_resolved} of 5 fraud cases resolved`, icon: 'shield', progress: pct(stats.fraud_resolved, 5) },
    { id: 'a4', title: 'Night Owl', desc: '20 active days on the night shift', icon: 'moon', progress: agent.shift === 'Night' ? pct(stats.active_days, 20) : 0 },
    { id: 'a5', title: 'Speed Demon', desc: 'Avg first response under 5 min (10+ tickets)', icon: 'zap', progress: fast ? 100 : pct(stats.responded, 10) * 0.9 },
    { id: 'a6', title: 'AI Co-pilot', desc: `${stats.ai_replies} of 50 AI-assisted replies`, icon: 'sparkles', progress: pct(stats.ai_replies, 50) },
  ].map((a) => ({ ...a, progress: Math.round(a.progress), earned: a.progress >= 100 }));

  return {
    agent: publicAgent(agent),
    stats: { resolved: stats.resolved, csat: stats.csat ?? 0, streak },
    achievements,
  };
}

export default route({
  GET: async (req) => {
    const action = req.query.action;
    if (action === 'me') {
      const agent = await currentAgent(req);
      return { agent: agent ? publicAgent(agent) : null };
    }
    if (action === 'profile') return profile(await requireAgent(req));
    throw new HttpError(404, 'Not found', 'not_found');
  },
  POST: async (req, res) => {
    const action = req.query.action;
    if (action === 'signup') return signup(req, res);
    if (action === 'login') return login(req, res);
    if (action === 'logout') {
      const agent = await currentAgent(req).catch(() => null);
      if (agent) await getSql()`UPDATE agents SET status = 'away' WHERE id = ${agent.id}`;
      endSession(res);
      return { ok: true };
    }
    throw new HttpError(404, 'Not found', 'not_found');
  },
  PATCH: async (req) => {
    if (req.query.action !== 'profile') throw new HttpError(404, 'Not found', 'not_found');
    const agent = await requireAgent(req);
    const b = body(req);
    // Only touch the fields that were sent, so two quick changes can't overwrite each other.
    const status = b.status === undefined ? null : oneOf(b.status, ['online', 'away'], 'Status');
    const shift = b.shift === undefined ? null : oneOf(b.shift, SHIFTS, 'Shift');
    const [updated] = await getSql()`
      UPDATE agents SET status = coalesce(${status}, status), shift = coalesce(${shift}, shift) WHERE id = ${agent.id}
      RETURNING id, email, full_name, role, status, shift, created_at`;
    return { agent: publicAgent(updated) };
  },
});
