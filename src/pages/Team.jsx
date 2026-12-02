import { motion } from 'framer-motion';
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Star, Trophy, Sparkles, Medal } from 'lucide-react';
import GlassCard from '../components/GlassCard';
import PageHeader from '../components/PageHeader';
import Avatar from '../components/Avatar';
import ChartTooltip from '../components/ChartTooltip';
import AnimatedCounter from '../components/AnimatedCounter';
import ErrorState from '../components/ErrorState';
import { PageSkeleton } from '../components/Skeleton';
import { useApi } from '../lib/useApi';
import { colorFor } from '../utils/format';
import { axisTick, legendStyle } from '../utils/chart';

const lineColors = ['#8b5cf6', '#38bdf8', '#f472b6', '#fbbf24', '#34d399', '#fb923c', '#a3e635', '#22d3ee'];
const medal = ['from-amber-300 to-yellow-500', 'from-slate-200 to-slate-400', 'from-orange-300 to-amber-700'];

export default function Team() {
  const { data, error, retry } = useApi('/performance');
  const header = <PageHeader eyebrow="Team performance" title="Your crew, around the clock" subtitle="Last 5 weeks · all channels" />;

  if (error && !data) return <>{header}<ErrorState error={error} onRetry={retry} /></>;
  if (!data) return <>{header}<PageSkeleton /></>;

  const { agents, trend } = data;
  const ranked = agents; // already sorted by resolved tickets on the server
  const aiData = agents.map((a) => ({ name: a.name.split(' ')[0], AI: a.aiReplies, Manual: a.manualReplies }));
  const totalAI = agents.reduce((s, a) => s + a.aiReplies, 0);
  const totalManual = agents.reduce((s, a) => s + a.manualReplies, 0);
  const csatRanked = agents.filter((a) => a.csat !== null).sort((a, b) => b.csat - a.csat);

  return (
    <>
      {header}

      <div className="grid gap-4 lg:grid-cols-5">
        <GlassCard className="lg:col-span-3" hover={false}>
          <h2 className="font-bold">Tickets resolved per agent</h2>
          <p className="mb-4 text-xs text-muted">Weekly totals</p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trend} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid stroke="rgb(var(--line) / 0.1)" vertical={false} />
                <XAxis dataKey="week" tick={axisTick} axisLine={false} tickLine={false} />
                <YAxis tick={axisTick} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip content={<ChartTooltip />} />
                <Legend wrapperStyle={legendStyle} iconType="circle" iconSize={8} />
                {agents.map((a, i) => (
                  <Line
                    key={a.id}
                    type="monotone"
                    dataKey={a.name}
                    name={a.name.split(' ')[0]}
                    stroke={lineColors[i % lineColors.length]}
                    strokeWidth={2.5}
                    dot={false}
                    activeDot={{ r: 5 }}
                    animationDuration={1500 + i * 200}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        <GlassCard className="lg:col-span-2" hover={false} delay={0.1}>
          <h2 className="mb-4 flex items-center gap-2 font-bold">
            <Trophy size={18} className="text-amber-400" /> Leaderboard
          </h2>
          <ol className="space-y-2">
            {ranked.map((a, i) => (
              <motion.li
                key={a.id}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.15 + i * 0.08 }}
                className={`flex items-center gap-3 rounded-xl p-2.5 ${i === 0 ? 'bg-gradient-to-r from-amber-400/15 to-transparent ring-1 ring-amber-400/25' : ''}`}
              >
                <span className="w-6 text-center">
                  {i < 3 ? (
                    <span className={`inline-flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br ${medal[i]} text-[11px] font-black text-black/70`}>{i + 1}</span>
                  ) : (
                    <span className="text-sm font-bold text-muted">{i + 1}</span>
                  )}
                </span>
                <Avatar name={a.name} color={colorFor(a.name)} size={36} status={a.status} />
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1 truncate text-sm font-semibold">
                    {a.name}
                    {i < 3 && Array.from({ length: 3 - i }).map((_, s) => <Star key={s} size={11} className="fill-amber-400 text-amber-400" />)}
                  </p>
                  <p className="text-[11px] text-muted">
                    {a.role}
                    {a.firstResponseMin !== null && ` · ${a.firstResponseMin}m first response`}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-display font-bold">{a.resolved}</p>
                  <p className="flex items-center justify-end gap-0.5 text-[11px] text-amber-400">
                    <Star size={10} className="fill-amber-400" /> {a.csat !== null ? a.csat.toFixed(1) : '–'}
                  </p>
                </div>
              </motion.li>
            ))}
          </ol>
        </GlassCard>

        <GlassCard className="lg:col-span-2" delay={0.15}>
          <h2 className="mb-4 font-bold">Average CSAT per agent</h2>
          {csatRanked.length === 0 ? (
            <p className="text-sm text-muted">No ratings yet — they'll appear after the first surveys come in.</p>
          ) : (
            <ul className="space-y-4">
              {csatRanked.map((a, i) => (
                <li key={a.id}>
                  <div className="mb-1.5 flex items-center justify-between text-sm">
                    <span className="font-medium">{a.name}</span>
                    <span className="flex items-center gap-1 font-semibold">
                      <Star size={13} className="fill-amber-400 text-amber-400" /> {a.csat.toFixed(1)}
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-line/10">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${(a.csat / 5) * 100}%` }}
                      transition={{ duration: 1.2, delay: 0.3 + i * 0.1, ease: [0.16, 1, 0.3, 1] }}
                      className="h-full rounded-full bg-gradient-to-r from-violet-500 to-sky-400"
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </GlassCard>

        <GlassCard className="lg:col-span-3" hover={false} delay={0.2}>
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 font-bold">
                <Sparkles size={17} className="text-violet-400" /> AI-assisted vs manual replies
              </h2>
              <p className="text-xs text-muted">Agents always review AI drafts before sending</p>
            </div>
            <div className="text-right">
              <p className="font-display text-2xl font-extrabold text-gradient">
                <AnimatedCounter value={totalAI + totalManual ? (totalAI / (totalAI + totalManual)) * 100 : 0} decimals={0} suffix="%" />
              </p>
              <p className="text-[11px] text-muted">AI adoption</p>
            </div>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={aiData} margin={{ top: 5, right: 5, left: -20, bottom: 0 }} barGap={4}>
                <defs>
                  <linearGradient id="barAI" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#a78bfa" />
                    <stop offset="100%" stopColor="#7c3aed" />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="rgb(var(--line) / 0.1)" vertical={false} />
                <XAxis dataKey="name" tick={axisTick} axisLine={false} tickLine={false} />
                <YAxis tick={axisTick} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgb(var(--line) / 0.06)' }} />
                <Legend wrapperStyle={legendStyle} iconType="circle" iconSize={8} />
                <Bar dataKey="AI" name="AI-assisted" fill="url(#barAI)" radius={[6, 6, 0, 0]} animationDuration={1400} />
                <Bar dataKey="Manual" name="Manual" fill="#38bdf8" fillOpacity={0.55} radius={[6, 6, 0, 0]} animationDuration={1700} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>
      </div>

      <p className="mt-6 flex items-center justify-center gap-1.5 text-xs text-muted">
        <Medal size={13} /> Ranked by resolved tickets · ties broken by CSAT
      </p>
    </>
  );
}
