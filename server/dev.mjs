// Local API server for development. Loads the SAME files in /api that Vercel deploys,
// mapping Vercel's file-based routes (e.g. api/tickets/[id].js → /api/tickets/:id)
// onto Express. Vite proxies /api/* here, so the browser talks to one origin.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';
import dotenv from 'dotenv';
import express from 'express';
import cookieParser from 'cookie-parser';
import { missingDatabaseHelp } from '../scripts/env-help.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const envPath = path.join(root, '.env');
const PORT = Number(process.env.API_PORT) || 3001;

// --- environment ---------------------------------------------------------
if (!fs.existsSync(envPath)) fs.writeFileSync(envPath, '# Local secrets — never commit this file\nDATABASE_URL=\nJWT_SECRET=\nGEMINI_API_KEY=\n');
dotenv.config({ path: envPath, quiet: true });

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  const secret = crypto.randomBytes(48).toString('base64url');
  let env = fs.readFileSync(envPath, 'utf8');
  env = /^JWT_SECRET=.*$/m.test(env) ? env.replace(/^JWT_SECRET=.*$/m, `JWT_SECRET=${secret}`) : `${env.trimEnd()}\nJWT_SECRET=${secret}\n`;
  fs.writeFileSync(envPath, env);
  process.env.JWT_SECRET = secret;
  console.log('  ✔ Generated a new JWT_SECRET and saved it to .env');
}
if (!process.env.DATABASE_URL) console.warn(missingDatabaseHelp);
if (!process.env.GEMINI_API_KEY) console.warn('  ⚠ GEMINI_API_KEY is not set — AI Suggested Reply will use sample replies.\n');

// --- discover /api routes -------------------------------------------------
function collect(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (entry.name.startsWith('_') || entry.name.startsWith('.')) return [];
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return collect(full);
    return /\.(m?js)$/.test(entry.name) ? [full] : [];
  });
}

const apiDir = path.join(root, 'api');
const routes = collect(apiDir)
  .map((file) => {
    let urlPath = '/' + path.relative(root, file).split(path.sep).join('/');
    urlPath = urlPath.replace(/\.m?js$/, '').replace(/\/index$/, '');
    const expressPath = urlPath.replace(/\[([^\]]+)\]/g, ':$1');
    return { file, urlPath, expressPath, dynamic: expressPath.includes(':') };
  })
  // Static routes first, like Vercel's filesystem precedence.
  .sort((a, b) => Number(a.dynamic) - Number(b.dynamic) || b.expressPath.length - a.expressPath.length);

// --- app ------------------------------------------------------------------
const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());

// Apply the /api rewrites from vercel.json so local URLs behave exactly as deployed.
const vercelConfig = JSON.parse(fs.readFileSync(path.join(root, 'vercel.json'), 'utf8'));
const apiRewrites = (vercelConfig.rewrites || []).filter((r) => r.source.startsWith('/api/') && !/[()*:]/.test(r.source));
app.use((req, _res, next) => {
  const hit = apiRewrites.find((r) => r.source === req.path);
  if (hit) req.url = hit.destination + req.url.slice(req.path.length);
  next();
});

// nodemon restarts this server when /api or /lib change, so modules can be loaded once.
for (const r of routes) {
  const load = import(pathToFileURL(r.file).href);
  app.all(r.expressPath, async (req, res) => {
    try {
      const mod = await load;
      // Vercel exposes dynamic segments on req.query.
      Object.defineProperty(req, 'query', { value: { ...req.query, ...req.params }, writable: true, configurable: true });
      await mod.default(req, res);
    } catch (err) {
      console.error(`[api] ${r.urlPath} crashed:`, err);
      if (!res.headersSent) res.status(500).json({ error: 'server_error', message: 'Something went wrong on our side. Please try again.' });
    }
  });
}

app.use('/api', (_req, res) => res.status(404).json({ error: 'not_found', message: 'That API route does not exist.' }));

// Malformed JSON bodies etc.
app.use((err, _req, res, _next) => {
  res.status(err.status || 400).json({ error: 'bad_request', message: 'The request could not be read. Please try again.' });
});

app.listen(PORT, () => {
  console.log(`  ✔ API ready on http://localhost:${PORT} (${routes.length} functions from /api)`);
});
