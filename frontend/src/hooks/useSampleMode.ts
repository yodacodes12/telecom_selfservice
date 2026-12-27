import { useSyncExternalStore } from 'react';
import { sampleMode } from '../services/sampleMode';

/** True while the "Sample" button is switched on. */
export function useSampleMode(): boolean {
  return useSyncExternalStore(sampleMode.subscribe, sampleMode.isEnabled, sampleMode.isEnabled);
}

/** Returns `sample` while sample mode is on, otherwise `empty` (an empty list by default). */
export function useSampleData<T>(sample: T[]): T[];
export function useSampleData<T>(sample: T, empty: T): T;
export function useSampleData<T>(sample: T, empty?: T): T {
  const on = useSampleMode();
  if (on) return sample;
  return (empty ?? ([] as unknown as T)) as T;
}
