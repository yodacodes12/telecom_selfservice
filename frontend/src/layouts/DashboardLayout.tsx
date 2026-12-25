import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from '../components/layout/Sidebar';
import { Topbar } from '../components/layout/Topbar';
import type { Portal } from '../routes/navigation';

/** Shared shell for all three portals; the portal supplies its navigation. */
export function DashboardLayout({ portal }: { portal: Portal }) {
  const [navOpen, setNavOpen] = useState(false);
  return (
    <div className={portal.key === 'admin' ? 'admin-theme min-h-screen' : 'min-h-screen'}>
      <Sidebar portal={portal} open={navOpen} onClose={() => setNavOpen(false)} />
      <div className="lg:pl-64">
        <Topbar onMenu={() => setNavOpen(true)} />
        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
