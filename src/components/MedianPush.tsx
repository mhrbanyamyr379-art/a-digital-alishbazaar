import { useEffect, useRef } from "react";
import { useRouter } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth";
import {
  getMedianPushBridge,
  parseMedianNotificationOpen,
  registerMedianPushToken,
  type MedianNotificationOpen,
} from "@/lib/median-push";

export function MedianPush() {
  const router = useRouter();
  const { user, profile, loading } = useAuth();
  const openRef = useRef<(event: MedianNotificationOpen) => void>(() => {});
  const syncRef = useRef<() => void>(() => {});
  const pendingRef = useRef<MedianNotificationOpen | null>(null);
  const recentRef = useRef(new Map<string, number>());

  useEffect(() => {
    openRef.current = (event) => {
      if (loading) {
        pendingRef.current = event;
        return;
      }
      const now = Date.now();
      for (const [key, time] of recentRef.current) {
        if (now - time > 5000) recentRef.current.delete(key);
      }
      if (recentRef.current.has(event.eventId)) return;
      recentRef.current.set(event.eventId, now);

      const path = "listingId" in event ? `/listing/${event.listingId}` : `/chat/${event.conversationId}`;
      if (router.state.location.pathname === path) return;
      // The existing protected route preserves this destination through sign-in.
      if ("listingId" in event) {
        void router.navigate({ to: "/listing/$id", params: { id: event.listingId } });
      } else {
        void router.navigate({ to: "/chat/$id", params: { id: event.conversationId } });
      }
    };
    if (!loading && pendingRef.current) {
      const pending = pendingRef.current;
      pendingRef.current = null;
      openRef.current(pending);
    }
  }, [loading, user, router]);

  useEffect(() => {
    const median = getMedianPushBridge(window);
    if (!median) return;
    const listenerId = median.firebaseMessaging.notificationClicked.addListener((payload) => {
      const event = parseMedianNotificationOpen(payload);
      if (event) openRef.current(event);
    });
    median.firebaseMessaging.enableForegroundBanners();
    const resumeId = median.appResumed?.addListener(() => syncRef.current());
    return () => {
      median.firebaseMessaging.notificationClicked.removeListener?.(listenerId);
      // The FCM listener is the durable part; app-resume is only a token refresh hint.
      void resumeId;
    };
  }, []);

  useEffect(() => {
    let active = true;
    const sync = () => {
      if (active && user && profile) void registerMedianPushToken().catch(() => {});
    };
    syncRef.current = sync;
    if (!loading && user && profile) sync();
    const onVisibility = () => {
      if (document.visibilityState === "visible") sync();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      active = false;
      syncRef.current = () => {};
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [loading, user, profile]);

  return null;
}
