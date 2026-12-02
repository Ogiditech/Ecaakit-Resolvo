import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Sparkles,
  ShieldCheck,
  Clock,
  Star,
  MessageCircle,
  Inbox,
  Headphones,
  CreditCard,
  CheckCircle,
  Moon,
  Sun,
  Lock,
} from 'lucide-react';
import Logo from '../components/Logo';
import AnimatedCounter from '../components/AnimatedCounter';
import Avatar from '../components/Avatar';
import { useApp } from '../context/AppContext';
import { Bone } from '../components/Skeleton';
import { useApi } from '../lib/useApi';
import { duration } from '../utils/format';

const fade = (delay = 0) => ({
  initial: { opacity: 0, y: 24 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] },
});

const features = [
  { icon: Inbox, title: 'One inbox, every channel', text: 'Email, live chat, phone and WhatsApp land in a single prioritised queue.' },
  { icon: ShieldCheck, title: 'Identity checks built in', text: 'Sensitive actions stay locked until the customer passes step-up verification.' },
  { icon: Sparkles, title: 'AI replies you approve', text: 'Category-aware drafts in a second. Agents stay in control of every word.' },
  { icon: CreditCard, title: 'Fraud gets the fast lane', text: 'Fraud tickets glow red, jump the queue and trigger the right playbook.' },
  { icon: Clock, title: 'SLA you can see', text: 'Live first-response timers, SLA rings and target tracking for every shift.' },
  { icon: Headphones, title: 'Follow-the-sun teams', text: 'Day, evening and night shifts hand over seamlessly — truly 24/7.' },
];

function HeroVisual() {
  return (
    <div className="relative mx-auto w-full max-w-md">
      <div className="absolute -inset-10 rounded-full bg-gradient-to-tr from-violet-600/40 to-sky-500/30 blur-3xl" />

      <motion.div {...fade(0.4)} className="glass relative p-4 shadow-glow">
        <div className="flex items-center gap-3 border-b border-line/10 pb-3">
          <Avatar name="Daniel Mensah" color="from-violet-500 to-fuchsia-500" size={38} status="online" />
          <div className="flex-1">
            <p className="text-sm font-semibold">Daniel M.</p>
            <p className="text-xs text-muted">Card •••• 4821 · Premier</p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-1 text-[11px] font-semibold text-emerald-400">
            <ShieldCheck size={12} /> Verified
          </span>
        </div>
        <div className="space-y-3 py-4 text-sm">
          <div className="max-w-[80%] rounded-2xl rounded-bl-md bg-elevated px-3.5 py-2.5">I see 3 payments in Lisbon I didn't make 😟</div>
          <div className="ml-auto max-w-[80%] rounded-2xl rounded-br-md bg-gradient-to-br from-violet-600 to-sky-500 px-3.5 py-2.5 text-white">
            Your card is frozen and a refund is on its way. You're protected.
          </div>
          <div className="flex items-center gap-1 pl-1">
            {[0, 1, 2].map((i) => (
              <motion.span
                key={i}
                className="h-1.5 w-1.5 rounded-full bg-violet-400"
                animate={{ opacity: [0.3, 1, 0.3], y: [0, -3, 0] }}
                transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.15 }}
              />
            ))}
            <span className="ml-2 text-xs text-muted">Daniel is typing…</span>
          </div>
        </div>
      </motion.div>

      <motion.div
        {...fade(0.7)}
        className="glass absolute -left-4 -top-8 hidden animate-float items-center gap-2 px-3 py-2 text-xs font-semibold sm:flex"
      >
        <Sparkles size={14} className="text-violet-400" /> AI draft ready · 0.8s
      </motion.div>
      <motion.div
        {...fade(0.9)}
        className="glass absolute -bottom-8 -right-3 flex animate-float items-center gap-2 px-3 py-2 text-xs font-semibold [animation-delay:1.5s]"
      >
        <CheckCircle size={14} className="text-emerald-400" /> Resolved in 2m 14s
      </motion.div>
    </div>
  );
}

