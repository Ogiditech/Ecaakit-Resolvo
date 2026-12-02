import { motion } from 'framer-motion';
import { Sun, Sunset, Moon, CheckCircle, Star, ShieldCheck, Zap, Sparkles, Mail, Users, Calendar, Lock, Bell, Eye } from 'lucide-react';
import GlassCard from '../components/GlassCard';
import PageHeader from '../components/PageHeader';
import Avatar from '../components/Avatar';
import AnimatedCounter from '../components/AnimatedCounter';
import ErrorState from '../components/ErrorState';
import { Bone } from '../components/Skeleton';
import { useApp } from '../context/AppContext';
import { useApi } from '../lib/useApi';

const roles = ['Agent', 'Supervisor', 'Admin'];
const shifts = [
  { key: 'Day', icon: Sun, hours: '06:00 – 14:00', tint: 'from-amber-400 to-orange-400' },
  { key: 'Evening', icon: Sunset, hours: '14:00 – 22:00', tint: 'from-fuchsia-500 to-violet-500' },
  { key: 'Night', icon: Moon, hours: '22:00 – 06:00', tint: 'from-indigo-500 to-sky-500' },
];
const badgeIcons = { check: CheckCircle, star: Star, shield: ShieldCheck, moon: Moon, zap: Zap, sparkles: Sparkles };

function Toggle({ on, onChange, label }) {
  return (
    <button
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${on ? 'bg-gradient-to-r from-violet-600 to-sky-500' : 'bg-line/20'}`}
    >
      <motion.span layout transition={{ type: 'spring', stiffness: 500, damping: 30 }} className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow ${on ? 'right-1' : 'left-1'}`} />
    </button>
  );
}

