import { NavLink } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Headphones, ShieldCheck } from 'lucide-react';
import Logo from '../Logo';
import { navItems } from './navItems';
import { useApp } from '../../context/AppContext';

export default function Sidebar() {
  const { counts, agent } = useApp();
  const openCount = counts.Open;
  const shift = agent.shift;

  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-line/10 bg-surface/60 px-4 py-6 backdrop-blur-xl lg:flex">
      <div className="px-2">
        <Logo to="/" />
      </div>

      <nav className="mt-10 flex flex-1 flex-col gap-1">
        <p className="label mb-2 px-3">Workspace</p>
        {navItems.map(({ to, label, icon: Icon, end, badge }) => (
          <NavLink key={to} to={to} end={end} className="relative">
            {({ isActive }) => (
              <div
                className={`relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive ? 'text-ink' : 'text-muted hover:bg-line/5 hover:text-ink'
                }`}
              >
                {isActive && (
                  <motion.div
                    layoutId="sidebar-active"
                    className="absolute inset-0 rounded-xl border border-violet-400/25 bg-gradient-to-r from-violet-500/20 to-sky-500/5"
                    transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                  />
                )}
                <Icon size={18} className={`relative ${isActive ? 'text-violet-400' : ''}`} />
                <span className="relative flex-1">{label}</span>
                {badge === 'open' && openCount > 0 && (
                  <span className="relative rounded-full bg-violet-500 px-2 py-0.5 text-[10px] font-bold text-white">{openCount}</span>
                )}
              </div>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="glass relative overflow-hidden p-4">
        <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-violet-500/30 blur-2xl" />
        <div className="relative flex items-center gap-2 text-sm font-semibold">
          <Headphones size={16} className="text-sky-400" /> {shift} shift live
        </div>
        <p className="relative mt-1 text-xs text-muted">3 regions covering 24/7 · next handover 22:00</p>
        <div className="relative mt-3 flex items-center gap-1.5 text-[11px] text-emerald-400">
          <ShieldCheck size={13} /> PCI-DSS · data masked
        </div>
      </div>
    </aside>
  );
}
