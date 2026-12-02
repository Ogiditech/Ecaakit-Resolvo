import { Navigate, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { LogoMark } from './Logo';
import { useApp } from '../context/AppContext';

export function Splash() {
  return (
    <div className="ambient flex min-h-dvh items-center justify-center">
      <motion.div animate={{ scale: [1, 1.08, 1], opacity: [0.7, 1, 0.7] }} transition={{ duration: 1.6, repeat: Infinity }}>
        <LogoMark size={56} />
      </motion.div>
    </div>
  );
}

export default function RequireAuth({ children }) {
  const { agent, authLoading } = useApp();
  const location = useLocation();
  if (authLoading) return <Splash />;
  if (!agent) return <Navigate to={`/login?next=${encodeURIComponent(location.pathname + location.search)}`} replace />;
  return children;
}
