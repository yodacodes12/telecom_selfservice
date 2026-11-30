import { Bell, LogOut, Menu } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useNotify } from '../../hooks/useNotify';
import { ROLE_LABELS } from '../../routes/navigation';

export function Topbar({ onMenu }: { onMenu: () => void }) {
  const { user, logout } = useAuth();
  const notify = useNotify();
  const initials =
    user?.fullName
      .split(' ')
      .map((p) => p[0])
      .slice(0, 2)
      .join('') ?? '?';

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-slate-200 bg-white/90 px-4 backdrop-blur sm:px-6">
      <button
        className="focus-ring rounded-lg p-2 text-slate-500 hover:bg-slate-100 lg:hidden"
        onClick={onMenu}
        aria-label="Open navigation"
      >
        <Menu className="h-5 w-5" />
      </button>
      <div className="flex-1" />
      <button
        className="focus-ring relative rounded-lg p-2 text-slate-500 hover:bg-slate-100"
        aria-label="Notifications"
        onClick={() =>
          notify(
            'info',
            'No new notifications',
            'Alerts arrive with the notifications module in Phase 3.',
          )
        }
      >
        <Bell className="h-5 w-5" />
        <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-accent-500" aria-hidden />
      </button>
      <div className="flex items-center gap-3 border-l border-slate-200 pl-3">
        <span
          className="grid h-9 w-9 place-items-center rounded-full bg-brand-100 text-sm font-semibold text-brand-700"
          aria-hidden
        >
          {initials}
        </span>
        <div className="hidden leading-tight sm:block">
          <p className="text-sm font-medium text-slate-900">{user?.fullName}</p>
          <p className="text-xs text-slate-500">{user ? ROLE_LABELS[user.role] : ''}</p>
        </div>
        <button
          className="focus-ring rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-rose-600"
          onClick={logout}
          aria-label="Sign out"
          title="Sign out"
        >
          <LogOut className="h-5 w-5" />
        </button>
      </div>
    </header>
  );
}
