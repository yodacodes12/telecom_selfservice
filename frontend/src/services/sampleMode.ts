/**
 * Sample-data switch shared by the whole app. Off on every page load: sample
 * data shows only after someone presses the "Sample" button. While it is on,
 * API requests carry the X-Sample-Data header so the backend answers from its
 * sample data set instead of the real one.
 */
type Listener = () => void;

let enabled = false;
const listeners = new Set<Listener>();

export const SAMPLE_HEADER = 'X-Sample-Data';

export const sampleMode = {
  isEnabled: () => enabled,
  set(next: boolean) {
    if (next === enabled) return;
    enabled = next;
    listeners.forEach((fn) => fn());
  },
  toggle() {
    sampleMode.set(!enabled);
  },
  subscribe(fn: Listener) {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  },
};
