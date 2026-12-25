import {
  BadgePercent,
  CalendarClock,
  ClipboardList,
  CreditCard,
  Gauge,
  Gift,
  Headphones,
  History,
  LayoutDashboard,
  Layers,
  ListChecks,
  MessageSquareWarning,
  PackagePlus,
  Search,
  Settings,
  ShieldCheck,
  Smartphone,
  UserRound,
  Users,
  Wallet,
} from 'lucide-react';
import type { Role } from '../types/auth';
import type { NavItem } from '../types/navigation';

export const CUSTOMER_NAV: NavItem[] = [
  { label: 'Dashboard', to: '/customer', icon: LayoutDashboard },
  { label: 'My Connections', to: '/customer/connections', icon: Smartphone },
  { label: 'Usage', to: '/customer/usage', icon: Gauge },
  { label: 'Plans', to: '/customer/plans', icon: Layers },
  { label: 'Recharge & Bills', to: '/customer/billing', icon: Wallet },
  { label: 'Add-ons', to: '/customer/addons', icon: PackagePlus },
  { label: 'Support', to: '/customer/support', icon: Headphones },
];

export const AGENT_NAV: NavItem[] = [
  { label: 'Agent Dashboard', to: '/agent', icon: LayoutDashboard },
  { label: 'Customer Search', to: '/agent/customers', icon: Search },
  { label: 'Customer Details', to: '/agent/customers/details', icon: UserRound },
  { label: 'Service Requests', to: '/agent/service-requests', icon: ClipboardList },
  { label: 'Complaints', to: '/agent/complaints', icon: MessageSquareWarning },
  { label: 'Goodwill Credits', to: '/agent/goodwill-credits', icon: Gift },
];

export const ADMIN_NAV: NavItem[] = [
  { label: 'Admin Dashboard', to: '/admin', icon: LayoutDashboard },
  { label: 'Plan Management', to: '/admin/plans', icon: Layers },
  { label: 'Add-on Management', to: '/admin/addons', icon: BadgePercent },
  { label: 'Eligibility Rules', to: '/admin/eligibility', icon: ListChecks },
  { label: 'Launches & Simulator', to: '/admin/launches', icon: CalendarClock },
  { label: 'Users & Roles', to: '/admin/users', icon: Users },
  { label: 'System Settings', to: '/admin/settings', icon: Settings },
  { label: 'Audit Logs', to: '/admin/audit-logs', icon: History },
];

export interface Portal {
  key: 'customer' | 'agent' | 'admin';
  name: string;
  basePath: string;
  roles: Role[];
  nav: NavItem[];
  icon: typeof ShieldCheck;
}

export const PORTALS: Portal[] = [
  {
    key: 'customer',
    name: 'Customer Portal',
    basePath: '/customer',
    roles: ['CUSTOMER'],
    nav: CUSTOMER_NAV,
    icon: Smartphone,
  },
  {
    key: 'agent',
    name: 'Care Agent Console',
    basePath: '/agent',
    roles: ['AGENT', 'SUPERVISOR'],
    nav: AGENT_NAV,
    icon: Headphones,
  },
  {
    key: 'admin',
    name: 'Product Admin Console',
    basePath: '/admin',
    roles: ['PRODUCT_ADMIN'],
    nav: ADMIN_NAV,
    icon: CreditCard,
  },
];

export function portalForRole(role: Role): Portal {
  return PORTALS.find((p) => p.roles.includes(role)) ?? PORTALS[0];
}

/** Landing page after login for each role. */
export function homePathForRole(role: Role): string {
  return portalForRole(role).basePath;
}

export const ROLE_LABELS: Record<Role, string> = {
  CUSTOMER: 'Customer',
  AGENT: 'Care Agent',
  SUPERVISOR: 'Care Supervisor',
  PRODUCT_ADMIN: 'Product Admin',
};
