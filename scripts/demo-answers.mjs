// npm run db:demo-answers -- RSV-1040
// Terminal-only helper for testing identity verification with the FICTIONAL seed customers.
// Plays the role of "the customer on the phone": prints their date of birth and card digits.
// These values are never sent to the browser.
import 'dotenv/config';
import { neon } from '@neondatabase/serverless';

const ref = process.argv[2];
if (!ref) {
  console.log('Usage: npm run db:demo-answers -- RSV-1001');
  process.exit(1);
}
const sql = neon(process.env.DATABASE_URL);
const [row] = await sql`
  SELECT t.ticket_ref, c.full_name, to_char(c.date_of_birth, 'DD/MM/YYYY') AS dob, c.card_last4
  FROM tickets t JOIN customers c ON c.id = t.customer_id WHERE t.ticket_ref = ${ref.toUpperCase()}`;
if (!row) {
  console.log(`No ticket ${ref}`);
  process.exit(1);
}
console.log(`\n  ${row.ticket_ref} · ${row.full_name}\n  Date of birth: ${row.dob}\n  Card last 4:   ${row.card_last4}\n  OTP:           click "Send OTP" in the app — the code appears in the npm run dev terminal\n`);
