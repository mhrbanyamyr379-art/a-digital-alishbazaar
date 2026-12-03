type ShareFallback = { data: ShareData; completed: () => void };
let current: ShareFallback | null = null;
const listeners = new Set<() => void>();
export const shareFallbackStore = {
  subscribe(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener); }; },
  getSnapshot: () => current,
  getServerSnapshot: () => null,
  open(data: ShareData, completed: () => void) {
    current = { data, completed };
    listeners.forEach((listener) => listener());
  },
  close() { current = null; listeners.forEach((listener) => listener()); },
};