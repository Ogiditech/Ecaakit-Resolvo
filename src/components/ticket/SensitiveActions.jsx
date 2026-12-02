import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Lock, CreditCard, Undo2, Landmark, Unlock, Loader2 } from 'lucide-react';

const actions = [
  { key: 'block', label: 'Block card', icon: CreditCard, tint: 'text-rose-400' },
  { key: 'reverse', label: 'Reverse transfer', icon: Undo2, tint: 'text-amber-400' },
  { key: 'loan', label: 'Loan details', icon: Landmark, tint: 'text-sky-400' },
];

// The server re-checks verification for every action; the lock here is only the visual state.
export default function SensitiveActions({ verified, onLocked, onAction }) {
  const [busy, setBusy] = useState(null);
  const [done, setDone] = useState({});
  const [loan, setLoan] = useState(null);

  const handle = async (key) => {
    if (!verified) return onLocked();
    if (key === 'loan' && loan) return setLoan(null);
    setBusy(key);
    try {
      const res = await onAction(key);
      if (key === 'loan') setLoan(res.loan);
      else setDone((d) => ({ ...d, [key]: true }));
    } catch {
      /* parent shows the toast */
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="glass p-4">
      <div className="mb-3 flex items-center justify-between">
        <p className="text-sm font-bold">Sensitive actions</p>
        <span className={`inline-flex items-center gap-1 text-[11px] font-semibold ${verified ? 'text-emerald-400' : 'text-muted'}`}>
          {verified ? <Unlock size={12} /> : <Lock size={12} />}
          {verified ? 'Unlocked' : 'Locked'}
        </span>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {actions.map(({ key, label, icon: Icon, tint }) => {
          const isDone = done[key];
          return (
            <button
              key={key}
              onClick={() => handle(key)}
              disabled={isDone || busy === key}
              className={`relative flex flex-col items-center gap-1.5 rounded-xl border p-3 text-center text-[11px] font-semibold transition ${
                verified ? 'border-line/15 hover:-translate-y-0.5 hover:border-violet-400/40 hover:bg-violet-500/5' : 'cursor-not-allowed border-line/10 opacity-60'
              } ${isDone ? '!border-emerald-400/30 !opacity-100' : ''}`}
              title={verified ? label : 'Verify the customer to unlock'}
            >
              {!verified && <Lock size={11} className="absolute right-2 top-2 text-muted" />}
              {busy === key ? <Loader2 size={18} className="animate-spin text-muted" /> : <Icon size={18} className={isDone ? 'text-emerald-400' : verified ? tint : 'text-muted'} />}
              {isDone ? (key === 'block' ? 'Card blocked' : 'Reversed') : label}
            </button>
          );
        })}
      </div>
      <AnimatePresence>
        {loan && verified && (
          <motion.dl
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="mt-3 grid grid-cols-2 gap-2 overflow-hidden text-xs"
          >
            {[
              ['Product', loan.product],
              ['Outstanding', loan.outstanding],
              ['Monthly', loan.monthly],
              ['Next due', loan.nextDue],
              ['APR', loan.apr],
              ['Remaining', loan.remaining],
            ].map(([k, v]) => (
              <div key={k} className="rounded-lg bg-line/5 px-3 py-2">
                <dt className="text-muted">{k}</dt>
                <dd className="font-semibold">{v}</dd>
              </div>
            ))}
          </motion.dl>
        )}
      </AnimatePresence>
    </div>
  );
}
