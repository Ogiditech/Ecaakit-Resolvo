// Generates db/seed.sql — fictional sample data for Ecaakit Resolvo.
// Run: node db/generate-seed.mjs   (output is deterministic; seed.sql is committed)
//
// Every row uses a fixed id (md5 of a stable key) and ON CONFLICT DO NOTHING,
// so running seed.sql again never creates duplicates. Timestamps are relative
// to now() so charts always show the last 30 days.

import fs from 'node:fs';
import bcrypt from 'bcryptjs';

// ---------- deterministic randomness ----------
let state = 2026;
const rand = () => {
  state |= 0;
  state = (state + 0x6d2b79f5) | 0;
  let t = Math.imul(state ^ (state >>> 15), 1 | state);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const between = (min, max) => min + rand() * (max - min);
const int = (min, max) => Math.floor(between(min, max + 1));
const pick = (arr) => arr[Math.floor(rand() * arr.length)];
const digits = (n) => Array.from({ length: n }, () => int(0, 9)).join('');

const q = (s) => (s === null || s === undefined ? 'NULL' : `'${String(s).replaceAll("'", "''")}'`);
const id = (kind, key) => `md5('rsv:${kind}:${key}')::uuid`;
const ago = (seconds) => `now() - interval '${Math.max(0, Math.round(seconds))} seconds'`;
const MIN = 60;
const HOUR = 3600;
const DAY = 86400;

const out = [];
const emit = (s) => out.push(s);

// ---------- agents ----------
const SEED_AGENT_PASSWORD = 'Resolvo2026!';
const agentHash = bcrypt.hashSync(SEED_AGENT_PASSWORD, 10);
const agents = [
  { key: 'layla', name: 'Layla Haddad', email: 'layla.haddad@resolvo247.com', role: 'Supervisor', shift: 'Day', status: 'online' },
  { key: 'omar', name: 'Omar Al Mansoori', email: 'omar.almansoori@resolvo247.com', role: 'Agent', shift: 'Day', status: 'online' },
  { key: 'priya', name: 'Priya Nair', email: 'priya.nair@resolvo247.com', role: 'Agent', shift: 'Evening', status: 'away' },
  { key: 'yousef', name: 'Yousef Khalil', email: 'yousef.khalil@resolvo247.com', role: 'Agent', shift: 'Night', status: 'online' },
  { key: 'fatima', name: 'Fatima Al Zaabi', email: 'fatima.alzaabi@resolvo247.com', role: 'Admin', shift: 'Evening', status: 'online' },
];

emit('-- Agents (demo password for all seeded agents: ' + SEED_AGENT_PASSWORD + ')');
emit('INSERT INTO agents (id, email, password_hash, full_name, role, status, shift, created_at) VALUES');
emit(
  agents
    .map((a) => `  (${id('agent', a.key)}, ${q(a.email)}, ${q(agentHash)}, ${q(a.name)}, ${q(a.role)}, ${q(a.status)}, ${q(a.shift)}, ${ago(int(200, 900) * DAY)})`)
    .join(',\n') + '\nON CONFLICT DO NOTHING;\n',
);

// ---------- customers (fictional) ----------
const customerNames = [
  'Ahmed Al Hashimi', 'Mariam Al Suwaidi', 'Khalid Al Nuaimi', 'Noura Al Ketbi', 'Saeed Al Falasi',
  'Hessa Al Mazrouei', 'Rashid Al Shamsi', 'Aisha Al Marri', 'Hamdan Al Dhaheri', 'Shamma Al Qubaisi',
  'Majid Al Muhairi', 'Reem Al Hammadi', 'Sultan Al Kaabi', 'Latifa Al Mheiri', 'Obaid Al Romaithi',
  'Maitha Al Blooshi', 'Faisal Al Ali', 'Alia Al Jaberi', 'Tariq Rahman', 'Sara Fernandes',
  'Arjun Menon', 'Grace Thomas', 'Hassan Qureshi', 'Dana Yousef', 'Mohammed Saleh',
];
const customers = customerNames.map((name, i) => {
  const [first, ...rest] = name.toLowerCase().split(' ');
  const year = int(1965, 2002);
  const month = String(int(1, 12)).padStart(2, '0');
  const day = String(int(1, 28)).padStart(2, '0');
  return {
    key: `c${i + 1}`,
    name,
    first: name.split(' ')[0],
    email: `${first}.${rest.join('')}@example.com`,
    phone: `+971 5${pick(['0', '2', '5', '6'])} 555 ${digits(4)}`,
    account: `**** ${digits(4)}`,
    dob: `${year}-${month}-${day}`,
    card: digits(4),
    since: int(60, 3600) * DAY,
  };
});

emit('-- Customers (fictional people, fake contact details)');
emit('INSERT INTO customers (id, full_name, email, phone, masked_account, date_of_birth, card_last4, created_at) VALUES');
emit(
  customers
    .map((c) => `  (${id('customer', c.key)}, ${q(c.name)}, ${q(c.email)}, ${q(c.phone)}, ${q(c.account)}, ${q(c.dob)}, ${q(c.card)}, ${ago(c.since)})`)
    .join(',\n') + '\nON CONFLICT DO NOTHING;\n',
);

// ---------- conversation scenarios ----------
// c = customer, a = agent. {first} = customer first name, {agent} = agent first name.
const scenarios = [
  { category: 'Fraud', subject: 'Unrecognised card payments abroad — AED 4,200', priority: ['Urgent'], verify: true, lines: [
    ['c', "Hi, I just got three notifications for card payments in Istanbul. I'm in Dubai and I didn't make them!"],
    ['c', "It's around AED 4,200 in total. Please help, I'm really worried."],
    ['a', "Hi {first}, I'm {agent} and I'm here to help. Let's get this sorted right away."],
    ['a', 'Before I take any action on your card I need to quickly verify your identity. It takes under a minute.'],
    ['c', 'Okay, sure. Whatever you need.'],
    ['a', "Thank you — you're verified. I've frozen your card and raised a fraud claim for all three payments."],
    ['c', 'Thank you so much. Will I get the money back?'],
    ['a', "Yes — you're not liable for payments you didn't authorise. The refund should land within 48 hours."],
  ] },
  { category: 'Fraud', subject: 'Suspicious SMS asking for my PIN', priority: ['Urgent', 'High'], lines: [
    ['c', "I got a text from 'Ecaakit Resolvo Security' asking me to confirm my PIN through a link."],
    ['c', "I didn't click it, but my husband almost did on his phone."],
    ['a', 'Thank you for flagging this, {first}. Ecaakit Resolvo will never ask for your PIN, password or one-time codes by text.'],
    ['c', "So it's definitely fake?"],
    ['a', "Yes, it's a phishing attempt. I've reported the sender to our security team — please delete the message."],
    ['c', 'Done. Should I change my password just in case?'],
    ['a', "That's a good idea. You can do it in Settings → Security. Your account shows no unusual activity."],
    ['c', 'Great, thanks for the quick help.'],
  ] },
  { category: 'Fraud', subject: 'Account takeover attempt — new device login', priority: ['Urgent'], verify: true, lines: [
    ['c', "I got an alert that someone logged in from a new device in another country. That wasn't me."],
    ['c', "I haven't shared my password with anyone. Is my money safe?"],
    ['a', "I understand how worrying that is, {first}. I've signed out every device except yours as a precaution."],
    ['a', 'I just need to verify your identity before I reset your credentials.'],
    ['c', 'Okay, ready.'],
    ['a', 'All done — your password is reset, the unknown device is blocked and no money has moved.'],
    ['c', 'Phew. Thank you.'],
  ] },
  { category: 'Fraud', subject: "ATM withdrawals I didn't make — possible skimming", priority: ['Urgent', 'High'], verify: true, lines: [
    ['c', 'There are two cash withdrawals of AED 2,000 each from an ATM in Sharjah last night. My card is in my wallet.'],
    ['c', 'I think the ATM I used at the mall had something attached to it.'],
    ['a', "I'm sorry this happened, {first}. That does sound like skimming. Let's protect your account first."],
    ['a', "Once you're verified I'll block the card and open a dispute for both withdrawals."],
    ['c', 'Please do it quickly.'],
    ['a', "Your card is blocked and the dispute is open. A new card with a fresh number is on its way."],
    ['c', 'Thank you for acting so fast.'],
  ] },
  { category: 'Fraud', subject: 'Sent money to a fake investment manager', priority: ['High', 'Urgent'], lines: [
    ['c', "I transferred AED 15,000 to an 'investment manager' I met online and now he's blocked me."],
    ['c', 'Is there anything you can do? I feel so stupid.'],
    ['a', "Please don't blame yourself, {first} — these scams are very convincing. Let's act quickly."],
    ['a', "I'm escalating this to our fraud recovery team, who will contact the receiving bank today."],
    ['c', 'Thank you. How long does it take?'],
    ['a', "We'll have an update within 2 working days. I'll keep you posted."],
  ] },
  { category: 'Cards', subject: 'Lost my debit card on the metro', priority: ['High', 'Medium'], verify: true, lines: [
    ['c', "I think I left my debit card on the metro this morning. I can't find it anywhere."],
    ['a', "Sorry to hear that, {first}. Let's protect your account first — I'll verify you and then block the card."],
    ['c', 'Thank you, please go ahead.'],
    ['a', 'Your card is now blocked. A replacement will arrive in 3–5 working days, and a virtual card is ready in your app.'],
    ['c', 'Brilliant, that was fast!'],
  ] },
  { category: 'Cards', subject: 'Card declined at the supermarket', priority: ['Medium', 'Low'], lines: [
    ['c', 'My card was declined at the supermarket although I have enough balance.'],
    ['c', 'It was really embarrassing at the checkout.'],
    ['a', "I'm sorry about that, {first}. Let me check what happened."],
    ['a', "It was our automatic security check on an unusual purchase pattern. I've cleared it — your card will work normally now."],
    ['c', "Okay, I'll try again. Thanks."],
  ] },
  { category: 'Cards', subject: 'Chargeback for an undelivered online order', priority: ['Medium'], lines: [
    ['c', "I paid AED 1,850 for a sofa online six weeks ago and it never arrived. The shop isn't replying."],
    ['a', "That's frustrating, {first}. You can raise a chargeback for this. Do you have the order confirmation?"],
    ['c', "Yes, I'll email it over now."],
    ['a', "Got it, thank you. I've opened the dispute — the merchant has 30 days to respond."],
    ['c', 'Okay, thanks for explaining.'],
  ] },
  { category: 'Transfers', subject: 'International transfer stuck in "processing"', priority: ['High', 'Medium'], lines: [
    ['c', 'I sent AED 12,000 to my brother in India on Monday and it still says processing.'],
    ['c', 'He needs it for his rent. Can you check?'],
    ['a', "Thanks for your patience, {first}. I can see the transfer — it's held for a routine compliance check."],
    ['a', "I've asked for a priority review. It should complete within 4 working hours."],
    ['c', 'Okay, please let me know.'],
    ['a', "Good news — it's been released and should arrive today."],
    ['c', 'Received! Thank you.'],
  ] },
  { category: 'Transfers', subject: 'Failed transfer but money left my account', priority: ['High'], lines: [
    ['c', "The app said 'Transfer failed' but AED 3,500 has left my account."],
    ['c', "It was for my daughter's school fees. Please help today."],
    ['a', "I'm sorry for the worry, {first}. The failed transfer reserved the funds — they'll be released back within 2 hours."],
    ['c', 'Are you sure? I need to resend it.'],
    ['a', "Yes — I've added a note to make sure it happens. You'll get a notification as soon as it's back."],
    ['c', "It's back now. Thank you!"],
  ] },
  { category: 'Transfers', subject: 'Wrong beneficiary IBAN entered', priority: ['Medium', 'Low'], lines: [
    ['c', 'I made a mistake in the IBAN and sent AED 900 to the wrong person.'],
    ['a', "Don't worry, {first}. I'll open a recall request with the receiving bank."],
    ['c', 'Will I get it back?'],
    ['a', "In most cases, yes — once the recipient's bank confirms. It usually takes 5–10 working days."],
    ['c', 'Okay, thank you for your help.'],
  ] },
  { category: 'Loans', subject: 'Personal loan repayment schedule', priority: ['Low', 'Medium'], verify: true, lines: [
    ['c', 'Could you send me the remaining repayment schedule for my personal loan?'],
    ['a', "Of course, {first}. Once you're verified I'll share it securely in your app inbox."],
    ['c', 'Sure.'],
    ['a', 'Done — you have 18 payments remaining and your next payment is due on the 1st.'],
    ['c', 'Perfect, thank you.'],
  ] },
  { category: 'Loans', subject: 'Early settlement of my car loan', priority: ['Low'], lines: [
    ['c', "I'd like to settle my car loan early. What's the settlement amount?"],
    ['a', 'Great question, {first}. Early settlement is allowed with a 1% fee on the outstanding balance.'],
    ['c', 'Okay. Can you send me the exact figure?'],
    ['a', "I've requested a settlement letter. It's valid for 7 days and will be in your app shortly."],
    ['c', 'Received it, thanks.'],
  ] },
  { category: 'Account', subject: 'Update registered mobile number', priority: ['Medium', 'Low'], lines: [
    ['c', 'I changed my mobile number and need to update it on my account.'],
    ['a', "Happy to help, {first}. For your security, please re-verify with your Emirates ID in the app."],
    ['c', "Okay, I've uploaded it."],
    ['a', "Thanks — your new number is active. You'll get a confirmation SMS shortly."],
    ['c', 'Got the SMS. Thank you!'],
  ] },
  { category: 'Account', subject: 'Raise daily transfer limit for business payroll', priority: ['Medium', 'High'], lines: [
    ['c', "We need to raise our business account daily limit to AED 300,000 before Thursday's payroll."],
    ['a', "No problem, {first}. We'll need a signed mandate from an authorised signatory."],
    ['c', 'Can you send me the form?'],
    ['a', "I've emailed it to you. Once it's returned, we'll apply the new limit the same day."],
    ['c', 'Sent back just now.'],
  ] },
  { category: 'Online Banking', subject: "Can't log in to the mobile app", priority: ['Medium', 'High'], lines: [
    ['c', "The app keeps saying 'session expired' right after I enter my passcode."],
    ['a', 'Sorry for the trouble, {first}. Please update the app to the latest version and try again.'],
    ['c', 'Updated, but same problem.'],
    ['a', "Thanks for trying. I've reset your device registration — please log in again now."],
    ['c', 'It works now, thanks!'],
  ] },
  { category: 'Online Banking', subject: 'One-time passcodes not arriving', priority: ['High', 'Medium'], lines: [
    ['c', "I'm not receiving one-time passcodes by SMS, so I can't approve payments."],
    ['a', "I've checked our systems, {first}. There was a delay with our SMS provider."],
    ['a', "I've switched your codes to in-app push notifications, which are faster and more secure."],
    ['c', 'Let me try… yes, it worked.'],
  ] },
];

// ---------- tickets ----------
// 10 Open, 7 Pending, 5 Escalated, 18 Resolved = 40. First 7 slots are Fraud.
const statuses = [
  ...Array(10).fill('Open'),
  ...Array(7).fill('Pending'),
  ...Array(5).fill('Escalated'),
  ...Array(18).fill('Resolved'),
];
for (let i = statuses.length - 1; i > 0; i--) {
  const j = Math.floor(rand() * (i + 1));
  [statuses[i], statuses[j]] = [statuses[j], statuses[i]];
}
const fraudScenarios = scenarios.filter((s) => s.category === 'Fraud');
const otherScenarios = scenarios.filter((s) => s.category !== 'Fraud');
const channels = ['email', 'chat', 'phone', 'whatsapp'];
const firstResponseMinutes = { Urgent: [2, 12], High: [5, 45], Medium: [10, 150], Low: [20, 300] };

let resolvedToday = 0;
const tickets = statuses.map((status, i) => {
  const scenario = i < 7 ? fraudScenarios[i % fraudScenarios.length] : otherScenarios[(i * 7) % otherScenarios.length];
  const priority = pick(scenario.priority);
  const customer = customers[(i * 11 + int(0, 3)) % customers.length];
  const agent = status === 'Open' && i % 5 === 0 ? null : agents[int(0, agents.length - 1)];

  let createdAgo;
  if (status === 'Open') createdAgo = between(0.2, 30) * HOUR;
  else if (status === 'Pending') createdAgo = between(5, 120) * HOUR;
  else if (status === 'Escalated') createdAgo = between(2, 200) * HOUR;
  else if (resolvedToday < 3) {
    createdAgo = between(1.5, 3) * HOUR;
    resolvedToday++;
  } else createdAgo = between(8, 29 * 24) * HOUR;

  return { i, status, scenario, priority, customer, agent, channel: pick(channels), createdAgo };
});
tickets.sort((a, b) => b.createdAgo - a.createdAgo); // oldest first → lowest ref
tickets.forEach((t, n) => (t.ref = `RSV-${1001 + n}`));

const lastIndexOf = (lines, who) => lines.map((l) => l[0]).lastIndexOf(who);

const messageRows = [];
const ticketRows = [];
const noteRows = [];
const verifyRows = [];
const feedbackRows = [];

const comments = {
  5: [
    'Card frozen and refund promised within minutes. Felt genuinely looked after.',
    'Super quick and very polite. Problem solved in one chat.',
    'Explained everything clearly and made me feel safe. Thank you!',
    'Best banking support I have had. Fast and friendly.',
    'Sorted at 2am on a Friday — that is what 24/7 should mean.',
    'Blocked my lost card in under two minutes and I had a virtual card straight away.',
  ],
  4: ['Quick and polite. Took a little while for the final update.', 'Good help, the app fix worked first time.', 'Helpful agent, would have liked a call back.'],
  3: ['Got there in the end but I had to explain things twice.', 'Okay service, slower than I expected.', 'Resolved, but nobody told me when it was done.'],
  2: ['Long wait before anyone replied. The answer itself was fine.', 'Had to chase twice for an update.'],
  1: ['Still waiting on my money and no clear timeline.'],
};
const ratings = [...Array(16).fill(5), ...Array(6).fill(4), ...Array(4).fill(3), ...Array(3).fill(2), 1];
let feedbackCount = 0;

for (const t of tickets) {
  const { scenario, status, customer, agent } = t;
  const agentName = agent ? agent.name.split(' ')[0] : 'Layla';
  let lines = scenario.lines.slice(0, 8);

  // Cut the script so the conversation matches the ticket's status.
  if (status === 'Open') {
    const lastCustomer = lines.map((l, n) => (l[0] === 'c' && n >= 2 ? n : -1)).filter((n) => n >= 0);
    lines = lines.slice(0, (lastCustomer.length ? pick(lastCustomer.slice(0, 2)) : 2) + 1);
  } else if (status === 'Pending' || status === 'Escalated') {
    const agentIdx = lines.map((l, n) => (l[0] === 'a' && n >= 2 ? n : -1)).filter((n) => n >= 0);
    lines = lines.slice(0, pick(agentIdx.slice(0, 2)) + 1);
  }
  if (lines.length < 3) lines = scenario.lines.slice(0, 3);

  // Timeline: customer opens the ticket, agent's first response depends on priority.
  const [fMin, fMax] = firstResponseMinutes[t.priority];
  const offsets = [];
  let clock = 0;
  let firstAgentSeen = false;
  for (let n = 0; n < lines.length; n++) {
    if (n > 0) {
      if (lines[n][0] === 'a' && !firstAgentSeen) clock += between(fMin, fMax) * MIN;
      else clock += between(1, 25) * MIN;
    }
    if (lines[n][0] === 'a') firstAgentSeen = true;
    offsets.push(clock);
  }
  // Squeeze the conversation if it would run past "now".
  const room = Math.max(60, t.createdAgo - 90);
  const span = offsets[offsets.length - 1] || 1;
  const scale = span > room ? room / span : 1;
  const times = offsets.map((o) => t.createdAgo - o * scale);

  const firstAgentIdx = lines.findIndex((l) => l[0] === 'a');
  const firstResponseAgo = firstAgentIdx >= 0 ? times[firstAgentIdx] : null;
  const lastAgo = times[times.length - 1];
  const resolvedAgo = status === 'Resolved' ? Math.max(30, lastAgo - between(2, 40) * MIN) : null;
  const verified = status === 'Resolved' && !!scenario.verify;

  ticketRows.push(
    `  (${id('ticket', t.ref)}, ${q(t.ref)}, ${id('customer', customer.key)}, ${agent ? id('agent', agent.key) : 'NULL'}, ${q(scenario.subject)}, ${q(scenario.category)}, ${q(t.channel)}, ${q(status)}, ${q(t.priority)}, ${verified}, ${ago(t.createdAgo)}, ${firstResponseAgo === null ? 'NULL' : ago(firstResponseAgo)}, ${resolvedAgo === null ? 'NULL' : ago(resolvedAgo)})`,
  );

  const channelLabel = { email: 'email', chat: 'live chat', phone: 'phone call', whatsapp: 'WhatsApp' }[t.channel];
  const msgs = [{ type: 'system', body: `Conversation started via ${channelLabel}`, at: t.createdAgo + 30 }];
  lines.forEach(([who, text], n) => {
    const body = text.replaceAll('{first}', customer.first).replaceAll('{agent}', agentName);
    msgs.push({
      type: who === 'c' ? 'customer' : 'agent',
      body,
      at: times[n],
      ai: who === 'a' && rand() < 0.45,
      seen: who === 'a' ? !(n === lines.length - 1 && status === 'Pending' && rand() < 0.5) : true,
    });
  });
  if (verified && firstAgentIdx >= 0) {
    const vAt = times[firstAgentIdx] - 60;
    msgs.push({ type: 'system', body: `Identity verified by ${agent ? agent.name : 'Layla Haddad'} · DOB, card & OTP passed`, at: vAt });
    ['dob', 'card_last4', 'otp'].forEach((check, k) =>
      verifyRows.push(`  (${id('verify', `${t.ref}:${check}`)}, ${id('ticket', t.ref)}, ${agent ? id('agent', agent.key) : 'NULL'}, ${q(check)}, true, ${ago(vAt + (3 - k) * 20)})`),
    );
  }
  if (status === 'Escalated') msgs.push({ type: 'system', body: 'Escalated to Tier 2 · Fraud & Disputes team', at: lastAgo - 60 });
  if (status === 'Resolved') msgs.push({ type: 'system', body: `Ticket resolved by ${agent ? agent.name : 'Layla Haddad'}`, at: resolvedAgo });

  msgs.forEach((m, n) => {
    const isAgent = m.type === 'agent';
    messageRows.push(
      `  (${id('message', `${t.ref}:${n}`)}, ${id('ticket', t.ref)}, ${q(m.type)}, ${isAgent && agent ? id('agent', agent.key) : 'NULL'}, ${q(m.body)}, ${!!m.ai}, ${m.type === 'agent' ? m.seen : true}, ${ago(m.at)})`,
    );
  });

  if (scenario.category === 'Fraud') {
    noteRows.push(
      `  (${id('note', `${t.ref}:1`)}, ${id('ticket', t.ref)}, ${agent ? id('agent', agent.key) : 'NULL'}, ${q(
        pick([
          'Fraud engine: velocity rule triggered, risk score 92/100. Card auto-flagged.',
          'Customer sounded distressed — please keep updates frequent and simple.',
          'New device fingerprint and foreign IP within 2 minutes of password reset request.',
        ]),
      )}, ${ago(t.createdAgo - 5 * MIN)})`,
    );
  }

  // Feedback: every resolved ticket, plus a few post-contact surveys on others.
  if (feedbackCount < ratings.length && (status === 'Resolved' || (firstResponseAgo !== null && rand() < 0.6))) {
    const rating = ratings[feedbackCount];
    const sentiment = rating >= 4 ? 'positive' : rating === 3 ? 'neutral' : 'negative';
    const at = Math.max(10, (resolvedAgo ?? firstResponseAgo) - between(20, 120) * MIN);
    feedbackRows.push(`  (${id('feedback', `${t.ref}:${feedbackCount}`)}, ${id('ticket', t.ref)}, ${rating}, ${q(pick(comments[rating]))}, ${q(sentiment)}, ${ago(at)})`);
    feedbackCount++;
  }
}
// Top up feedback to 30 with extra surveys on resolved tickets if needed.
for (const t of tickets.filter((x) => x.status === 'Resolved')) {
  if (feedbackCount >= ratings.length) break;
  const rating = ratings[feedbackCount];
  const sentiment = rating >= 4 ? 'positive' : rating === 3 ? 'neutral' : 'negative';
  feedbackRows.push(`  (${id('feedback', `${t.ref}:${feedbackCount}`)}, ${id('ticket', t.ref)}, ${rating}, ${q(pick(comments[rating]))}, ${q(sentiment)}, ${ago(between(1, 25) * DAY)})`);
  feedbackCount++;
}

emit('-- Tickets');
emit('INSERT INTO tickets (id, ticket_ref, customer_id, assigned_agent_id, subject, category, channel, status, priority, is_verified, created_at, first_response_at, resolved_at) VALUES');
emit(ticketRows.join(',\n') + '\nON CONFLICT DO NOTHING;\n');

emit('-- Messages');
emit('INSERT INTO messages (id, ticket_id, sender_type, agent_id, body, is_ai_assisted, seen, created_at) VALUES');
emit(messageRows.join(',\n') + '\nON CONFLICT DO NOTHING;\n');

emit('-- Internal notes');
emit('INSERT INTO internal_notes (id, ticket_id, agent_id, body, created_at) VALUES');
emit(noteRows.join(',\n') + '\nON CONFLICT DO NOTHING;\n');

if (verifyRows.length) {
  emit('-- Verification logs');
  emit('INSERT INTO verification_logs (id, ticket_id, agent_id, check_type, passed, created_at) VALUES');
  emit(verifyRows.join(',\n') + '\nON CONFLICT DO NOTHING;\n');
}

emit('-- Feedback');
emit('INSERT INTO feedback (id, ticket_id, rating, comment, sentiment, created_at) VALUES');
emit(feedbackRows.join(',\n') + '\nON CONFLICT DO NOTHING;\n');

// ---------- knowledge base ----------
const articles = [
  ['How to block a lost or stolen card', 'Cards', 'Freeze the card first, then verify. In the agent console, open the customer, complete identity verification and choose Block card. The card is blocked instantly across all channels.\n\nOrder a replacement in the same flow. A virtual card is issued immediately so the customer can keep paying with Apple Pay or Google Pay.\n\nRemind the customer that recurring payments may need the new card number.'],
  ['Disputing a failed transfer', 'Transfers', 'When a transfer shows as failed but funds have left the account, the money is usually reserved, not lost. Check the transfer status in core banking.\n\nIf the reservation has not been released after 2 hours, raise a trace with the payments team and give the customer the reference.\n\nNever ask the customer to resend until the original funds are back.'],
  ['Recognising phishing messages', 'Fraud', 'Phishing messages create urgency, use spoofed sender names and push the customer to a link. Ecaakit Resolvo never asks for a PIN, full password or one-time code by SMS, email or phone.\n\nIf a customer has clicked a link or shared details, treat it as an account takeover: reset credentials, revoke sessions and review recent payees.\n\nReport the message to the security team with a screenshot.'],
  ['Handling an account takeover alert', 'Fraud', 'Act in this order: sign out all unknown devices, verify the customer, reset credentials, then review payees and recent transfers.\n\nIf money has moved, open a fraud case immediately and escalate to Tier 2. Keep the customer updated every few hours — reassurance matters as much as speed.'],
  ['Spotting card skimming at ATMs', 'Fraud', 'Skimming shows up as cash withdrawals the customer did not make while the card is still in their possession.\n\nBlock the card, open a dispute for each withdrawal and note the ATM location. Customers are not liable for skimmed transactions reported promptly.'],
  ['Explaining loan early settlement', 'Loans', 'Customers can settle personal and car loans early. A fee of 1% of the outstanding balance applies, capped by regulation.\n\nRequest a settlement letter from the lending system; it is valid for 7 days. Payments made after the letter is issued are deducted automatically.'],
  ['Sharing a loan repayment schedule', 'Loans', 'Generate the schedule from the lending system and send it through the secure in-app inbox, never by plain email.\n\nThe customer must be verified first because the schedule shows balances and dates.'],
  ['International transfer delays (SWIFT)', 'Transfers', 'International transfers can be held for compliance checks, cut-off times or intermediary bank processing.\n\nCheck the status, request a priority review if the transfer is time-critical, and set an expectation of 4 working hours for compliance holds.'],
  ['Recalling a payment sent to the wrong IBAN', 'Transfers', 'Open a recall request with the receiving bank. Recovery depends on the recipient bank and, in some cases, the recipient agreeing to return the funds.\n\nTypical timeline: 5–10 working days. Set clear expectations and record the case reference.'],
  ['Updating a registered mobile number', 'Account', 'Mobile changes are high-risk because one-time codes go to that number. Require Emirates ID re-verification in the app before the change.\n\nSend a confirmation SMS to both the old and the new number.'],
  ['Raising business account limits', 'Account', 'Limit increases on business accounts need a signed mandate from an authorised signatory. Email the form from the template library.\n\nOnce returned and checked, the limit can be applied the same working day.'],
  ['Closing an account', 'Account', 'Confirm the customer has no pending transactions, standing orders or linked loans. Transfer any remaining balance to an account in their name.\n\nSend written confirmation once the account is closed.'],
  ['Fixing "session expired" login loops', 'Online Banking', 'Ask the customer to update the app first. If the issue continues, reset the device registration from the console and ask them to sign in again.\n\nThis clears stale tokens without affecting saved payees.'],
  ['One-time passcodes not arriving', 'Online Banking', 'Check for SMS provider incidents first. Switching the customer to in-app push approvals is faster and more secure.\n\nConfirm the registered mobile number is correct before making changes.'],
  ['Raising a card chargeback', 'Cards', 'Customers can dispute card payments for goods not received, duplicate charges or cancelled services. The window is 120 days from the transaction.\n\nCollect the order confirmation and any messages with the merchant. The merchant then has 30 days to respond.'],
];
emit('-- Knowledge base articles');
emit('INSERT INTO articles (id, title, category, body, views, helpful_yes, helpful_no) VALUES');
emit(
  articles
    .map(([title, cat, body], n) => {
      const views = int(800, 24000);
      const yes = Math.round(views * between(0.05, 0.12));
      const no = Math.round(yes * between(0.03, 0.15));
      return `  (${id('article', n)}, ${q(title)}, ${q(cat)}, ${q(body)}, ${views}, ${yes}, ${no})`;
    })
    .join(',\n') + '\nON CONFLICT DO NOTHING;\n',
);

// ---------- quick replies ----------
const quickReplies = [
  ['Greeting', null, "Hi {name}, thanks for reaching out to Ecaakit Resolvo. I'm looking into this for you right now."],
  ['Verify identity', null, 'To keep your account safe, I need to verify your identity before making any changes. This takes less than a minute.'],
  ['Closing', null, 'Is there anything else I can help you with today? Have a lovely rest of your day!'],
  ['Card blocked', 'Cards', 'Your card is now blocked. A replacement will arrive in 3–5 working days, and a virtual card is ready in your app straight away.'],
  ['Decline cleared', 'Cards', "The decline was triggered by our automatic security check. I've cleared it, so your card will work normally again."],
  ['Transfer trace', 'Transfers', "I've opened a trace with the receiving bank. Most traces complete within 24 hours, and I'll update you as soon as we hear back."],
  ['Funds reserved', 'Transfers', "The failed transfer reserved your funds — they'll be released back to your available balance within 2 hours."],
  ['Phishing warning', 'Fraud', "Ecaakit Resolvo will never ask for your PIN, full password or one-time codes. Please don't click the link — I've reported it to our security team."],
  ['Fraud claim opened', 'Fraud', "I've frozen your card and opened a fraud claim. You won't be held liable for payments you didn't authorise."],
  ['Loan schedule sent', 'Loans', "I've sent your up-to-date repayment schedule to your secure in-app inbox."],
  ['Mandate form', 'Account', "I've emailed you the mandate form. Once an authorised signatory returns it, we'll apply the change the same day."],
  ['Update the app', 'Online Banking', 'Please update the app to the latest version and sign in again — this fixes most login issues.'],
];
emit('-- Quick replies');
emit('INSERT INTO quick_replies (id, title, category, body) VALUES');
emit(quickReplies.map(([title, cat, body], n) => `  (${id('quick', n)}, ${q(title)}, ${q(cat)}, ${q(body)})`).join(',\n') + '\nON CONFLICT DO NOTHING;\n');

const header = `-- Ecaakit Resolvo sample data — ALL FICTIONAL. Generated by db/generate-seed.mjs; do not edit by hand.
-- Safe to run repeatedly (fixed ids + ON CONFLICT DO NOTHING).

BEGIN;

`;
fs.writeFileSync(new URL('./seed.sql', import.meta.url), header + out.join('\n') + '\nCOMMIT;\n');
console.log(
  `seed.sql written: ${agents.length} agents, ${customers.length} customers, ${tickets.length} tickets, ${messageRows.length} messages, ${articles.length} articles, ${quickReplies.length} quick replies, ${feedbackRows.length} feedback`,
);
