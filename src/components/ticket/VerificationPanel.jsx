import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle, ShieldCheck, Calendar, CreditCard, Smartphone, Send, Loader2, Terminal } from 'lucide-react';
import { api } from '../../lib/api';

const checks = [
  { key: 'dob', label: 'Date of birth', icon: Calendar, type: 'date', placeholder: '' },
  { key: 'card_last4', label: 'Last 4 digits of card', icon: CreditCard, type: 'text', placeholder: 'e.g. 1234', maxLength: 4 },
  { key: 'otp', label: 'Registered mobile OTP', icon: Smartphone, type: 'text', placeholder: '6-digit code', maxLength: 6 },
];

// Answers are checked by /api/verify on the server — the browser never knows the right values.
export default function VerificationPanel({ ticketRef, phone, passed, verified, onVerified, onError, highlight }) {
  const [values, setValues] = useState({ dob: '', card_last4: '', otp: '' });
  const [passedLocal, setPassedLocal] = useState(() => new Set(passed));
  const [otpSent, setOtpSent] = useState(false);
  const [busy, setBusy] = useState(null);

  const done = verified ? new Set(checks.map((c) => c.key)) : passedLocal;
  const doneCount = done.size;

  const runCheck = async (key) => {
    setBusy(key);
    try {
      const res = await api('/verify', { method: 'POST', body: { ticketId: ticketRef, action: 'check', checkType: key, value: values[key] } });
      setPassedLocal(new Set(res.checks));
      if (!res.passed) {
        const label = checks.find((c) => c.key === key).label;
        onError(`${label} doesn't match our records. Please ask the customer to try again${res.attemptsLeft !== undefined ? ` (${res.attemptsLeft} attempts left)` : ''}.`);
        setValues((v) => ({ ...v, [key]: '' }));
      }
      if (res.verified) onVerified();
    } catch (err) {
      onError(err.message);
    } finally {
      setBusy(null);
    }
  };

  const sendOtp = async () => {
    setBusy('send');
    try {
      await api('/verify', { method: 'POST', body: { ticketId: ticketRef, action: 'send_otp' } });
      setOtpSent(true);
    } catch (err) {
      onError(err.message);
    } finally {
      setBusy(null);
    }
  };

  return (
    <motion.div
      id="verify-panel"
      animate={highlight ? { scale: [1, 1.02, 1], boxShadow: ['0 0 0 0 rgba(139,92,246,0)', '0 0 0 4px rgba(139,92,246,.45)', '0 0 0 0 rgba(139,92,246,0)'] } : {}}
      transition={{ duration: 0.9 }}
      className={`glass overflow-hidden p-0 ${verified ? '!border-emerald-400/35' : ''}`}
    >
      <div className={`flex items-center gap-3 px-4 py-3 ${verified ? 'bg-emerald-500/10' : 'bg-violet-500/10'}`}>
        <ShieldCheck size={18} className={verified ? 'text-emerald-400' : 'text-violet-400'} />
        <div className="flex-1">
          <p className="text-sm font-bold">{verified ? 'Identity verified' : 'Verify customer identity'}</p>
          <p className="text-[11px] text-muted">{verified ? 'Sensitive actions unlocked for this ticket' : 'Required before sensitive actions'}</p>
        </div>
        <span className="font-display text-sm font-bold">{doneCount}/3</span>
      </div>
      <div className="h-1 bg-line/10">
        <motion.div
          className="h-full bg-gradient-to-r from-violet-500 to-emerald-400"
          animate={{ width: `${(doneCount / 3) * 100}%` }}
          transition={{ type: 'spring', stiffness: 120, damping: 20 }}
        />
      </div>

      <div className="space-y-3 p-4">
        {checks.map(({ key, label, icon: Icon, type, placeholder, maxLength }) => {
          const ok = done.has(key);
          const isOtp = key === 'otp';
          return (
            <div key={key} className={`rounded-xl border p-3 transition-colors ${ok ? 'border-emerald-400/30 bg-emerald-500/5' : 'border-line/10'}`}>
              <div className="flex items-center gap-2 text-xs font-semibold">
                <Icon size={14} className="text-muted" />
                <span className="flex-1">{label}</span>
                <AnimatePresence>
                  {ok && (
                    <motion.span initial={{ scale: 0, rotate: -90 }} animate={{ scale: 1, rotate: 0 }} className="text-emerald-400">
                      <CheckCircle size={18} />
                    </motion.span>
                  )}
                </AnimatePresence>
              </div>
              {!ok && (
                <div className="mt-2">
                  {isOtp && !otpSent ? (
                    <button onClick={sendOtp} className="btn-ghost w-full !py-2 text-xs" disabled={busy === 'send'}>
                      {busy === 'send' ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                      Send OTP to {phone}
                    </button>
                  ) : (
                    <div className="flex gap-2">
                      <input
                        type={type}
                        inputMode={type === 'text' ? 'numeric' : undefined}
                        maxLength={maxLength}
                        placeholder={placeholder}
                        value={values[key]}
                        onChange={(e) => setValues((v) => ({ ...v, [key]: e.target.value }))}
                        onKeyDown={(e) => e.key === 'Enter' && values[key] && runCheck(key)}
                        className="input !py-2 text-xs"
                        aria-label={label}
                      />
                      <button onClick={() => runCheck(key)} disabled={!values[key] || busy === key} className="btn-primary !px-3 !py-2 text-xs">
                        {busy === key ? <Loader2 size={14} className="animate-spin" /> : 'Check'}
                      </button>
                    </div>
                  )}
                  {isOtp && otpSent && (
                    <p className="mt-1.5 text-[11px] text-muted">
                      Code sent ·{' '}
                      <button onClick={sendOtp} className="text-violet-400 hover:underline">
                        resend
                      </button>{' '}
                      · ask the customer to read it back
                    </p>
                  )}
                </div>
              )}
            </div>
          );
        })}

        {!verified && import.meta.env.DEV && (
          <p className="flex gap-2 rounded-lg bg-line/5 px-3 py-2 text-[11px] leading-relaxed text-muted">
            <Terminal size={13} className="mt-0.5 shrink-0" />
            <span>
              <span className="font-semibold text-ink">Testing locally?</span> Run <code className="text-violet-300">npm run db:demo-answers -- {ticketRef}</code>. The OTP
              appears in the <code className="text-violet-300">npm run dev</code> terminal.
            </span>
          </p>
        )}
      </div>
    </motion.div>
  );
}
