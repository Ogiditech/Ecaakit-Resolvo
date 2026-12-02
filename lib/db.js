// Server-only database access. Never import this from /src.
import { neon } from '@neondatabase/serverless';

let sqlClient;

export function getSql() {
  if (!process.env.DATABASE_URL) {
    const err = new Error('DATABASE_URL is not set');
    err.code = 'DB_NOT_CONFIGURED';
    throw err;
  }
  sqlClient ??= neon(process.env.DATABASE_URL);
  return sqlClient;
}