export default function Landing() {
  const { theme, toggleTheme, agent } = useApp();
  const { data: stats, error: statsError } = useApi('/stats');
  // "Open Your Inbox" goes straight to the inbox when logged in, otherwise to login first.
  const inboxLink = agent ? '/app/inbox' : '/login?next=%2Fapp%2Finbox';
  const response = stats ? duration(stats.avgResponseSec) : null;

  return (
    <div className="ambient relative min-h-dvh overflow-hidden">
      <div className="grid-bg pointer-events-none absolute inset-0 -z-10" />

      <header className="mx-auto flex max-w-7xl items-center justify-between px-4 py-5 md:px-8">
        <Logo />
        <div className="flex items-center gap-2">
          <button onClick={toggleTheme} className="btn-ghost !p-2.5" aria-label="Toggle light and dark mode">
            {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
          </button>
          {agent ? (
            <Link to="/app" className="btn-primary">Dashboard</Link>
          ) : (
            <>
              <Link to="/signup" className="btn-ghost hidden sm:inline-flex">Create account</Link>
              <Link to="/login" className="btn-primary">Log in</Link>
            </>
          )}
        </div>
      </header>

      <section className="mx-auto grid max-w-7xl items-center gap-16 px-4 pb-20 pt-10 md:px-8 lg:grid-cols-[1.15fr_1fr] lg:pt-20">
        <div>
          <motion.div {...fade(0)} className="mb-6 inline-flex items-center gap-2 rounded-full border border-violet-400/25 bg-violet-500/10 px-3 py-1.5 text-xs font-medium text-violet-300">
            <span className="relative flex h-2 w-2">
              <span className="absolute inset-0 animate-ping rounded-full bg-emerald-400" />
              <span className="relative h-2 w-2 rounded-full bg-emerald-400" />
            </span>
            Ecaakit Resolvo — {stats ? `${stats.agentsOnline} ${stats.agentsOnline === 1 ? 'agent' : 'agents'} live right now` : 'always on'}
          </motion.div>

          <motion.h1 {...fade(0.1)} className="text-4xl font-extrabold leading-[1.05] sm:text-5xl lg:text-6xl">
            Banking support that feels <span className="text-gradient">human.</span>
            <br />
            Speed that feels like <span className="text-gradient">magic.</span>
          </motion.h1>

          <motion.p {...fade(0.2)} className="mt-6 text-lg font-medium text-muted">
            Always on. Always secure. <span className="text-ink">Ecaakit Resolvo.</span>
          </motion.p>
          <motion.p {...fade(0.25)} className="mt-2 max-w-xl text-sm text-muted">
            The customer service workspace built for banks and fintechs — verified identities, AI-assisted replies and fraud-first routing in one calm, beautiful inbox.
          </motion.p>

          <motion.div {...fade(0.3)} className="mt-8 flex flex-wrap gap-3">
            <Link to={inboxLink} className="btn-primary group !px-6 !py-3.5 text-base">
              Open Your Inbox
              <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" />
            </Link>
            <Link to={agent ? '/app' : '/login?next=%2Fapp'} className="btn-ghost !px-6 !py-3.5 text-base">View dashboard</Link>
          </motion.div>

          <motion.div {...fade(0.4)} className="mt-12 grid grid-cols-3 gap-3 sm:gap-6">
            {[
              { icon: CheckCircle, value: stats?.resolved, label: 'Tickets resolved' },
              { icon: Clock, value: response?.value, decimals: response?.decimals, suffix: response?.suffix, label: 'Avg. response' },
              { icon: Star, value: stats?.csat, decimals: 1, suffix: '%', label: 'CSAT score' },
            ].map((s) => (
              <div key={s.label} className="glass p-3 sm:p-4">
                <s.icon size={16} className="mb-2 text-violet-400" />
                <p className="font-display text-xl font-extrabold sm:text-3xl">
                  {stats ? (
                    <AnimatedCounter value={s.value} decimals={s.decimals} suffix={s.suffix} duration={2.2} />
                  ) : statsError ? (
                    <span className="text-muted" title={statsError.message}>—</span>
                  ) : (
                    <Bone className="h-7 w-16 sm:h-9" />
                  )}
                </p>
                <p className="mt-0.5 text-[11px] text-muted sm:text-xs">{s.label}</p>
              </div>
            ))}
          </motion.div>
        </div>

        <HeroVisual />
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-24 md:px-8">
        <div className="mb-10 text-center">
          <p className="label text-violet-400">Why teams switch</p>
          <h2 className="mt-2 text-3xl font-extrabold md:text-4xl">Calm for customers. Superpowers for agents.</h2>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ delay: i * 0.07, duration: 0.5 }}
              whileHover={{ y: -6 }}
              className="glass group p-6 transition-shadow hover:shadow-glow"
            >
              <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500/25 to-sky-500/15 text-violet-300 ring-1 ring-violet-400/25 transition group-hover:scale-110">
                <f.icon size={20} />
              </div>
              <h3 className="font-bold">{f.title}</h3>
              <p className="mt-1.5 text-sm text-muted">{f.text}</p>
            </motion.div>
          ))}
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="glass relative mt-16 overflow-hidden p-8 text-center md:p-12"
        >
          <div className="absolute inset-0 bg-gradient-to-r from-violet-600/20 via-transparent to-sky-500/20" />
          <div className="relative">
            <MessageCircle className="mx-auto mb-4 text-violet-400" size={32} />
            <h3 className="text-2xl font-extrabold md:text-3xl">Your customers never sleep. Neither does Ecaakit Resolvo.</h3>
            <p className="mx-auto mt-2 max-w-lg text-sm text-muted">Every customer detail masked by default. Every action audited. Every reply a little more human.</p>
            <Link to={inboxLink} className="btn-primary mt-6 !px-6 !py-3">
              Open Your Inbox <ArrowRight size={18} />
            </Link>
          </div>
        </motion.div>
      </section>

      <footer className="border-t border-line/10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-8 text-xs text-muted md:flex-row md:px-8">
          <Logo size={26} />
          <p className="flex items-center gap-1.5">
            <Lock size={12} /> © {new Date().getFullYear()} Ecaakit Resolvo · Bank-grade security · Data masked by default
          </p>
        </div>
      </footer>
    </div>
  );
}
