import { clsx } from 'clsx';
import { useSampleMode } from '../../hooks/useSampleMode';
import { sampleMode } from '../../services/sampleMode';

/** Small round toggle in the bottom-left corner that fills pages with sample data. */
export function SampleDataButton() {
  const on = useSampleMode();
  return (
    <button
      type="button"
      onClick={() => sampleMode.toggle()}
      aria-pressed={on}
      title={on ? 'Showing sample data. Click to hide it.' : 'Fill pages with sample data'}
      className={clsx(
        'focus-ring fixed bottom-4 left-4 z-50 grid h-12 w-12 place-items-center rounded-full border text-[10px] font-semibold uppercase tracking-wide shadow-sm transition',
        on
          ? 'border-indigo-600 bg-indigo-600 text-white opacity-100'
          : 'border-slate-200 bg-white text-slate-500 opacity-60 hover:opacity-100',
      )}
    >
      Sample
    </button>
  );
}
