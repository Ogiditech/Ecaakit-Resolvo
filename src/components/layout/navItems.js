import { LayoutDashboard, Inbox, BookOpen, Users, Star, UserCircle } from 'lucide-react';

export const navItems = [
  { to: '/app', label: 'Dashboard', short: 'Home', icon: LayoutDashboard, end: true },
  { to: '/app/inbox', label: 'Ticket Inbox', short: 'Inbox', icon: Inbox, badge: 'open' },
  { to: '/app/knowledge', label: 'Knowledge Base', short: 'Help', icon: BookOpen },
  { to: '/app/team', label: 'Team Performance', short: 'Team', icon: Users },
  { to: '/app/feedback', label: 'Customer Feedback', short: 'Reviews', icon: Star },
  { to: '/app/profile', label: 'Profile & Settings', short: 'Me', icon: UserCircle },
];