export default function Profile() {
  const { agent, updateProfile, theme, toggleTheme, toast } = useApp();
  const { data, error, retry, reload } = useApi('/profile');
  const online = agent.status === 'online';

  const setStatus = (on) =>
    updateProfile({ status: on ? 'online' : 'away' })
      .then(() => toast(on ? "You're online — new tickets will reach you." : "You're away — new tickets are paused for you.", 'info'))
      .catch(() => {});

  const setShift = (shift) => {
    if (shift === agent.shift) return;
    updateProfile({ shift })
      .then(() => {
        toast(`Shift changed to ${shift}. Saved.`);
        reload();
      })
      .catch(() => {});
  };

  return (
    <>
      <PageHeader eyebrow="Profile & settings" title="Your workspace" />

      <div className="grid gap-4 lg:grid-cols-3">
        <GlassCard className="relative overflow-hidden text-center lg:row-span-2" hover={false}>
          <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-br from-violet-600/50 via-violet-500/20 to-sky-500/40" />
          <div className="relative flex flex-col items-center pt-10">
            <Avatar name={agent.fullName} size={96} status={agent.status} ring />
            <h2 className="mt-4 text-xl font-extrabold">{agent.fullName}</h2>
            <p className="text-sm text-muted">
              {agent.role} · {agent.shift} shift
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2 text-xs text-muted">
              <span className="flex items-center gap-1"><Mail size={12} /> {agent.email}</span>
              <span className="flex items-center gap-1">
                <Calendar size={12} /> Since {new Date(agent.createdAt).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}
              </span>
            </div>

            <div className="mt-6 w-full rounded-xl border border-line/10 p-4 text-left">
              <div className="flex items-center gap-3">
                <span className="relative flex h-3 w-3">
                  {online && <span className="absolute inset-0 animate-ping rounded-full bg-emerald-400 opacity-70" />}
                  <span className={`relative h-3 w-3 rounded-full ${online ? 'bg-emerald-400' : 'bg-amber-400'}`} />
                </span>
                <div className="flex-1">
                  <p className="text-sm font-semibold">{online ? 'Online' : 'Away'}</p>
                  <p className="text-[11px] text-muted">{online ? 'Receiving new tickets' : 'New tickets paused for you'}</p>
                </div>
                <Toggle on={online} onChange={setStatus} label="Online status" />
              </div>
            </div>

            <div className="mt-4 grid w-full grid-cols-3 gap-2">
              {[
                ['Resolved', data?.stats.resolved, 0],
                ['CSAT', data?.stats.csat, 1],
                ['5★ streak', data?.stats.streak, 0],
              ].map(([k, v, decimals]) => (
                <div key={k} className="rounded-xl bg-line/5 p-3">
                  <p className="font-display text-lg font-extrabold">{data ? <AnimatedCounter value={v} decimals={decimals} /> : <Bone className="mx-auto h-6 w-10" />}</p>
                  <p className="text-[11px] text-muted">{k}</p>
                </div>
              ))}
            </div>
          </div>
        </GlassCard>

        <GlassCard className="lg:col-span-2" hover={false} delay={0.05}>
          <h3 className="mb-1 flex items-center gap-1.5 font-bold">
            Role <Lock size={12} className="text-muted" />
          </h3>
          <p className="mb-3 text-xs text-muted">Controls what you can see and approve. Roles are changed by an Admin.</p>
          <div className="grid grid-cols-3 rounded-xl bg-line/5 p-1 ring-1 ring-line/10">
            {roles.map((r) => (
              <button
                key={r}
                onClick={() => r !== agent.role && toast('Your role is managed by an Admin.', 'info')}
                className={`relative rounded-lg py-2 text-sm font-semibold transition ${agent.role === r ? 'text-white' : 'cursor-not-allowed text-muted'}`}
              >
                {agent.role === r && <span className="absolute inset-0 rounded-lg bg-gradient-to-r from-violet-600 to-sky-500" />}
                <span className="relative">{r}</span>
              </button>
            ))}
          </div>

          <h3 className="mb-1 mt-6 font-bold">Shift</h3>
          <p className="mb-3 text-xs text-muted">Three shifts keep Ecaakit Resolvo covered 24/7.</p>
          <div className="grid gap-2 sm:grid-cols-3">
            {shifts.map(({ key, icon: Icon, hours, tint }) => {
              const active = agent.shift === key;
              return (
                <button
                  key={key}
                  onClick={() => setShift(key)}
                  className={`relative overflow-hidden rounded-xl border p-4 text-left transition hover:-translate-y-0.5 ${active ? 'border-violet-400/50 shadow-glow' : 'border-line/10'}`}
                >
                  {active && <span className="absolute right-3 top-3 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-400">ON SHIFT</span>}
                  <span className={`mb-3 inline-flex rounded-lg bg-gradient-to-br ${tint} p-2 text-white`}>
                    <Icon size={18} />
                  </span>
                  <p className="font-semibold">{key}</p>
                  <p className="text-xs text-muted">{hours}</p>
                </button>
              );
            })}
          </div>
        </GlassCard>

        <GlassCard className="lg:col-span-2" hover={false} delay={0.1}>
          <h3 className="mb-4 font-bold">Preferences</h3>
          <ul className="divide-y divide-line/10">
            {[
              { icon: Moon, label: 'Dark mode', desc: 'Easy on the eyes for night shifts', on: theme === 'dark', set: toggleTheme },
              { icon: Bell, label: 'Fraud alerts', desc: 'Always notify me about urgent fraud tickets', on: true, locked: true },
              { icon: Eye, label: 'Mask customer data', desc: 'Required by bank privacy policy', on: true, locked: true },
            ].map((p) => (
              <li key={p.label} className="flex items-center gap-3 py-3">
                <span className="rounded-lg bg-violet-500/10 p-2 text-violet-400">
                  <p.icon size={16} />
                </span>
                <div className="flex-1">
                  <p className="flex items-center gap-1.5 text-sm font-medium">
                    {p.label} {p.locked && <Lock size={11} className="text-muted" />}
                  </p>
                  <p className="text-xs text-muted">{p.desc}</p>
                </div>
                <Toggle on={p.on} label={p.label} onChange={() => (p.locked ? toast('This setting is managed by your bank administrator.', 'info') : p.set())} />
              </li>
            ))}
          </ul>
        </GlassCard>
      </div>

      <h2 className="mb-4 mt-8 flex items-center gap-2 text-lg font-bold">
        <Users size={18} className="text-violet-400" /> Achievements & badges
      </h2>
      {error && !data ? (
        <ErrorState error={error} onRetry={retry} />
      ) : (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
          {(data?.achievements ?? Array.from({ length: 6 }, (_, i) => ({ id: `s${i}`, skeleton: true }))).map((a, i) =>
            a.skeleton ? (
              <div key={a.id} className="glass flex flex-col items-center gap-3 p-4">
                <Bone className="h-14 w-14 !rounded-2xl" />
                <Bone className="h-3 w-20" />
                <Bone className="h-2.5 w-24" />
              </div>
            ) : (
              <BadgeCard key={a.id} a={a} i={i} />
            ),
          )}
        </div>
      )}
    </>
  );
}

function BadgeCard({ a, i }) {
  const Icon = badgeIcons[a.icon];
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay: 0.1 + i * 0.06 }}
      whileHover={{ y: -6, rotate: a.earned ? -1.5 : 0 }}
      className={`glass flex flex-col items-center p-4 text-center ${a.earned ? 'hover:shadow-glow' : 'opacity-70'}`}
    >
      <div className={`relative mb-3 flex h-14 w-14 items-center justify-center rounded-2xl ${a.earned ? 'bg-gradient-to-br from-violet-500 to-sky-400 text-white shadow-glow' : 'bg-line/10 text-muted'}`}>
        {a.earned && <span className="absolute inset-0 rounded-2xl bg-violet-400/40 blur-lg" />}
        <Icon size={24} className="relative" />
      </div>
      <p className="text-sm font-bold leading-tight">{a.title}</p>
      <p className="mt-1 text-[11px] text-muted">{a.desc}</p>
      {!a.earned && (
        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-line/10">
          <motion.div initial={{ width: 0 }} animate={{ width: `${a.progress}%` }} transition={{ duration: 1.2, delay: 0.4 }} className="h-full rounded-full bg-gradient-to-r from-violet-500 to-sky-400" />
        </div>
      )}
      {a.earned && <span className="mt-2 text-[10px] font-bold uppercase tracking-wider text-emerald-400">Earned</span>}
    </motion.div>
  );
}
