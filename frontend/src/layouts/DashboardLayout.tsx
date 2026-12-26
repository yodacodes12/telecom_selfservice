import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { SampleDataButton } from '../components/layout/SampleDataButton';
import { Sidebar } from '../components/layout/Sidebar';
import { Topbar } from '../components/layout/Topbar';
import { useSampleMode } from '../hooks/useSampleMode';
import type { Portal } from '../routes/navigation';

/** Shared shell for all three portals; the portal supplies its navigation. */
export function DashboardLayout({ portal }: { portal: Portal }) {
  const [navOpen, setNavOpen] = useState(false);
  const sampleOn = useSampleMode();
  return (
    <div className="app-theme min-h-screen">
      <Sidebar portal={portal} open={navOpen} onClose={() => setNavOpen(false)} />
      <div className="lg:pl-64">
        <Topbar onMenu={() => setNavOpen(true)} />
        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {/* Remount the page when sample mode changes so it reloads its data. */}
          <Outlet key={sampleOn ? 'sample' : 'live'} />
        </main>
      </div>
      <SampleDataButton />
    </div>
  );
}
