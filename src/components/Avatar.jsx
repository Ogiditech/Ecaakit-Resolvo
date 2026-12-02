import { initials as toInitials } from '../utils/format';

const statusColor = { online: 'bg-emerald-400', away: 'bg-amber-400', offline: 'bg-slate-500' };

export default function Avatar({ name, color = 'from-violet-500 to-sky-400', size = 40, status, ring = false }) {
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <div
        className={`flex h-full w-full items-center justify-center rounded-full bg-gradient-to-br ${color} font-display font-bold text-white ${ring ? 'ring-2 ring-violet-400/60 ring-offset-2 ring-offset-bg' : ''}`}
        style={{ fontSize: size * 0.36 }}
      >
        {toInitials(name)}
      </div>
      {status && (
        <span className="absolute -bottom-0.5 -right-0.5 flex" style={{ width: size * 0.32, height: size * 0.32 }}>
          {status === 'online' && <span className="absolute inset-0 animate-pulse-ring rounded-full bg-emerald-400" />}
          <span className={`relative h-full w-full rounded-full border-2 border-bg ${statusColor[status]}`} />
        </span>
      )}
    </div>
  );
}
