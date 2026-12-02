import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Search, ShieldAlert, PartyPopper, SlidersHorizontal, X, Clock, Loader2 } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import { ListSkeleton } from '../components/Skeleton';
import Avatar from '../components/Avatar';
import { PriorityBadge, StatusBadge, CategoryTag, ChannelTag, categoryIcons } from '../components/Badges';
import { useApi } from '../lib/useApi';
import { qs } from '../lib/api';
import { timeAgo, colorFor } from '../utils/format';

const STATUSES = ['Open', 'Pending', 'Resolved', 'Escalated'];
const PRIORITIES = ['Low', 'Medium', 'High', 'Urgent'];
const CATEGORIES = ['Cards', 'Transfers', 'Loans', 'Fraud', 'Account', 'Online Banking'];

function FilterRow({ label, options, value, onChange, icons }) {
  return (
    <div>
      <p className="label mb-2">{label}</p>
      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:px-0">
        <button onClick={() => onChange('All')} className={`chip ${value === 'All' ? 'chip-active' : ''}`}>All</button>
        {options.map((o) => {
          const Icon = icons?.[o];
          return (
            <button key={o} onClick={() => onChange(o === value ? 'All' : o)} className={`chip ${value === o ? 'chip-active' : ''}`}>
              {Icon && <Icon size={13} />}
              {o}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function TicketCard({ ticket, index }) {
  const fraud = ticket.category === 'Fraud';
  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.97 }}
      transition={{ duration: 0.3, delay: Math.min(index * 0.04, 0.3) }}
    >
      <Link
        to={`/app/inbox/${ticket.ref}`}
        className={`glass group relative flex gap-4 p-4 transition-all duration-300 hover:-translate-y-1 ${
          fraud ? '!border-rose-400/40 shadow-glow-red' : 'hover:shadow-glow'
        }`}
      >
        {ticket.unread && <span className="absolute left-1.5 top-1/2 h-8 w-1 -translate-y-1/2 rounded-full bg-gradient-to-b from-violet-400 to-sky-400" />}
        <div className="relative">
          <Avatar name={ticket.customerName} color={colorFor(ticket.customerName)} size={44} />
          {fraud && (
            <span className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-rose-500 text-white ring-2 ring-bg">
              <ShieldAlert size={11} />
            </span>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <p className={`truncate text-sm ${ticket.unread ? 'font-bold' : 'font-semibold'}`}>{ticket.customerName}</p>
            <span className="flex shrink-0 items-center gap-1 text-xs text-muted">
              <Clock size={12} /> {timeAgo(ticket.createdAt)}
            </span>
          </div>
          <p className="mt-0.5 line-clamp-1 text-sm font-medium">{ticket.subject}</p>
          <p className="mt-0.5 line-clamp-1 text-xs text-muted">{ticket.preview}</p>
          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
            <PriorityBadge priority={ticket.priority} />
            <StatusBadge status={ticket.status} />
            <CategoryTag category={ticket.category} />
            <ChannelTag channel={ticket.channel} />
            <span className="ml-auto hidden font-mono text-[11px] text-muted sm:inline">
              {ticket.maskedAccount} · {ticket.ref}
            </span>
          </div>
        </div>
      </Link>
    </motion.li>
  );
}

export default function Inbox() {
  const [status, setStatus] = useState('All');
  const [priority, setPriority] = useState('All');
  const [category, setCategory] = useState('All');
  const [query, setQuery] = useState('');
  const [debounced, setDebounced] = useState('');
  const [showFilters, setShowFilters] = useState(true);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(query.trim()), 300);
    return () => clearTimeout(t);
  }, [query]);

  const { data, loading, error, retry } = useApi(`/tickets${qs({ status, priority, category, q: debounced })}`);
  const tickets = data?.tickets ?? [];
  const counts = data?.counts ?? {};

  const activeFilters = [status, priority, category].filter((f) => f !== 'All').length + (query ? 1 : 0);
  const clearAll = () => {
    setStatus('All');
    setPriority('All');
    setCategory('All');
    setQuery('');
  };

  let body;
  if (error && !data) body = <ErrorState error={error} onRetry={retry} />;
  else if (!data) body = <ListSkeleton rows={6} className="xl:grid-cols-2" />;
  else if (tickets.length === 0)
    body =
      activeFilters > 0 ? (
        <EmptyState
          icon={Search}
          title="No tickets match those filters"
          text="Try a different search or clear your filters to see the whole queue."
          action={<button onClick={clearAll} className="btn-primary">Clear filters</button>}
        />
      ) : (
        <EmptyState icon={PartyPopper} title="Inbox zero — great job!" text="Every customer has been helped. Grab a coffee, you've earned it ☕" />
      );
  else
    body = (
      <motion.ul layout className={`grid gap-3 transition-opacity xl:grid-cols-2 ${loading ? 'opacity-60' : ''}`}>
        <AnimatePresence>
          {tickets.map((t, i) => (
            <TicketCard key={t.ref} ticket={t} index={i} />
          ))}
        </AnimatePresence>
      </motion.ul>
    );

  return (
    <>
      <PageHeader
        eyebrow="Ticket inbox"
        title="Your queue"
        subtitle={`${counts.Open ?? 0} open · fraud tickets are pinned to the top`}
        actions={
          <button onClick={() => setShowFilters((s) => !s)} className="btn-ghost">
            <SlidersHorizontal size={16} /> Filters
            {activeFilters > 0 && <span className="rounded-full bg-violet-500 px-1.5 text-[10px] font-bold text-white">{activeFilters}</span>}
          </button>
        }
      />

      <div className="mb-4 grid grid-cols-4 gap-2">
        {STATUSES.map((s) => (
          <button
            key={s}
            onClick={() => setStatus(status === s ? 'All' : s)}
            className={`glass p-3 text-left transition hover:-translate-y-0.5 ${status === s ? '!border-violet-400/50 shadow-glow' : ''}`}
          >
            <p className="font-display text-xl font-extrabold">{counts[s] ?? '–'}</p>
            <p className="text-[11px] text-muted">{s}</p>
          </button>
        ))}
      </div>

      <div className="glass mb-5 space-y-4 p-4">
        <div className="relative">
          <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search customer name, account reference or ticket ID…"
            className="input !pl-10 !pr-10"
            aria-label="Search tickets"
          />
          {loading && data ? (
            <Loader2 size={16} className="absolute right-3 top-1/2 -translate-y-1/2 animate-spin text-muted" />
          ) : (
            query && (
              <button onClick={() => setQuery('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-ink" aria-label="Clear search">
                <X size={16} />
              </button>
            )
          )}
        </div>
        <AnimatePresence initial={false}>
          {showFilters && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="space-y-4 overflow-hidden">
              <FilterRow label="Status" options={STATUSES} value={status} onChange={setStatus} />
              <FilterRow label="Priority" options={PRIORITIES} value={priority} onChange={setPriority} />
              <FilterRow label="Category" options={CATEGORIES} value={category} onChange={setCategory} icons={categoryIcons} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {body}
    </>
  );
}
