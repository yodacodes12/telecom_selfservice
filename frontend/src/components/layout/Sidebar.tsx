import { clsx } from 'clsx';
import { Radio, X } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import type { Portal } from '../../routes/navigation';

interface SidebarProps {
  portal: Portal;
  open: boolean;
  onClose: () => void;
}

export function Sidebar({ portal, open, onClose }: SidebarProps) {
  const isAdmin = portal.key === 'admin';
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
          'fixed inset-y-0 left-0 z-40 flex w-64 flex-col transition-transform lg:translate-x-0',
          isAdmin ? 'admin-sidebar' : 'bg-brand-950 text-brand-100',
          open ? 'translate-x-0' : '-translate-x-full',
        )}
        aria-label={`${portal.name} navigation`}
      >
        <div
          className={clsx(
            'flex h-16 items-center justify-between gap-2 px-5',
            isAdmin && 'border-b border-slate-100',
          )}
        >
          <div className="flex items-center gap-2.5">
            <span
              className={clsx(
                'grid h-9 w-9 place-items-center rounded-lg text-white',
                isAdmin ? 'bg-[#4338CA]' : 'bg-brand-600',
              )}
            >
              <Radio className="h-5 w-5" aria-hidden />
            </span>
            <div className="leading-tight">
              <p className={clsx('text-sm font-semibold', isAdmin ? 'text-slate-900' : 'text-white')}>
                TeleCare
              </p>
              <p className={clsx('text-[11px]', isAdmin ? 'text-slate-500' : 'text-brand-300')}>
                {portal.name}
              </p>
            </div>
          </div>
          <button
            className={clsx(
              'focus-ring rounded p-1 lg:hidden',
              isAdmin ? 'text-slate-500 hover:text-slate-900' : 'text-brand-300 hover:text-white',
            )}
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
                    ? isAdmin
                      ? 'admin-nav-active shadow-sm ring-1 ring-inset ring-indigo-100'
                      : 'bg-brand-600 text-white shadow-sm'
                    : isAdmin
                      ? 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                      : 'text-brand-200 hover:bg-white/5 hover:text-white',
                )
              }
            >
              <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden />
              {label}
            </NavLink>
          ))}
        </nav>

        <div
          className={clsx(
            'border-t px-5 py-4 text-[11px]',
            isAdmin ? 'border-slate-100 text-slate-500' : 'border-white/10 text-brand-300',
          )}
        >
          {isAdmin ? 'Module 6 · Product Admin Console' : 'Phase 1 foundation · mock integrations'}
        </div>
      </aside>
    </>
  );
}
