// npm run db:setup — creates the tables (db/schema.sql) and loads sample data (db/seed.sql).
// Safe to run again: schema uses IF NOT EXISTS and seed rows use fixed ids + ON CONFLICT DO NOTHING.
import 'dotenv/config';
import fs from 'node:fs';
import { Pool } from '@neondatabase/serverless';
import { missingDatabaseHelp } from './env-help.mjs';

if (!process.env.DATABASE_URL) {
  console.error(missingDatabaseHelp);
  process.exit(1);
}

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const read = (file) => fs.readFileSync(new URL(`../db/${file}`, import.meta.url), 'utf8');

try {
  process.stdout.write('Creating tables… ');
  await pool.query(read('schema.sql'));
  console.log('done');

  process.stdout.write('Loading sample data… ');
  await pool.query(read('seed.sql'));
  console.log('done\n');

  const tables = ['agents', 'customers', 'tickets', 'messages', 'articles', 'quick_replies', 'feedback', 'internal_notes', 'verification_logs', 'ai_suggestions'];
  const counts = {};
  for (const t of tables) {
    const { rows } = await pool.query(`SELECT count(*)::int AS n FROM ${t}`);
    counts[t] = rows[0].n;
  }
  console.table(counts);
} catch (err) {
  console.error('\nDatabase setup failed:', err.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
