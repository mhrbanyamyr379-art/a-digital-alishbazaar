import { useEffect, useRef, useState, type ImgHTMLAttributes } from "react";
import { ImageOff } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { immediatePhotoSource } from "@/lib/public-photo";
import { useNetworkProfile } from "@/lib/network-profile";
import { cn } from "@/lib/utils";
import { chatPhotoUrl } from "@/lib/chat-photo";
import { useAuth } from "@/lib/auth";

interface Props extends Omit<ImgHTMLAttributes<HTMLImageElement>, "src"> {
  bucket: "listings" | "avatars" | "chat-images";
  path?: string | null;
  fallbackClassName?: string;
  variant?: "original" | "card";
}

export function StorageImage({ bucket, path, alt = "", className, fallbackClassName, variant = "original", ...rest }: Props) {
  const key = `${bucket}/${path ?? ""}/${variant}`;
  const [resolved, setResolved] = useState<{ key: string; url: string } | null>(null);
  const [failedKey, setFailedKey] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);
  const triedOwner = useRef<string | null>(null);
  const currentKey = useRef(key);
  currentKey.current = key;
  const imageRef = useRef<HTMLImageElement | null>(null);
  const profile = useNetworkProfile();
  const [visibleKey, setVisibleKey] = useState<string | null>(null);
  const { user } = useAuth();
  const privateKey = `${key}/${user?.id ?? "signed-out"}`;
  const resolvedKey = bucket === "chat-images" ? privateKey : key;
  const src = resolved?.key === resolvedKey ? resolved.url : bucket === "chat-images" ? null : immediatePhotoSource(bucket, path, variant);

  useEffect(() => {
    if (profile !== "fast" || rest.loading === "eager" || !imageRef.current || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting) {
        setVisibleKey(key);
        observer.disconnect();
      }
    }, { rootMargin: "400px" });
    observer.observe(imageRef.current);
    return () => observer.disconnect();
  }, [profile, key, rest.loading, src]);

  useEffect(() => {
    const reconnect = () => {
      if (failedKey !== key) return;
      triedOwner.current = null;
      setFailedKey(null);
      setRetry((n) => n + 1);
    };
    window.addEventListener("online", reconnect);
    return () => window.removeEventListener("online", reconnect);
  }, [failedKey, key]);

  useEffect(() => () => {
    if (resolved?.url.startsWith("blob:")) URL.revokeObjectURL(resolved.url);
  }, [resolved]);

  const handleError = async () => {
    if (!navigator.onLine || bucket === "chat-images" || !path || triedOwner.current === key) return setFailedKey(key);
    triedOwner.current = key;
    // Owners can still preview drafts/unselected uploads with their own access.
    const { data: { session } } = await supabase.auth.getSession();
    if (currentKey.current !== key) return;
    if (session?.user.id !== path.split("/")[0]) return setFailedKey(key);
    const { data, error } = await supabase.storage.from(bucket).download(path);
    if (currentKey.current !== key) return;
    if (error || !data) return setFailedKey(key);
    setResolved({ key, url: URL.createObjectURL(data) });
  };

  useEffect(() => {
    if (bucket !== "chat-images" || !path || !user) return;
    let cancelled = false;
    let objectUrl: string | null = null;
    const controller = new AbortController();
    const load = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (cancelled) return;
        if (!session || session.user.id !== user.id) throw new Error("Photo unavailable");
        const response = await fetch(chatPhotoUrl(path), {
          headers: { Authorization: `Bearer ${session.access_token}` },
          cache: "no-store", signal: controller.signal,
        });
        if (!response.ok) throw new Error("Photo unavailable");
        const blob = await response.blob();
        if (cancelled) return;
        objectUrl = URL.createObjectURL(blob);
        setFailedKey(null);
        setResolved({ key: privateKey, url: objectUrl });
      } catch {
        if (!cancelled) setFailedKey(key);
      }
    };
    void load();
    return () => {
      cancelled = true;
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [bucket, path, key, privateKey, user?.id, retry]);

  if (failedKey === key || !path) {
    return (
      <div
        className={cn(
          "flex h-full w-full items-center justify-center bg-muted text-muted-foreground",
          className,
          fallbackClassName,
        )}
        aria-label={alt || "image unavailable"}
      >
        <ImageOff className="size-6 opacity-40" />
      </div>
    );
  }

  if (!src) {
    return <div className={cn("h-full w-full animate-pulse bg-muted", className)} />;
  }

  // Lazy + async by default; callers pass loading="eager" (and optionally
  // fetchPriority="high") for above-the-fold images, which overrides these.
  return (
    <img
      {...rest}
      key={retry}
      ref={imageRef}
      src={src}
      alt={alt}
      className={className}
      loading={rest.loading ?? (profile === "fast" && visibleKey === key ? "eager" : "lazy")}
      decoding={rest.decoding ?? "async"}
      onError={() => { void handleError(); }}
    />
  );
}
