import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Eye, EyeOff, Loader2, Lock, ShieldCheck, Sparkles, Headphones, Sun, Sunset, Moon, AlertCircle } from 'lucide-react';
import Logo from '../components/Logo';
import { Splash } from '../components/RequireAuth';
import { useApp } from '../context/AppContext';

const roles = ['Agent', 'Supervisor', 'Admin'];
const shifts = [
  { key: 'Day', icon: Sun },
  { key: 'Evening', icon: Sunset },
  { key: 'Night', icon: Moon },
];

function Field({ label, children }) {
  return (
    <label className="block">
      <span className="label mb-1.5 block">{label}</span>
      {children}
    </label>
  );
}

function Choice({ options, value, onChange, id }) {
  return (
    <div className="grid rounded-xl bg-line/5 p-1 ring-1 ring-line/10" style={{ gridTemplateColumns: `repeat(${options.length}, 1fr)` }}>
      {options.map(({ key, icon: Icon }) => (
        <button
          type="button"
          key={key}
          onClick={() => onChange(key)}
          className={`relative flex items-center justify-center gap-1.5 rounded-lg py-2 text-sm font-semibold transition ${value === key ? 'text-white' : 'text-muted hover:text-ink'}`}
        >
          {value === key && <motion.span layoutId={id} className="absolute inset-0 rounded-lg bg-gradient-to-r from-violet-600 to-sky-500" />}
          {Icon && <Icon size={14} className="relative" />}
          <span className="relative">{key}</span>
        </button>
      ))}
    </div>
  );
}

export default function Auth({ mode }) {
  const isSignup = mode === 'signup';
  const { agent, authLoading, login, signup, toast } = useApp();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const next = params.get('next')?.startsWith('/app') ? params.get('next') : '/app/inbox';

  const [form, setForm] = useState({ fullName: '', email: '', password: '', role: 'Agent', shift: 'Day' });
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target ? e.target.value : e }));

  if (authLoading) return <Splash />;
  if (agent) return <Navigate to={next} replace />;

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const a = isSignup ? await signup(form) : await login(form.email, form.password);
      toast(isSignup ? `Welcome to Ecaakit Resolvo, ${a.fullName.split(' ')[0]}!` : `Welcome back, ${a.fullName.split(' ')[0]} 👋`);
      navigate(next, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="ambient relative min-h-dvh overflow-hidden">
      <div className="grid-bg pointer-events-none absolute inset-0 -z-10" />
      <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-5 md:px-8">
        <Logo />
        <Link to="/" className="text-sm text-muted hover:text-ink">
          ← Back to home
        </Link>
      </header>

      <main className="mx-auto grid max-w-6xl items-center gap-12 px-4 pb-16 pt-4 md:px-8 lg:grid-cols-2 lg:pt-12">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="hidden lg:block">
          <h1 className="text-5xl font-extrabold leading-[1.05]">
            {isSignup ? (
              <>
                Join the team that <span className="text-gradient">never sleeps.</span>
              </>
            ) : (
              <>
                Welcome back. <br />
                Your customers <span className="text-gradient">missed you.</span>
              </>
            )}
          </h1>
          <ul className="mt-8 space-y-4 text-sm text-muted">
            {[
              [ShieldCheck, 'Identity checks verified on the server, every time'],
              [Sparkles, 'AI-drafted replies you review before sending'],
              [Headphones, 'Day, evening and night shifts — truly 24/7'],
            ].map(([Icon, t]) => (
              <li key={t} className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-500/15 text-violet-300 ring-1 ring-violet-400/25">
                  <Icon size={17} />
                </span>
                {t}
              </li>
            ))}
          </ul>
        </motion.div>

        <motion.form
          onSubmit={submit}
          initial={{ opacity: 0, y: 24, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="glass relative mx-auto w-full max-w-md overflow-hidden p-6 shadow-glow sm:p-8"
        >
          <div className="absolute -right-16 -top-16 h-40 w-40 rounded-full bg-violet-500/25 blur-3xl" />
          <div className="relative">
            <h2 className="text-2xl font-extrabold">{isSignup ? 'Create your agent account' : 'Log in to Ecaakit Resolvo'}</h2>
            <p className="mt-1 text-sm text-muted">{isSignup ? 'Set up your profile in under a minute.' : 'Pick up right where your shift left off.'}</p>

            <div className="mt-6 space-y-4">
              {isSignup && (
                <Field label="Full name">
                  <input className="input" value={form.fullName} onChange={set('fullName')} placeholder="e.g. Layla Haddad" autoComplete="name" required />
                </Field>
              )}
              <Field label="Work email">
                <input className="input" type="email" value={form.email} onChange={set('email')} placeholder="you@resolvo247.com" autoComplete="email" required />
              </Field>
              <Field label="Password">
                <div className="relative">
                  <input
                    className="input !pr-11"
                    type={showPw ? 'text' : 'password'}
                    value={form.password}
                    onChange={set('password')}
                    placeholder={isSignup ? 'At least 8 characters' : '••••••••'}
                    autoComplete={isSignup ? 'new-password' : 'current-password'}
                    minLength={isSignup ? 8 : undefined}
                    required
                  />
                  <button type="button" onClick={() => setShowPw((s) => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-ink" aria-label={showPw ? 'Hide password' : 'Show password'}>
                    {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </Field>
              {isSignup && (
                <>
                  <Field label="Role">
                    <Choice id="signup-role" options={roles.map((key) => ({ key }))} value={form.role} onChange={set('role')} />
                  </Field>
                  <Field label="Shift">
                    <Choice id="signup-shift" options={shifts} value={form.shift} onChange={set('shift')} />
                  </Field>
                </>
              )}
            </div>

            {error && (
              <motion.p initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className="mt-4 flex items-start gap-2 rounded-xl bg-rose-500/10 px-3 py-2.5 text-sm text-rose-300 ring-1 ring-rose-400/25" role="alert">
                <AlertCircle size={16} className="mt-0.5 shrink-0" /> {error}
              </motion.p>
            )}

            <button className="btn-primary group mt-6 w-full !py-3" disabled={busy}>
              {busy ? <Loader2 size={18} className="animate-spin" /> : null}
              {isSignup ? 'Create account' : 'Log in'}
              {!busy && <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" />}
            </button>

            <p className="mt-5 text-center text-sm text-muted">
              {isSignup ? 'Already have an account? ' : 'New to the team? '}
              <Link to={`${isSignup ? '/login' : '/signup'}${params.get('next') ? `?next=${encodeURIComponent(params.get('next'))}` : ''}`} className="font-semibold text-violet-400 hover:underline">
                {isSignup ? 'Log in' : 'Create an account'}
              </Link>
            </p>
            <p className="mt-4 flex items-center justify-center gap-1.5 text-[11px] text-muted">
              <Lock size={11} /> Encrypted session · httpOnly cookie
            </p>
          </div>
        </motion.form>
      </main>
    </div>
  );
}
