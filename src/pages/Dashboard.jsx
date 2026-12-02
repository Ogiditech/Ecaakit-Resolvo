import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Inbox, Clock, CheckCircle, Hourglass, ShieldAlert, ArrowRight, TrendingDown, TrendingUp, Sparkles, PartyPopper } from 'lucide-react';
import GlassCard from '../components/GlassCard';
import PageHeader from '../components/PageHeader';
import AnimatedCounter from '../components/AnimatedCounter';
import ProgressRing from '../components/ProgressRing';
import ChartTooltip from '../components/ChartTooltip';
import ErrorState from '../components/ErrorState';
import { PageSkeleton } from '../components/Skeleton';
import { PriorityBadge } from '../components/Badges';
import { useApp } from '../context/AppContext';
import { useApi } from '../lib/useApi';
import { timeAgo, duration } from '../utils/format';
import { axisTick } from '../utils/chart';

export default function Dashboard() {
  const { agent } = useApp();
  const { data: d, loading, error, retry } = useApi('/dashboard');
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

  const header = (
    <PageHeader
      eyebrow="Today's overview"
      title={`${greeting}, ${agent.fullName.split(' ')[0]} 👋`}
      subtitle="Here's how your queue and the team are doing right now."
      actions={
        <Link to="/app/inbox" className="btn-primary">
          Open inbox <ArrowRight size={16} />
        </Link>
      }
    />
  );

  if (loading && !d) return <>{header}<PageSkeleton /></>;
  if (error && !d) return <>{header}<ErrorState error={error} onRetry={retry} /></>;

  const overview = [
    { label: 'Open', value: d.open, icon: Inbox, tint: 'text-violet-400 bg-violet-500/15' },
    { label: 'Pending', value: d.pending, icon: Hourglass, tint: 'text-amber-400 bg-amber-500/15' },
    { label: 'Resolved today', value: d.resolvedToday, icon: CheckCircle, tint: 'text-emerald-400 bg-emerald-500/15' },
  ];
  const fr = duration(d.firstResponseSec);
  const fraudFr = duration(d.fraudFirstResponseSec);
  const faster = d.firstResponseDelta !== null && d.firstResponseDelta <= 0;
  const resolvedPct = d.weekTotals.received ? Math.round((d.weekTotals.resolved / d.weekTotals.received) * 100) : 0;

  return (
    <>
      {header}

      <div className="grid gap-4 lg:grid-cols-3">
        {/* Today's overview */}
        <GlassCard className="lg:col-span-2" delay={0.05}>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-bold">Tickets today</h2>
            <span className="text-xs text-muted">Live from the database</span>
          </div>
          <div className="grid grid-cols-3 gap-3">
            {overview.map((o) => (
              <div key={o.label} className="rounded-xl border border-line/10 bg-line/[0.04] p-3 sm:p-4">
                <div className={`mb-3 inline-flex rounded-lg p-2 ${o.tint}`}>
                  <o.icon size={18} />
                </div>
                <p className="font-display text-2xl font-extrabold sm:text-3xl">
                  <AnimatedCounter value={o.value} />
                </p>
                <p className="text-xs text-muted">{o.label}</p>
              </div>
            ))}
          </div>
        </GlassCard>

        {/* Fraud alert counter */}
        <GlassCard delay={0.1} className={`relative overflow-hidden ${d.fraud.count ? '!border-rose-400/30 shadow-glow-red' : ''}`}>
          <div className={`absolute -right-10 -top-10 h-40 w-40 rounded-full blur-3xl ${d.fraud.count ? 'bg-rose-500/25' : 'bg-emerald-500/20'}`} />
          <div className="relative">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-bold">
                <ShieldAlert size={18} className={d.fraud.count ? 'text-rose-400' : 'text-emerald-400'} /> Fraud alerts
              </h2>
              {d.fraud.count > 0 && (
                <span className="relative flex h-3 w-3">
                  <span className="absolute inset-0 animate-ping rounded-full bg-rose-500" />
                  <span className="relative h-3 w-3 rounded-full bg-rose-500" />
                </span>
              )}
            </div>
            <p className={`mt-3 font-display text-5xl font-extrabold ${d.fraud.count ? 'text-rose-400' : 'text-emerald-400'}`}>
              <AnimatedCounter value={d.fraud.count} />
            </p>
            <p className="text-xs text-muted">{d.fraud.count ? 'open fraud tickets need attention' : 'no open fraud cases — nice and quiet'}</p>
            <ul className="mt-4 space-y-2">
              {d.fraud.latest.map((t) => (
                <li key={t.ref}>
                  <Link to={`/app/inbox/${t.ref}`} className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm transition hover:bg-rose-500/10">
                    <span className="line-clamp-1 flex-1">{t.customerName}</span>
                    <span className="text-xs text-muted">{timeAgo(t.createdAt)}</span>
                    <ArrowRight size={14} className="text-rose-400" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </GlassCard>

        {/* Weekly volume */}
        <GlassCard className="lg:col-span-2" delay={0.15} hover={false}>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-bold">Ticket volume · last 7 days</h2>
              <p className="text-xs text-muted">
                {d.weekTotals.received} received · {d.weekTotals.resolved} resolved ({resolvedPct}%)
              </p>
            </div>
            <div className="flex gap-4 text-xs text-muted">
              <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-violet-500" />Received</span>
              <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-sky-400" />Resolved</span>
            </div>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={d.volume} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="gv" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#8b5cf6" stopOpacity={0.5} />
                    <stop offset="100%" stopColor="#8b5cf6" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gs" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#38bdf8" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#38bdf8" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="rgb(var(--line) / 0.1)" vertical={false} />
                <XAxis dataKey="day" tick={axisTick} axisLine={false} tickLine={false} />
                <YAxis tick={axisTick} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip content={<ChartTooltip />} cursor={{ stroke: 'rgb(var(--line) / 0.3)' }} />
                <Area type="monotone" dataKey="tickets" name="Received" stroke="#8b5cf6" strokeWidth={2.5} fill="url(#gv)" animationDuration={1600} />
                <Area type="monotone" dataKey="resolved" name="Resolved" stroke="#38bdf8" strokeWidth={2.5} fill="url(#gs)" animationDuration={1900} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        {/* First response */}
        <GlassCard delay={0.2}>
          <h2 className="font-bold">Avg. first response</h2>
          <div className="mt-6 flex items-center gap-4">
            <div className="relative flex h-20 w-20 items-center justify-center">
              <div className="absolute inset-0 rounded-full bg-gradient-to-br from-violet-500/30 to-sky-500/20 blur-md" />
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 12, repeat: Infinity, ease: 'linear' }}
                className="absolute inset-1 rounded-full border-2 border-dashed border-violet-400/40"
              />
              <Clock size={34} className="relative text-violet-300" />
            </div>
            <div>
              <p className="font-display text-4xl font-extrabold">
                <AnimatedCounter value={fr.value} decimals={fr.decimals} suffix={fr.suffix} />
              </p>
              {d.firstResponseDelta !== null && (
                <p className={`mt-1 inline-flex items-center gap-1 text-xs font-semibold ${faster ? 'text-emerald-400' : 'text-amber-400'}`}>
                  {faster ? <TrendingDown size={14} /> : <TrendingUp size={14} />} {Math.abs(d.firstResponseDelta)}% {faster ? 'faster' : 'slower'} than last week
                </p>
              )}
              <p className="mt-0.5 text-[11px] text-muted">Last 30 days</p>
            </div>
          </div>
          <div className="mt-6 rounded-xl border border-violet-400/20 bg-violet-500/10 p-3 text-xs text-muted">
            <span className="flex items-center gap-1.5 font-semibold text-violet-300">
              <Sparkles size={13} /> Insight
            </span>
            Fraud tickets get a first response in {fraudFr.decimals ? fraudFr.value.toFixed(fraudFr.decimals) : Math.round(fraudFr.value)}
            {fraudFr.suffix} on average — they're always pinned to the top of the inbox.
          </div>
        </GlassCard>

        {/* Progress rings */}
        <GlassCard className="lg:col-span-3" delay={0.25} hover={false}>
          <h2 className="mb-6 font-bold">Service health</h2>
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-3">
            <ProgressRing id="sla" value={d.slaMet} label="SLA met" sub="First response within priority target" />
            <ProgressRing id="csat" value={d.csat} label="CSAT score" sub="4★ or 5★ · last 30 days" from="#34d399" to="#38bdf8" />
            <ProgressRing
              id="closed"
              value={d.closedVsTarget}
              label="Closed vs target"
              sub={`${d.closedWeek} of ${d.weeklyTarget} this week`}
              from="#f472b6"
              to="#8b5cf6"
            />
          </div>
        </GlassCard>
      </div>

      <GlassCard className="mt-4" delay={0.3} hover={false}>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-bold">Needs you next</h2>
          <Link to="/app/inbox" className="text-xs font-semibold text-violet-400 hover:underline">See all</Link>
        </div>
        {d.nextUp.length === 0 ? (
          <p className="flex items-center gap-2 py-4 text-sm text-muted">
            <PartyPopper size={16} className="text-violet-400" /> Inbox zero — great job!
          </p>
        ) : (
          <ul className="divide-y divide-line/10">
            {d.nextUp.map((t) => (
              <li key={t.ref}>
                <Link to={`/app/inbox/${t.ref}`} className="flex items-center gap-3 py-3 transition hover:opacity-80">
                  <span className="hidden font-mono text-xs text-muted sm:inline">{t.ref}</span>
                  <span className="line-clamp-1 flex-1 text-sm font-medium">{t.subject}</span>
                  <PriorityBadge priority={t.priority} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </GlassCard>
    </>
  );
}
