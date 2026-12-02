import { NavLink } from 'react-router-dom';
import { motion } from 'framer-motion';
import { navItems } from './navItems';
import { useApp } from '../../context/AppContext';

export default function BottomNav() {
  const { counts } = useApp();
  const openCount = counts.Open;

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line/10 bg-surface/80 backdrop-blur-xl lg:hidden"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <div className="mx-auto grid max-w-lg grid-cols-6">
        {navItems.map(({ to, short, icon: Icon, end, badge }) => (
          <NavLink key={to} to={to} end={end} className="relative flex flex-col items-center gap-1 py-2.5">
            {({ isActive }) => (
              <>
                {isActive && (
                  <motion.span
                    layoutId="bottom-active"
                    className="absolute top-0 h-0.5 w-8 rounded-full bg-gradient-to-r from-violet-500 to-sky-400"
                  />
                )}
                <span className="relative">
                  <Icon size={20} className={isActive ? 'text-violet-400' : 'text-muted'} />
                  {badge === 'open' && openCount > 0 && (
                    <span className="absolute -right-2.5 -top-1.5 rounded-full bg-violet-500 px-1.5 text-[9px] font-bold leading-4 text-white">
                      {openCount}
                    </span>
                  )}
                </span>
                <span className={`text-[10px] font-medium ${isActive ? 'text-ink' : 'text-muted'}`}>{short}</span>
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
