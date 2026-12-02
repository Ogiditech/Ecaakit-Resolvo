export const missingDatabaseHelp = `
  ✖ DATABASE_URL is missing from your .env file.

  Where to copy it from:
    1. Open https://console.neon.tech and sign in (the free plan is fine).
    2. Open your project (or click "New Project" to create one).
    3. Click the "Connect" button at the top of the project dashboard.
    4. Keep branch "main", database "neondb", and turn "Connection pooling" ON.
    5. Click "Show password", then copy the connection string that starts with
       postgresql:// and ends with ?sslmode=require
    6. Paste it into .env as:  DATABASE_URL=postgresql://...

  Then run this command again.
`;
