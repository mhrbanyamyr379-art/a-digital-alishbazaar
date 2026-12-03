import { nativeShare } from "@/lib/share";
import { shareFallbackStore } from "@/lib/share-fallback";

// Shared by every Share button, not just repeated taps on one control.
let busy = false;

export function useShare() {
  return async (data: ShareData, onSuccess?: () => void | Promise<unknown>) => {
    if (busy || shareFallbackStore.getSnapshot()) return;
    busy = true;
    const completed = () => { void Promise.resolve().then(onSuccess).catch(() => {}); };
    try {
      const result = await nativeShare(data);
      // Median exposes no dismissal callback. Debounce the handoff, without
      // claiming completion or waiting forever for an undocumented event.
      if (result === "opened") await new Promise((resolve) => setTimeout(resolve, 1500));
      if (result === "shared") completed();
      if (result === "failed" || result === "unsupported") shareFallbackStore.open(data, completed);
    } finally { busy = false; }
  };
}