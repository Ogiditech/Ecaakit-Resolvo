import { useLocation, useOutlet } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import BottomNav from './BottomNav';

export default function AppLayout() {
  const location = useLocation();
  // Capture the outlet element so the exiting page keeps its own content during the transition.
  const outlet = useOutlet();
  return (
    <div className="ambient min-h-dvh">
      <Sidebar />
      <div className="lg:pl-64">
        <Topbar />
        <AnimatePresence mode="wait">
          <motion.main
            key={location.pathname}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="mx-auto max-w-7xl px-4 pb-safe pt-6 md:px-8 lg:pb-12"
          >
            {outlet}
          </motion.main>
        </AnimatePresence>
        <footer className="hidden px-8 pb-6 text-xs text-muted lg:block">
          © {new Date().getFullYear()} Ecaakit Resolvo · Always on. Always secure.
        </footer>
      </div>
      <BottomNav />
    </div>
  );
}
