import { clsx } from 'clsx';
import { Radio, X } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import type { Portal } from '../../routes/navigation';

interface SidebarProps {
  portal: Portal;
  open: boolean;
  onClose: () => void;
}

/** Light "Slate & Indigo" sidebar shared by every portal. */
export function Sidebar({ portal, open, onClose }: SidebarProps) {
  return (
    <>
      {/* Mobile backdrop */}
      <div
        className={clsx(
          'fixed inset-0 z-30 bg-slate-900/40 backdrop-blur-sm transition-opacity lg:hidden',
          open ? 'opacity-100' : 'pointer-events-none opacity-0',
        )}
        onClick={onClose}
        aria-hidden
      />
      <aside
        className={clsx(
          'app-sidebar fixed inset-y-0 left-0 z-40 flex w-64 flex-col transition-transform lg:translate-x-0',
          open ? 'translate-x-0' : '-translate-x-full',
        )}
        aria-label={`${portal.name} navigation`}
      >
        <div className="flex h-16 items-center justify-between gap-2 border-b border-slate-100 px-5">
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-lg bg-[#4338CA] text-white">
              <Radio className="h-5 w-5" aria-hidden />
            </span>
            <div className="leading-tight">
              <p className="text-sm font-semibold text-slate-900">TeleCare</p>
              <p className="text-[11px] text-slate-500">{portal.name}</p>
            </div>
          </div>
          <button
            className="focus-ring rounded p-1 text-slate-500 hover:text-slate-900 lg:hidden"
            onClick={onClose}
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {portal.nav.map(({ label, to, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end
              onClick={onClose}
              className={({ isActive }) =>
                clsx(
                  'focus-ring flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                  isActive
                    ? 'app-nav-active shadow-sm ring-1 ring-inset ring-indigo-100'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900',
                )
              }
            >
              <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden />
              {label}
            </NavLink>
          ))}
        </nav>

        {/* Left padding leaves room for the round "Sample" button in the corner. */}
        <div className="border-t border-slate-100 py-4 pl-20 pr-5 text-[11px] text-slate-500">
          {portal.key === 'admin' ? 'Module 6 · Product Admin Console' : 'Phase 1 foundation · mock integrations'}
        </div>
      </aside>
    </>
  );
}
