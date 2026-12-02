export const timeAgo = (date) => {
  const minutes = (Date.now() - new Date(date).getTime()) / 60000;
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${Math.round(minutes)}m ago`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)}h ago`;
  return `${Math.floor(minutes / 1440)}d ago`;
};

/** Seconds → { value, suffix, decimals } for AnimatedCounter (47s, 12.5m, 3.2h). */
export const duration = (sec) => {
  if (sec < 120) return { value: sec, suffix: 's', decimals: 0 };
  if (sec < 7200) return { value: sec / 60, suffix: 'm', decimals: sec < 600 ? 1 : 0 };
  return { value: sec / 3600, suffix: 'h', decimals: 1 };
};

export const compact = (n) =>
  n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1)}M` : n >= 1000 ? `${(n / 1000).toFixed(1)}k` : `${n}`;

export const initials = (name) =>
  name
    .split(' ')
    .filter(Boolean)
    .map((p) => p[0])
    .slice(0, 2)
    .join('');

const AVATAR_GRADIENTS = [
  'from-violet-500 to-fuchsia-500',
  'from-sky-500 to-cyan-400',
  'from-amber-500 to-orange-500',
  'from-emerald-500 to-teal-400',
  'from-rose-500 to-pink-500',
  'from-indigo-500 to-violet-500',
  'from-cyan-500 to-blue-500',
  'from-fuchsia-500 to-purple-500',
  'from-lime-500 to-emerald-500',
  'from-orange-500 to-rose-500',
];

/** Stable avatar gradient for a name. */
export const colorFor = (name = '') => {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return AVATAR_GRADIENTS[h % AVATAR_GRADIENTS.length];
};
