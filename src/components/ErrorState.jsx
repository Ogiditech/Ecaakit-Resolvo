import { DatabaseZap, ServerCrash, WifiOff, RefreshCw, Settings2 } from 'lucide-react';
import EmptyState from './EmptyState';

const copy = {
  database_unreachable: {
    icon: DatabaseZap,
    title: "Can't reach the database",
    text: "Ecaakit Resolvo couldn't connect to the Neon database. Check your internet connection — we'll be right here when it's back.",
  },
  database_not_configured: {
    icon: Settings2,
    title: 'Database not set up yet',
    text: 'Add DATABASE_URL to your .env file, run "npm run db:setup", then restart "npm run dev".',
  },
  network: {
    icon: WifiOff,
    title: 'Server not responding',
    text: 'The Ecaakit Resolvo API isn\'t running. Start it with "npm run dev" and try again.',
  },
};

export default function ErrorState({ error, onRetry }) {
  const c = copy[error?.code] || { icon: ServerCrash, title: 'Something went wrong', text: error?.message || 'Please try again in a moment.' };
  return (
    <EmptyState
      icon={c.icon}
      title={c.title}
      text={c.text}
      action={
        onRetry && (
          <button onClick={onRetry} className="btn-primary">
            <RefreshCw size={16} /> Try again
          </button>
        )
      }
    />
  );
}
