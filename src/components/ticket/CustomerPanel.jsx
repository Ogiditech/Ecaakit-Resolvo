import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ShieldCheck, Eye, EyeOff, Mail, Phone, Wallet, Calendar, History, StickyNote, Plus, Loader2 } from 'lucide-react';
import Avatar from '../Avatar';
import { StatusBadge } from '../Badges';
import { timeAgo, colorFor } from '../../utils/format';

// Customer details arrive already masked from the server. "Reveal" asks the server for
// the full email/phone, which it only returns once the ticket is verified.
export default function CustomerPanel({ customer, verified, pastTickets, notes, onAddNote, onReveal, onMask, revealing }) {
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  const rows = [
    { icon: Mail, label: 'Email', value: customer.email },
    { icon: Phone, label: 'Mobile', value: customer.phone },
    { icon: Wallet, label: 'Account', value: customer.maskedAccount },
    { icon: Calendar, label: 'Customer since', value: customer.since },
  ];

  const submit = async (e) => {
    e.preventDefault();
    if (!note.trim()) return;
    setSaving(true);
    try {
      await onAddNote(note.trim());
      setNote('');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="glass p-4">
        <div className="flex items-center gap-3">
          <Avatar name={customer.name} color={colorFor(customer.name)} size={52} ring={verified} />
          <div className="min-w-0 flex-1">
            <p className="truncate font-bold">{customer.name}</p>
            <p className="text-xs text-muted">Customer since {customer.since}</p>
            {verified && (
              <motion.span
                initial={{ scale: 0.6, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-bold text-emerald-400 ring-1 ring-emerald-400/30"
              >
                <ShieldCheck size={12} /> Verified
              </motion.span>
            )}
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between">
          <p className="label">Details</p>
          <button
            onClick={customer.revealed ? onMask : onReveal}
            disabled={revealing}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-violet-400 hover:underline disabled:opacity-50"
          >
            {revealing ? <Loader2 size={12} className="animate-spin" /> : customer.revealed ? <EyeOff size={12} /> : <Eye size={12} />}
            {customer.revealed ? 'Mask' : 'Reveal 10s'}
          </button>
        </div>
        <dl className="mt-2 space-y-2">
          {rows.map(({ icon: Icon, label, value }) => (
            <div key={label} className="flex items-center gap-2.5 text-sm">
              <Icon size={14} className="shrink-0 text-muted" />
              <dt className="w-24 shrink-0 text-xs text-muted">{label}</dt>
              <dd className="truncate font-mono text-xs">{value}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="glass p-4">
        <p className="mb-3 flex items-center gap-2 text-sm font-bold">
          <History size={15} className="text-muted" /> Past tickets
        </p>
        {pastTickets.length ? (
          <ul className="space-y-2">
            {pastTickets.map((p) => (
              <li key={p.ref}>
                <Link to={`/app/inbox/${p.ref}`} className="flex items-center gap-2 rounded-lg bg-line/5 px-3 py-2 transition hover:bg-line/10">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-medium">{p.subject}</p>
                    <p className="text-[10px] text-muted">
                      {p.ref} · {timeAgo(p.createdAt)}
                    </p>
                  </div>
                  <StatusBadge status={p.status} />
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-xs text-muted">First time contacting us — make it a great one ✨</p>
        )}
      </div>

      <div className="glass p-4">
        <p className="mb-3 flex items-center gap-2 text-sm font-bold">
          <StickyNote size={15} className="text-amber-400" /> Internal notes
        </p>
        <ul className="space-y-2">
          {notes.map((n) => (
            <motion.li key={n.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="rounded-lg border-l-2 border-amber-400/60 bg-amber-500/5 px-3 py-2 text-xs">
              <p>{n.text}</p>
              <p className="mt-1 text-[10px] text-muted">
                {n.author} · {timeAgo(n.createdAt)}
              </p>
            </motion.li>
          ))}
          {!notes.length && <li className="text-xs text-muted">No notes yet. Only your team can see notes.</li>}
        </ul>
        <form onSubmit={submit} className="mt-3 flex gap-2">
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Add a private note…" className="input !py-2 text-xs" maxLength={2000} />
          <button className="btn-ghost !p-2" aria-label="Add note" disabled={saving || !note.trim()}>
            {saving ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}
          </button>
        </form>
      </div>
    </div>
  );
}
