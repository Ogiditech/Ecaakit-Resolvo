import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Bell, Moon, Sun, ShieldAlert, Inbox, CheckCheck, LogOut, PartyPopper } from 'lucide-react';
import Logo from '../Logo';
import Avatar from '../Avatar';
import { useApp } from '../../context/AppContext';
import { timeAgo } from '../../utils/format';

export default function Topbar() {
  const { theme, toggleTheme, agent, updateProfile, logout, unreadCount, notifications, markNotificationsRead, toast } = useApp();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const onClick = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const online = agent.status === 'online';

  const toggleStatus = () =>
    updateProfile({ status: online ? 'away' : 'online' })
      .then((a) => toast(a.status === 'online' ? "You're online — new tickets will reach you." : "You're away — enjoy the break ☕", 'info'))
      .catch(() => {});

  // Leave the protected area first; otherwise the login guard redirects to /login as soon as the session clears.
  const onLogout = async () => {
    navigate('/');
    await logout();
    toast('You have been logged out. See you next shift!', 'info');
  };

  return (
    <header className="sticky top-0 z-30 border-b border-line/10 bg-bg/70 backdrop-blur-xl">
      <div className="flex h-16 items-center gap-3 px-4 md:px-8">
        <div className="lg:hidden">
          <Logo to="/" size={30} compact />
        </div>

        <div className="ml-auto flex items-center gap-2">
          <button onClick={toggleStatus} className="btn-ghost !h-10 !px-3 !py-0 text-xs" aria-label={`Status: ${agent.status}. Click to toggle`}>
            <span className="relative flex h-2.5 w-2.5">
              {online && <span className="absolute inset-0 animate-ping rounded-full bg-emerald-400 opacity-60" />}
              <span className={`relative h-2.5 w-2.5 rounded-full ${online ? 'bg-emerald-400' : 'bg-amber-400'}`} />
            </span>
            <span className="hidden sm:inline">{online ? 'Online' : 'Away'}</span>
          </button>

          <button onClick={toggleTheme} className="btn-ghost !p-2.5" aria-label="Toggle light and dark mode">
            <AnimatePresence mode="wait" initial={false}>
              <motion.span key={theme} initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }}>
                {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
              </motion.span>
            </AnimatePresence>
          </button>

          <div className="relative" ref={ref}>
            <button onClick={() => setOpen((o) => !o)} className="btn-ghost relative !p-2.5" aria-label={`Notifications, ${unreadCount} unread`}>
              <motion.span animate={unreadCount ? { rotate: [0, -14, 12, -8, 0] } : {}} transition={{ duration: 0.8, repeat: Infinity, repeatDelay: 4 }}>
                <Bell size={17} />
              </motion.span>
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white shadow-glow-red">
                  {unreadCount}
                </span>
              )}
            </button>

            <AnimatePresence>
              {open && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.97 }}
                  className="glass fixed inset-x-4 top-16 z-50 overflow-hidden p-0 sm:absolute sm:inset-x-auto sm:right-0 sm:top-12 sm:w-96"
                >
                  <div className="flex items-center justify-between border-b border-line/10 px-4 py-3">
                    <p className="text-sm font-semibold">Waiting for a reply</p>
                    <button onClick={markNotificationsRead} className="inline-flex items-center gap-1 text-xs text-violet-400 hover:underline">
                      <CheckCheck size={14} /> Mark all read
                    </button>
                  </div>
                  {notifications.length === 0 ? (
                    <p className="flex items-center justify-center gap-2 px-4 py-8 text-sm text-muted">
                      <PartyPopper size={16} className="text-violet-400" /> All caught up!
                    </p>
                  ) : (
                    <ul className="max-h-80 overflow-y-auto">
                      {notifications.map((n) => (
                        <li key={`${n.ref}:${n.at}`}>
                          <button
                            onClick={() => {
                              setOpen(false);
                              navigate(`/app/inbox/${n.ref}`);
                            }}
                            className="flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-line/5"
                          >
                            <span className={`mt-0.5 rounded-lg p-1.5 ${n.category === 'Fraud' ? 'bg-rose-500/15 text-rose-400' : 'bg-violet-500/15 text-violet-400'}`}>
                              {n.category === 'Fraud' ? <ShieldAlert size={15} /> : <Inbox size={15} />}
                            </span>
                            <span className="flex-1">
                              <span className="line-clamp-1 text-sm font-medium">{n.title}</span>
                              <span className="text-xs text-muted">
                                {n.ref} · {timeAgo(n.at)}
                              </span>
                            </span>
                            {!n.read && <span className="mt-2 h-2 w-2 rounded-full bg-violet-400" />}
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <Link to="/app/profile" className="ml-1 flex items-center gap-2.5 rounded-xl py-1 pl-1 pr-2 transition hover:bg-line/5" aria-label="Your profile">
            <Avatar name={agent.fullName} size={36} status={agent.status} />
            <span className="hidden text-left leading-tight md:block">
              <span className="block max-w-[10rem] truncate text-sm font-semibold">{agent.fullName}</span>
              <span className="block text-[11px] text-muted">{agent.role}</span>
            </span>
          </Link>

          <button onClick={onLogout} className="btn-ghost !p-2.5" aria-label="Log out" title="Log out">
            <LogOut size={17} />
          </button>
        </div>
      </div>
    </header>
  );
}
