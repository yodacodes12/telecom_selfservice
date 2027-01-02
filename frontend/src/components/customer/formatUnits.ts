import type { UsageMeterData } from '../../types/api';

/** Formats an amount in the meter's unit: MB becomes GB at 1 GB and above. */
export function formatUnits(value: number, unit: UsageMeterData['unit']): string {
  if (unit === 'MB') {
    if (value >= 1024) {
      const gb = value / 1024;
      return `${gb >= 100 ? Math.round(gb) : Number(gb.toFixed(1))} GB`;
    }
    return `${Math.round(value)} MB`;
  }
  const n = Math.round(value).toLocaleString('en-IN');
  return unit === 'MIN' ? `${n} min` : `${n} SMS`;
}
