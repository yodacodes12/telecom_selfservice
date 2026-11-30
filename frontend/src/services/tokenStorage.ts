const KEY = 'telecare.session';

/**
 * Phase 1 keeps the JWT in sessionStorage (cleared when the tab closes).
 * A later phase can move to httpOnly refresh cookies without touching callers.
 */
export const tokenStorage = {
  get: (): string | null => sessionStorage.getItem(KEY),
  set: (token: string) => sessionStorage.setItem(KEY, token),
  clear: () => sessionStorage.removeItem(KEY),
};
