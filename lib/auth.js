// Session handling: a signed JWT stored in an httpOnly cookie.
import { SignJWT, jwtVerify } from 'jose';
import { getSql } from './db.js';
import { HttpError } from './http.js';

const COOKIE = 'resolvo_session';
const MAX_AGE = 60 * 60 * 24 * 7; // 7 days

function secretKey() {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) throw new Error('JWT_SECRET is missing or too short (needs 32+ characters).');
  return new TextEncoder().encode(secret);
}

function cookie(value, maxAge) {
  const secure = process.env.VERCEL || process.env.NODE_ENV === 'production';
  return [`${COOKIE}=${value}`, 'Path=/', 'HttpOnly', 'SameSite=Lax', `Max-Age=${maxAge}`, secure && 'Secure'].filter(Boolean).join('; ');
}

function readCookie(req) {
  if (req.cookies?.[COOKIE]) return req.cookies[COOKIE];
  const header = req.headers?.cookie || '';
  const match = header.split(/;\s*/).find((c) => c.startsWith(`${COOKIE}=`));
  return match ? decodeURIComponent(match.slice(COOKIE.length + 1)) : null;
}

export async function startSession(res, agent) {
  const token = await new SignJWT({ role: agent.role })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(agent.id)
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE}s`)
    .sign(secretKey());
  res.setHeader('Set-Cookie', cookie(token, MAX_AGE));
}

export function endSession(res) {
  res.setHeader('Set-Cookie', cookie('', 0));
}

/** Returns the logged-in agent from the database, or null. */
export async function currentAgent(req) {
  const token = readCookie(req);
  if (!token) return null;
  let payload;
  try {
    ({ payload } = await jwtVerify(token, secretKey(), { algorithms: ['HS256'] }));
  } catch {
    return null;
  }
  const sql = getSql();
  const [agent] = await sql`
    SELECT id, email, full_name, role, status, shift, created_at FROM agents WHERE id = ${payload.sub}`;
  return agent || null;
}

/** Throws 401 unless an agent is logged in. */
export async function requireAgent(req) {
  const agent = await currentAgent(req);
  if (!agent) throw new HttpError(401, 'Please log in to continue.', 'unauthorized');
  return agent;
}

export const publicAgent = (a) => ({
  id: a.id,
  email: a.email,
  fullName: a.full_name,
  role: a.role,
  status: a.status,
  shift: a.shift,
  createdAt: a.created_at,
});
