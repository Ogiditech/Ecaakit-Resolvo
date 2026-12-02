import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { Star, Smile, Meh, Frown, MessageCircle, Quote } from 'lucide-react';
import GlassCard from '../components/GlassCard';
import PageHeader from '../components/PageHeader';
import Avatar from '../components/Avatar';
import ChartTooltip from '../components/ChartTooltip';
import AnimatedCounter from '../components/AnimatedCounter';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import { PageSkeleton } from '../components/Skeleton';
import { ChannelTag } from '../components/Badges';
import { useApi } from '../lib/useApi';
import { timeAgo } from '../utils/format';

const sentimentIcon = { Positive: Smile, Neutral: Meh, Negative: Frown };
const sentimentStyle = {
  positive: 'text-emerald-400 bg-emerald-500/10',
  neutral: 'text-violet-300 bg-violet-500/10',
  negative: 'text-rose-400 bg-rose-500/10',
};

function Stars({ value, size = 14 }) {
  return (
    <span className="inline-flex gap-0.5" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} size={size} className={i <= value ? 'fill-amber-400 text-amber-400' : 'text-line/30'} />
      ))}
    </span>
  );
}

export default function Feedback() {
  const [filter, setFilter] = useState('all');
  const { data, error, retry } = useApi('/feedback');
  const header = <PageHeader eyebrow="Customer feedback" title="How customers feel" subtitle="Post-contact surveys across all channels" />;

  if (error && !data) return <>{header}<ErrorState error={error} onRetry={retry} /></>;
  if (!data) return <>{header}<PageSkeleton /></>;

  const { feedback, average, distribution, sentiment } = data;
  const list = feedback.filter((f) => filter === 'all' || f.sentiment === filter);

  return (
    <>
      {header}

      <div className="grid gap-4 lg:grid-cols-3">
        <GlassCard>
          <p className="label">Average rating</p>
          <div className="mt-3 flex items-end gap-3">
            <p className="font-display text-5xl font-extrabold">
              <AnimatedCounter value={average} decimals={1} />
            </p>
            <div className="pb-2">
              <Stars value={Math.round(average)} size={16} />
              <p className="mt-1 text-xs text-muted">{feedback.length} recent reviews</p>
            </div>
          </div>
          <ul className="mt-5 space-y-1.5">
            {distribution.map(({ rating, count }, i) => (
              <li key={rating} className="flex items-center gap-2 text-xs">
                <span className="w-3 text-muted">{rating}</span>
                <Star size={11} className="fill-amber-400 text-amber-400" />
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-line/10">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${feedback.length ? (count / feedback.length) * 100 : 0}%` }}
                    transition={{ duration: 1, delay: 0.2 + i * 0.08 }}
                    className="h-full rounded-full bg-amber-400"
                  />
                </div>
                <span className="w-4 text-right text-muted">{count}</span>
              </li>
            ))}
          </ul>
        </GlassCard>

        <GlassCard className="lg:col-span-2" hover={false} delay={0.1}>
          <h2 className="font-bold">Sentiment breakdown</h2>
          <p className="text-xs text-muted">From survey comments · last 30 days</p>
          <div className="mt-2 grid items-center gap-4 sm:grid-cols-2">
            <div className="relative h-56">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={sentiment} dataKey="value" nameKey="name" innerRadius="62%" outerRadius="90%" paddingAngle={3} stroke="none" cornerRadius={6} animationDuration={1400}>
                    {sentiment.map((s) => (
                      <Cell key={s.name} fill={s.color} />
                    ))}
                  </Pie>
                  <Tooltip content={<ChartTooltip />} />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <p className="font-display text-3xl font-extrabold text-emerald-400">
                  <AnimatedCounter value={sentiment[0].value} suffix="%" />
                </p>
                <p className="text-xs text-muted">positive</p>
              </div>
            </div>
            <ul className="space-y-3">
              {sentiment.map((s) => {
                const Icon = sentimentIcon[s.name];
                return (
                  <li key={s.name} className="flex items-center gap-3 rounded-xl border border-line/10 p-3">
                    <span className="rounded-lg p-2" style={{ background: `${s.color}22`, color: s.color }}>
                      <Icon size={18} />
                    </span>
                    <span className="flex-1 text-sm font-medium">{s.name}</span>
                    <span className="font-display text-lg font-bold">{s.value}%</span>
                  </li>
                );
              })}
            </ul>
          </div>
        </GlassCard>
      </div>

      <div className="mb-4 mt-8 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold">Recent ratings</h2>
        <div className="flex gap-2">
          {['all', 'positive', 'neutral', 'negative'].map((f) => (
            <button key={f} onClick={() => setFilter(f)} className={`chip capitalize ${filter === f ? 'chip-active' : ''}`}>
              {f}
            </button>
          ))}
        </div>
      </div>

      {list.length === 0 ? (
        <EmptyState icon={MessageCircle} title="No reviews here yet" text="When customers leave feedback in this category, it will show up here." />
      ) : (
        <motion.div layout className="grid gap-3 md:grid-cols-2">
          <AnimatePresence mode="popLayout">
            {list.map((f, i) => (
              <motion.article
                key={f.id}
                layout
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ delay: Math.min(i * 0.04, 0.4) }}
                className="glass relative p-5 transition hover:-translate-y-1 hover:shadow-glow"
              >
                <Quote size={36} className="absolute right-4 top-4 text-violet-500/15" />
                <div className="flex items-center gap-3">
                  <Avatar name={f.customer} size={38} color="from-slate-500 to-slate-700" />
                  <div className="flex-1">
                    <p className="text-sm font-semibold">{f.customer}</p>
                    <div className="flex items-center gap-2">
                      <Stars value={f.rating} size={12} />
                      <span className="text-[11px] text-muted">{timeAgo(f.createdAt)}</span>
                    </div>
                  </div>
                </div>
                {f.comment && <p className="mt-3 text-sm leading-relaxed">“{f.comment}”</p>}
                <div className="mt-4 flex items-center gap-3 text-xs">
                  <span className={`rounded-full px-2 py-0.5 font-semibold capitalize ${sentimentStyle[f.sentiment]}`}>{f.sentiment}</span>
                  <ChannelTag channel={f.channel} />
                  <span className="ml-auto text-muted">Agent: {f.agent.split(' ')[0]}</span>
                </div>
              </motion.article>
            ))}
          </AnimatePresence>
        </motion.div>
      )}
    </>
  );
}
