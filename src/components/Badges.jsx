import {
  CreditCard,
  ArrowLeftRight,
  Landmark,
  ShieldAlert,
  UserCircle,
  Smartphone,
  Mail,
  MessageCircle,
  Phone,
  MessageSquareText,
} from 'lucide-react';

const priorityStyles = {
  Low: 'text-emerald-400 bg-emerald-400/10 ring-emerald-400/25',
  Medium: 'text-sky-400 bg-sky-400/10 ring-sky-400/25',
  High: 'text-amber-400 bg-amber-400/10 ring-amber-400/25',
  Urgent: 'text-rose-400 bg-rose-500/15 ring-rose-400/40',
};

const statusStyles = {
  Open: 'text-violet-300 bg-violet-500/15 ring-violet-400/30',
  Pending: 'text-amber-300 bg-amber-500/10 ring-amber-400/25',
  Resolved: 'text-emerald-300 bg-emerald-500/10 ring-emerald-400/25',
  Escalated: 'text-rose-300 bg-rose-500/10 ring-rose-400/30',
};

const base = 'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset whitespace-nowrap';

export function PriorityBadge({ priority }) {
  return (
    <span className={`${base} ${priorityStyles[priority]}`}>
      {priority === 'Urgent' && <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-rose-400" />}
      {priority}
    </span>
  );
}

export function StatusBadge({ status }) {
  return <span className={`${base} ${statusStyles[status]}`}>{status}</span>;
}

export const categoryIcons = {
  Cards: CreditCard,
  Transfers: ArrowLeftRight,
  Loans: Landmark,
  Fraud: ShieldAlert,
  Account: UserCircle,
  'Online Banking': Smartphone,
};

export function CategoryTag({ category }) {
  const Icon = categoryIcons[category];
  const fraud = category === 'Fraud';
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-medium ${fraud ? 'text-rose-400' : 'text-muted'}`}>
      <Icon size={13} />
      {category}
    </span>
  );
}

const channelMeta = {
  email: { icon: Mail, label: 'Email' },
  chat: { icon: MessageCircle, label: 'Live chat' },
  phone: { icon: Phone, label: 'Phone' },
  whatsapp: { icon: MessageSquareText, label: 'WhatsApp' },
};

export function ChannelTag({ channel }) {
  const { icon: Icon, label } = channelMeta[channel];
  return (
    <span className="inline-flex items-center gap-1 text-xs text-muted" title={label}>
      <Icon size={13} className={channel === 'whatsapp' ? 'text-emerald-400' : ''} />
      {label}
    </span>
  );
}
