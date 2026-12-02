// Small helpers so every /api function handles methods and errors the same way.
// Works with both Vercel's Node runtime and the local Express dev server.

export class HttpError extends Error {
  constructor(status, message, code) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

const NETWORK_CODES = new Set(['ENOTFOUND', 'ECONNREFUSED', 'ECONNRESET', 'ETIMEDOUT', 'EAI_AGAIN', 'UND_ERR_CONNECT_TIMEOUT', 'UND_ERR_SOCKET']);

function isDatabaseUnreachable(err) {
  const code = err?.cause?.code || err?.code;
  if (NETWORK_CODES.has(code)) return true;
  if (/fetch failed|Error connecting to database|getaddrinfo|socket hang up/i.test(err?.message || '')) return true;
  // Neon errors without a SQLSTATE code come from the transport layer, not the query.
  return err?.name === 'NeonDbError' && !err.code;
}

/**
 * route({ GET: fn, POST: fn }) → Vercel-style handler.
 * Each method fn receives (req, res) and returns data to send as JSON.
 */
export function route(methods) {
  return async function handler(req, res) {
    const fn = methods[req.method];
    if (!fn) {
      res.setHeader('Allow', Object.keys(methods).join(', '));
      return res.status(405).json({ error: 'method_not_allowed', message: `Use ${Object.keys(methods).join(' or ')}.` });
    }
    try {
      const data = await fn(req, res);
      if (!res.headersSent) res.status(200).json(data ?? { ok: true });
    } catch (err) {
      if (res.headersSent) return;
      if (err instanceof HttpError) {
        return res.status(err.status).json({ error: err.code || 'error', message: err.message });
      }
      if (err?.code === 'DB_NOT_CONFIGURED') {
        return res.status(503).json({
          error: 'database_not_configured',
          message: 'The database is not set up yet. Add DATABASE_URL to your .env file and restart the server.',
        });
      }
      if (isDatabaseUnreachable(err)) {
        console.error('[api] database unreachable:', err.message);
        return res.status(503).json({
          error: 'database_unreachable',
          message: "We can't reach the database right now. Check your internet connection and try again in a moment.",
        });
      }
      console.error(`[api] ${req.method} ${req.url} failed:`, err);
      return res.status(500).json({ error: 'server_error', message: 'Something went wrong on our side. Please try again.' });
    }
  };
}

export const body = (req) => (req.body && typeof req.body === 'object' ? req.body : {});

export function oneOf(value, allowed, field) {
  if (!allowed.includes(value)) throw new HttpError(400, `${field} must be one of: ${allowed.join(', ')}.`, 'invalid_input');
  return value;
}

export function text(value, field, { min = 1, max = 4000 } = {}) {
  const v = typeof value === 'string' ? value.trim() : '';
  if (v.length < min) throw new HttpError(400, `${field} is required.`, 'invalid_input');
  if (v.length > max) throw new HttpError(400, `${field} is too long (max ${max} characters).`, 'invalid_input');
  return v;
}

export const isUuid = (v) => typeof v === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);

export const CATEGORIES =['Cards', 'Transfers', 'Loans', 'Fraud', 'Account', 'Online Banking'];
export const STATUSES = ['Open', 'Pending', 'Resolved', 'Escalated'];
export const PRIORITIES = ['Low', 'Medium', 'High', 'Urgent'];
export const ROLES = ['Agent', 'Supervisor', 'Admin'];
export const SHIFTS = ['Day', 'Evening', 'Night'];
