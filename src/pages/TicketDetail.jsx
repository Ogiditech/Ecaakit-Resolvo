import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import {
  ArrowLeft,
  Send,
  CheckCircle,
  ArrowUpRight,
  UserPlus,
  ShieldAlert,
  ShieldCheck,
  SearchX,
  MessageCircle,
  User,
  Zap,
  Loader2,
} from 'lucide-react';
import ChatThread from '../components/ticket/ChatThread';
import VerificationPanel from '../components/ticket/VerificationPanel';
import SensitiveActions from '../components/ticket/SensitiveActions';
import AISuggestion from '../components/ticket/AISuggestion';
import CustomerPanel from '../components/ticket/CustomerPanel';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import { Bone, CardSkeleton } from '../components/Skeleton';
import Avatar from '../components/Avatar';
import { PriorityBadge, StatusBadge, CategoryTag, ChannelTag } from '../components/Badges';
import { useApp } from '../context/AppContext';
import { useApi } from '../lib/useApi';
import { api } from '../lib/api';
import { colorFor } from '../utils/format';

function DetailSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Loading ticket">
      <Bone className="h-6 w-40" />
      <Bone className="h-8 w-3/4 max-w-xl" />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="glass h-[60vh] space-y-4 p-6">
          {[60, 45, 70, 40, 55].map((w, i) => (
            <Bone key={i} className={`h-10 ${i % 2 ? 'ml-auto' : ''}`} style={{ width: `${w}%` }} />
          ))}
        </div>
        <div className="space-y-4">
          <CardSkeleton lines={4} />
          <CardSkeleton lines={2} />
        </div>
      </div>
    </div>
  );
}

