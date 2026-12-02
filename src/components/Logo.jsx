import { useId } from 'react';
import { Link } from 'react-router-dom';

export function LogoMark({ size = 36 }) {
  // Unique per logo: a shared id would resolve to the first logo on the page, which may be hidden (e.g. the desktop sidebar on phones).
  const gradientId = `logo-g-${useId().replace(/:/g, '')}`;
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" className="shrink-0 drop-shadow-[0_4px_14px_rgba(139,92,246,0.55)]">
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#8b5cf6" />
          <stop offset="1" stopColor="#38bdf8" />
        </linearGradient>
      </defs>
      <path d="M32 6C17 6 6 15.6 6 28c0 6.6 3.1 12.5 8.2 16.6L12 57l12.4-6.4c2.4.6 5 .9 7.6.9 15 0 26-9.6 26-22S47 6 32 6z" fill={`url(#${gradientId})`} />
      <path d="M21 29.5l7.5 7.5L44 21.5" fill="none" stroke="#fff" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function Logo({ to = '/', compact = false, size = 34 }) {
  return (
    <Link to={to} className="group inline-flex items-center gap-2.5" aria-label="Ecaakit Resolvo home">
      <LogoMark size={size} />
      {!compact && (
        <span className="flex items-start gap-1">
          <span className="font-display text-[1.35rem] font-extrabold leading-none tracking-tight text-gradient whitespace-nowrap">Ecaakit Resolvo</span>
        </span>
      )}
    </Link>
  );
}
