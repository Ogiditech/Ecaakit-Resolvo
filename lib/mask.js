// Masking happens on the server so full customer details never reach the browser.

export function maskEmail(email) {
  const [user, domain] = String(email).split('@');
  if (!domain) return '••••';
  return `${user[0]}${'•'.repeat(Math.max(3, user.length - 2))}${user.slice(-1)}@${domain}`;
}

export function maskPhone(phone) {
  return String(phone).replace(/\d(?=(?:\D*\d){3})/g, '•');
}

export function phoneTail(phone) {
  return String(phone).replace(/\D/g, '').slice(-3);
}
