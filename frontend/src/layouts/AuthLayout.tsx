import { Radio } from 'lucide-react';
import type { ReactNode } from 'react';

export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-brand-950 lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div
          className="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-brand-600/30 blur-3xl"
          aria-hidden
        />
        <div
          className="absolute -bottom-32 -left-16 h-96 w-96 rounded-full bg-teal-500/20 blur-3xl"
          aria-hidden
        />
        <div className="relative flex items-center gap-3 text-white">
          <span className="grid h-10 w-10 place-items-center rounded-lg bg-brand-600">
            <Radio className="h-5 w-5" />
          </span>
          <span className="text-lg font-semibold">TeleCare</span>
        </div>
        <div className="relative">
          <h2 className="text-3xl font-semibold leading-tight text-white">
            Self-care for every connection.
          </h2>
          <p className="mt-3 max-w-md text-brand-200">
            Manage plans, usage, recharges and bills — and give care agents and product teams one
            shared view of the customer.
          </p>
        </div>
        <p className="relative text-xs text-brand-300">Demo environment · fictional data only</p>
      </div>
      <div className="flex items-center justify-center px-4 py-12 sm:px-8">{children}</div>
    </div>
  );
}
