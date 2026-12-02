// npm run db:claim — prints a link to move the no-signup Neon database into your own
// (free) Neon account so it doesn't expire. Each link works for 15 minutes; run again for a new one.
import 'dotenv/config';

const { NEON_PROJECT_ID: projectId, NEON_CLAIM_ASSERTION: assertion } = process.env;
if (!projectId || !assertion) {
  console.log('This database was not created with the no-signup flow, so there is nothing to claim.');
  process.exit(0);
}

const BASE = 'https://claimable.neon.tech';
const tokenRes = await fetch(`${BASE}/v1/oauth2/token`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion, resource: `${BASE}/` }),
});
if (!tokenRes.ok) {
  console.error('Could not get a claim token (the database may have expired or already been claimed):', tokenRes.status, await tokenRes.text());
  process.exit(1);
}
const { access_token } = await tokenRes.json();
const claimRes = await fetch(`${BASE}/v1/projects/${projectId}/claim`, { method: 'POST', headers: { Authorization: `Bearer ${access_token}` } });
const claim = await claimRes.json().catch(() => ({}));
if (!claimRes.ok) {
  console.error('Could not create a claim link:', claimRes.status, JSON.stringify(claim));
  process.exit(1);
}
console.log(`\n  Open this link within 15 minutes and sign in to Neon to keep your database:\n\n  ${claim.verification_uri_complete}\n`);
