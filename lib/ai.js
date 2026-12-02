// Server-only: generates suggested replies with Google Gemini.
// If GEMINI_API_KEY is not set, or Gemini fails, a category-based sample reply is
// returned instead (flagged with `fallback: true`) so agents are never blocked.

const MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

const SAMPLE_REPLIES = {
  Fraud: [
    "Thank you for flagging this so quickly, {name}. I've frozen your card so no further payments can go through and opened a fraud claim for the disputed transactions. You won't be held liable for payments you didn't authorise.",
    "I'm really sorry you're dealing with this, {name}. Your account is now protected and our fraud team is reviewing the activity. Please don't share any codes with anyone who contacts you claiming to be us.",
  ],
  Transfers: [
    "Thanks for your patience, {name}. I can see the transfer and it's held for a routine check with the receiving bank. I've asked for a priority review and will update you as soon as it's released.",
    "I've checked this for you, {name}. I've opened a trace with the receiving bank, which usually completes within 24 hours. If the payment can't be applied, the full amount will be returned automatically.",
  ],
  Cards: [
    "No problem, {name} — I've blocked your card so nobody can use it. A replacement will arrive in 3–5 working days, and a virtual card is ready in your app.",
    "I've looked into the decline, {name}. It was triggered by our automatic security check, and I've cleared it so your card will work normally again.",
  ],
  Loans: [
    "Hi {name}, I've sent your up-to-date repayment schedule to your secure in-app inbox. Let me know if you'd like to discuss an overpayment or early settlement.",
    "Great question, {name}. Early settlement is allowed with a small fee on the outstanding balance. I can request a settlement letter for you now if you'd like.",
  ],
  Account: [
    "Thanks {name}. I've submitted your request. For your security you'll receive a confirmation SMS, and the change will be live within 1 working day.",
    "I've reviewed your request, {name}. I've emailed you the form we need — once it's returned, we'll apply the change the same day.",
  ],
  'Online Banking': [
    "Sorry for the trouble, {name}. Please update the app to the latest version and sign in again — this fixes most login issues. If it continues, I can reset your device registration.",
    "I've checked our systems, {name}. I've switched your one-time codes to in-app push notifications, which are faster and more secure. Please try again now.",
  ],
};

function sampleReply({ category, firstName }, attempt) {
  const bank = SAMPLE_REPLIES[category] || SAMPLE_REPLIES.Account;
  return bank[attempt % bank.length].replaceAll('{name}', firstName);
}

function buildPrompt({ category, priority, verified, firstName, agentName, tone, transcript }) {
  const system = [
    'You are a customer service agent for Ecaakit Resolvo, a regulated retail bank. Write the next reply to the customer.',
    `Tone: ${tone}, calm and professional. Address the customer as ${firstName}. You are ${agentName}.`,
    'Rules: never ask for a PIN, password, full card number or one-time code. Do not invent balances, amounts or dates not in the conversation.',
    verified
      ? 'The customer HAS passed identity verification, so you may confirm actions on their account.'
      : 'The customer has NOT been verified yet: do not disclose account details or confirm account actions; if needed, explain that a quick identity check is required.',
    'Keep it under 90 words. Plain text only — no markdown, no greeting signature, no placeholders.',
  ].join('\n');

  const convo = transcript
    .map((m) => (m.sender_type === 'system' ? `[event] ${m.body}` : `${m.sender_type === 'agent' ? 'Agent' : 'Customer'}: ${m.body}`))
    .join('\n');

  return { system, user: `Ticket category: ${category} · Priority: ${priority}\n\nConversation so far:\n${convo}\n\nWrite the agent's next reply.` };
}

export async function generateReply(context, attempt = 0) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) {
    return { text: sampleReply(context, attempt), model: 'sample', fallback: true, notice: "Live AI isn't connected yet — here's a sample reply to start from." };
  }

  const { system, user } = buildPrompt(context);
  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: 'user', parts: [{ text: user }] }],
        generationConfig: { temperature: 0.6 + Math.min(attempt, 3) * 0.1, maxOutputTokens: 1024 },
      }),
      signal: AbortSignal.timeout(20000),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data?.error?.message || `Gemini responded with ${res.status}`);
    const text = (data.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('').trim();
    if (!text) throw new Error('Gemini returned an empty reply');
    return { text, model: MODEL, fallback: false };
  } catch (err) {
    console.error('[ai] Gemini request failed:', err.message);
    return { text: sampleReply(context, attempt), model: 'sample', fallback: true, notice: 'Live AI is busy right now — here’s a sample reply to start from.' };
  }
}