export default function TicketDetail() {
  const { ticketId } = useParams();
  const navigate = useNavigate();
  const { toast, refreshSummary } = useApp();
  const { data, loading, error, retry, reload, setData } = useApi(`/tickets/${encodeURIComponent(ticketId)}`);

  const [thread, setThread] = useState([]);
  const [draft, setDraft] = useState('');
  const [aiSuggestionId, setAiSuggestionId] = useState(null);
  const [customerTyping, setCustomerTyping] = useState(false);
  const [tab, setTab] = useState('chat');
  const [highlightVerify, setHighlightVerify] = useState(0);
  const [assignOpen, setAssignOpen] = useState(false);
  const [busyAction, setBusyAction] = useState(null);
  const [resolvedModal, setResolvedModal] = useState(false);
  const [revealed, setRevealed] = useState(null);
  const [revealing, setRevealing] = useState(false);
  const timers = useRef([]);
  const inputRef = useRef(null);
  const chatRef = useRef(null);
  const loaded = !!data;

  // On phones and tablets, bring the whole chat (including the reply box) into view above the bottom bar.
  useEffect(() => {
    if (!loaded || tab !== 'chat' || !window.matchMedia('(max-width: 1023px)').matches) return;
    const t = setTimeout(() => chatRef.current?.scrollIntoView({ block: 'end', behavior: 'smooth' }), 350);
    return () => clearTimeout(t);
  }, [loaded, tab]);

  // Keep the visible thread in sync with the server copy.
  useEffect(() => {
    if (data?.messages) setThread(data.messages);
  }, [data?.messages]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  // Auto re-mask revealed details after 10 seconds, like a real banking console.
  useEffect(() => {
    if (!revealed) return;
    const t = setTimeout(() => setRevealed(null), 10000);
    return () => clearTimeout(t);
  }, [revealed]);

  if (error && !data) {
    return error.status === 404 ? (
      <EmptyState
        icon={SearchX}
        title="We couldn't find that ticket"
        text="It may have been merged or the link is out of date. Don't worry — nothing has been lost."
        action={<Link to="/app/inbox" className="btn-primary">Back to inbox</Link>}
      />
    ) : (
      <ErrorState error={error} onRetry={retry} />
    );
  }
  if (loading && !data) return <DetailSkeleton />;

  const { ticket, verification, quickReplies, agents, notes, pastTickets } = data;
  const customer = revealed || data.customer;
  const verified = verification.verified;
  const firstName = customer.name.split(' ')[0];
  const fill = (text) => text.replaceAll('{name}', firstName);
  const later = (fn, ms) => timers.current.push(setTimeout(fn, ms));
  const patchTicket = (patch) => setData((d) => ({ ...d, ticket: { ...d.ticket, ...patch } }));

  const send = async (e) => {
    e?.preventDefault();
    const text = draft.trim();
    if (!text) return;
    const clientKey = `tmp-${Date.now()}`;
    const suggestionId = aiSuggestionId;
    // Optimistic: show the bubble immediately, confirm when the server saves it.
    setThread((t) => [...t, { clientKey, id: clientKey, from: 'agent', text, ai: !!suggestionId, pending: true, createdAt: new Date().toISOString() }]);
    setDraft('');
    setAiSuggestionId(null);
    try {
      const res = await api('/messages', { method: 'POST', body: { ticketId: ticket.ref, body: text, aiSuggestionId: suggestionId } });
      setThread((t) => t.map((m) => (m.clientKey === clientKey ? { ...res.message, clientKey } : m)));
      if (ticket.status !== 'Open' && ticket.status !== 'Escalated') patchTicket({ status: 'Open' });
      if (res.demoReply) {
        later(() => setThread((t) => t.map((m) => (m.from === 'agent' ? { ...m, seen: true } : m))), 1100);
        later(() => setCustomerTyping(true), 1600);
        // Keep "typing…" visible until the reply has actually loaded, so there is no empty gap.
        later(async () => {
          try {
            await reload();
          } finally {
            setCustomerTyping(false);
          }
        }, 3800);
      }
      refreshSummary();
    } catch (err) {
      setThread((t) => t.filter((m) => m.clientKey !== clientKey));
      setDraft(text);
      setAiSuggestionId(suggestionId);
      toast(`Your message wasn't sent: ${err.message}`, 'error');
    }
  };

  const insertText = (text, suggestionId = null) => {
    setDraft((d) => (d ? `${d}\n${text}` : text));
    if (suggestionId) setAiSuggestionId(suggestionId);
    setTab('chat');
    setTimeout(() => inputRef.current?.focus(), 50);
  };

  const requireVerification = () => {
    toast('Please verify the customer’s identity before taking sensitive actions.', 'error');
    setTab('customer');
    setHighlightVerify((n) => n + 1);
    setTimeout(() => document.getElementById('verify-panel')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 100);
  };

  const onVerified = () => {
    toast(`${customer.name} is verified. Sensitive actions unlocked.`);
    reload();
  };

  const runAction = async (action, extra = {}) => {
    setBusyAction(action);
    try {
      const res = await api(`/tickets/${ticket.ref}`, { method: 'PATCH', body: { action, ...extra } });
      return res;
    } catch (err) {
      if (err.code === 'not_verified') requireVerification();
      else toast(err.message, 'error');
      throw err;
    } finally {
      setBusyAction(null);
    }
  };

  const onSensitive = async (kind) => {
    const res = await runAction('sensitive', { kind });
    if (kind === 'block') toast('Debit card blocked. Replacement on its way.');
    if (kind === 'reverse') toast('Transfer reversal submitted. Funds return within 2 hours.');
    if (kind !== 'loan') reload();
    return res;
  };

  const resolve = async () => {
    try {
      await runAction('resolve');
    } catch {
      return;
    }
    patchTicket({ status: 'Resolved' });
    const fire = (ratio, opts) =>
      confetti({ origin: { y: 0.7 }, particleCount: Math.floor(220 * ratio), colors: ['#8b5cf6', '#a78bfa', '#38bdf8', '#34d399', '#ffffff'], ...opts });
    fire(0.25, { spread: 26, startVelocity: 55 });
    fire(0.2, { spread: 60 });
    fire(0.35, { spread: 100, decay: 0.91, scalar: 0.8 });
    fire(0.1, { spread: 120, startVelocity: 25, decay: 0.92, scalar: 1.2 });
    setResolvedModal(true);
    reload();
    refreshSummary();
  };

  const escalate = async () => {
    try {
      await runAction('escalate');
    } catch {
      return;
    }
    patchTicket({ status: 'Escalated' });
    toast('Ticket escalated to Tier 2. They’ll pick it up within 15 minutes.', 'info');
    reload();
    refreshSummary();
  };

  const assign = async (a) => {
    setAssignOpen(false);
    try {
      await runAction('assign', { agentId: a.id });
    } catch {
      return;
    }
    patchTicket({ assignee: a.name, assigneeId: a.id });
    toast(`Assigned to ${a.name}`, 'info');
    reload();
  };

  const reveal = async () => {
    if (!verified) return requireVerification();
    setRevealing(true);
    try {
      const d = await api(`/tickets/${ticket.ref}?reveal=1`);
      setRevealed(d.customer);
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setRevealing(false);
    }
  };

  const addNote = async (text) => {
    try {
      const { note } = await api('/notes', { method: 'POST', body: { ticketId: ticket.ref, body: text } });
      setData((d) => ({ ...d, notes: [...d.notes, note] }));
      toast('Internal note saved', 'info');
    } catch (err) {
      toast(err.message, 'error');
      throw err;
    }
  };

  const fraud = ticket.category === 'Fraud';
  const resolved = ticket.status === 'Resolved';

  return (
    <>
      {/* Header */}
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="flex min-w-0 flex-1 items-start gap-3">
          <button onClick={() => navigate('/app/inbox')} className="btn-ghost !p-2.5" aria-label="Back to inbox">
            <ArrowLeft size={17} />
          </button>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs text-muted">{ticket.ref}</span>
              <StatusBadge status={ticket.status} />
              <PriorityBadge priority={ticket.priority} />
              {fraud && (
                <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 px-2 py-0.5 text-[11px] font-bold text-rose-400 ring-1 ring-rose-400/40">
                  <ShieldAlert size={12} /> Fraud
                </span>
              )}
            </div>
            <h1 className="mt-1 line-clamp-2 text-lg font-extrabold md:text-xl">{ticket.subject}</h1>
            <div className="mt-1 flex flex-wrap gap-3">
              <CategoryTag category={ticket.category} />
              <ChannelTag channel={ticket.channel} />
              <span className="text-xs text-muted">Assigned to {ticket.assignee}</span>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <div className="relative">
            <button onClick={() => setAssignOpen((o) => !o)} className="btn-ghost" disabled={busyAction === 'assign'}>
              {busyAction === 'assign' ? <Loader2 size={16} className="animate-spin" /> : <UserPlus size={16} />} Assign
            </button>
            <AnimatePresence>
              {assignOpen && (
                <motion.ul
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 6 }}
                  className="glass absolute left-0 top-12 z-30 w-64 p-1.5 lg:left-auto lg:right-0"
                >
                  {agents.map((a) => (
                    <li key={a.id}>
                      <button onClick={() => assign(a)} className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm hover:bg-line/10">
                        <Avatar name={a.name} color={colorFor(a.name)} size={28} status={a.status} />
                        <span className="flex-1">
                          <span className="block">{a.name}</span>
                          <span className="block text-[10px] text-muted">{a.role}</span>
                        </span>
                        {ticket.assigneeId === a.id && <CheckCircle size={14} className="text-violet-400" />}
                      </button>
                    </li>
                  ))}
                </motion.ul>
              )}
            </AnimatePresence>
          </div>
          <button onClick={escalate} disabled={ticket.status === 'Escalated' || resolved || busyAction === 'escalate'} className="btn-ghost">
            {busyAction === 'escalate' ? <Loader2 size={16} className="animate-spin" /> : <ArrowUpRight size={16} />} Escalate
          </button>
          <button onClick={resolve} disabled={resolved || busyAction === 'resolve'} className="btn-primary">
            {busyAction === 'resolve' ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle size={16} />} {resolved ? 'Resolved' : 'Resolve'}
          </button>
        </div>
      </div>

      {/* Mobile tabs */}
      <div className="glass mb-4 grid grid-cols-2 p-1 lg:hidden">
        {[
          { k: 'chat', label: 'Conversation', icon: MessageCircle },
          { k: 'customer', label: verified ? 'Customer ✓' : 'Customer & verify', icon: verified ? ShieldCheck : User },
        ].map(({ k, label, icon: Icon }) => (
          <button key={k} onClick={() => setTab(k)} className={`relative flex items-center justify-center gap-2 rounded-xl py-2 text-sm font-semibold ${tab === k ? 'text-white' : 'text-muted'}`}>
            {tab === k && <motion.span layoutId="ticket-tab" className="absolute inset-0 rounded-xl bg-gradient-to-r from-violet-600 to-sky-500" />}
            <Icon size={15} className="relative" />
            <span className="relative">{label}</span>
          </button>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
        {/* Chat */}
        <section
          ref={chatRef}
          className={`glass flex h-[calc(100dvh-10.5rem)] min-h-[360px] scroll-mb-20 flex-col overflow-hidden p-0 lg:h-[calc(100dvh-13rem)] lg:min-h-[460px] lg:scroll-mb-0 ${tab === 'chat' ? 'flex' : 'hidden lg:flex'} ${
            fraud ? '!border-rose-400/25' : ''
          }`}
        >
          <div className="flex items-center gap-3 border-b border-line/10 px-4 py-3">
            <Avatar name={customer.name} color={colorFor(customer.name)} size={36} status="online" />
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1.5 truncate text-sm font-bold">
                {customer.name}
                {verified && <ShieldCheck size={14} className="text-emerald-400" />}
              </p>
              <p className="text-[11px] text-emerald-400">{customerTyping ? 'typing…' : 'Online now'}</p>
            </div>
            {!verified && (
              <button onClick={requireVerification} className="hidden items-center gap-1.5 rounded-full bg-amber-500/10 px-3 py-1 text-[11px] font-semibold text-amber-400 ring-1 ring-amber-400/30 sm:inline-flex">
                <ShieldAlert size={12} /> Not verified
              </button>
            )}
          </div>

          <ChatThread messages={thread} customerTyping={customerTyping} customerFirstName={firstName} />

          <div className="space-y-3 border-t border-line/10 p-3 sm:p-4">
            <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1">
              <span className="flex shrink-0 items-center gap-1 text-[11px] font-semibold text-muted">
                <Zap size={12} /> Quick
              </span>
              {quickReplies.map((q) => (
                <button key={q.id} onClick={() => insertText(fill(q.body))} className="chip shrink-0">
                  {q.title}
                </button>
              ))}
            </div>

            <AISuggestion ticketRef={ticket.ref} category={ticket.category} onInsert={insertText} onError={(m) => toast(m, 'error')} onNotice={(m) => toast(m, 'info')} />

            <form onSubmit={send} className="flex items-end gap-2">
              <textarea
                ref={inputRef}
                value={draft}
                onChange={(e) => {
                  setDraft(e.target.value);
                  if (!e.target.value.trim()) setAiSuggestionId(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) send(e);
                }}
                rows={draft.split('\n').length > 2 || draft.length > 120 ? 4 : 1}
                placeholder={resolved ? 'This ticket is resolved — reply to reopen' : `Reply to ${firstName}…`}
                className="input resize-none"
                aria-label="Reply message"
                maxLength={4000}
              />
              <button disabled={!draft.trim()} className="btn-primary !h-11 !w-11 shrink-0 !p-0" aria-label="Send">
                <Send size={17} />
              </button>
            </form>
          </div>
        </section>

        {/* Side panel */}
        <aside className={`space-y-4 lg:block ${tab === 'customer' ? 'block' : 'hidden'}`}>
          <VerificationPanel
            key={`${ticket.ref}-${verified}`}
            ticketRef={ticket.ref}
            phone={data.customer.phone}
            passed={verification.checks}
            verified={verified}
            onVerified={onVerified}
            onError={(m) => toast(m, 'error')}
            highlight={highlightVerify}
          />
          <SensitiveActions verified={verified} onLocked={requireVerification} onAction={onSensitive} />
          <CustomerPanel
            customer={customer}
            verified={verified}
            pastTickets={pastTickets}
            notes={notes}
            onAddNote={addNote}
            onReveal={reveal}
            onMask={() => setRevealed(null)}
            revealing={revealing}
          />
        </aside>
      </div>

      {/* Resolved success */}
      <AnimatePresence>
        {resolvedModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[90] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
            onClick={() => setResolvedModal(false)}
          >
            <motion.div
              initial={{ scale: 0.85, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 260, damping: 22 }}
              className="glass w-full max-w-sm p-8 text-center shadow-glow"
              onClick={(e) => e.stopPropagation()}
            >
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.15, type: 'spring', stiffness: 300, damping: 14 }}
                className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-emerald-400 to-sky-400 text-white shadow-[0_0_40px_rgba(52,211,153,.5)]"
              >
                <CheckCircle size={34} />
              </motion.div>
              <h2 className="text-xl font-extrabold">Ticket resolved! 🎉</h2>
              <p className="mt-1 text-sm text-muted">{firstName} will get a satisfaction survey shortly. That's another happy customer.</p>
              <div className="mt-6 flex gap-2">
                <button onClick={() => setResolvedModal(false)} className="btn-ghost flex-1">Stay here</button>
                <button onClick={() => navigate('/app/inbox')} className="btn-primary flex-1">Next ticket</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
