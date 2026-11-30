import { Construction } from 'lucide-react';

/** Marks a screen whose business functionality arrives in a later phase. */
export function PhaseNotice({ phase, children }: { phase: number; children: string }) {
  return (
    <div className="mb-6 flex items-start gap-3 rounded-xl border border-dashed border-brand-200 bg-brand-50/50 px-4 py-3 text-sm text-brand-900">
      <Construction className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" aria-hidden />
      <p>
        <span className="font-semibold">Planned for Phase {phase}.</span> {children} Figures shown
        are illustrative preview data.
      </p>
    </div>
  );
}
