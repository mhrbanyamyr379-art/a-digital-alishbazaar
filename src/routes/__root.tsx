import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { lazy, Suspense, useEffect, useState, type ReactNode } from "react";
import { useNetworkProfile } from "@/lib/network-profile";

// The assistant pulls in large chat/markdown libraries; load it only after the
// page is idle so slow 3G/4G connections show listings first.
const AssistantWidget = lazy(() =>
  import("@/components/AssistantWidget").then((m) => ({ default: m.AssistantWidget })),
);

function DeferredAssistant() {
  const [ready, setReady] = useState(false);
  const network = useNetworkProfile();
  const onExplore = useRouterState({ select: (s) => s.location.pathname.startsWith("/explore") });
  useEffect(() => {
    if (ready || onExplore) return;
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void };
    if (w.requestIdleCallback) {
      const id = w.requestIdleCallback(() => setReady(true), { timeout: network === "fast" ? 1000 : 4000 });
      return () => w.cancelIdleCallback?.(id);
    }
    const id = setTimeout(() => setReady(true), network === "fast" ? 0 : 2500);
    return () => clearTimeout(id);
  }, [network, ready, onExplore]);
  if (!ready || onExplore) return null;
  return (
    <Suspense fallback={null}>
      <AssistantWidget />
    </Suspense>
  );
}
import { Toaster } from "sonner";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { I18nProvider, useI18n, tStandalone } from "@/lib/i18n";
import { AuthProvider } from "@/lib/auth";
import { ThemeProvider } from "@/lib/theme";
import { OfflineBanner } from "@/components/OfflineBanner";
import { ShareFallback } from "@/components/ShareFallback";
import { WelcomeScreen } from "@/components/WelcomeScreen";
import { registerServiceWorker } from "@/lib/register-sw";

function NotFoundComponent() {
  const { t } = useI18n();
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="font-display text-7xl font-black text-primary">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">{t("pageNotFound")}</h2>
        <p className="mt-2 text-sm text-muted-foreground">{t("pageNotFoundDesc")}</p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            {t("goHome")}
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">{tStandalone("pageLoadFailed")}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{tStandalone("pageLoadFailedDesc")}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            {tStandalone("retry")}
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            {tStandalone("goHome")}
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover" },
      { title: "Alish — Buy & Sell across Afghanistan" },
      {
        name: "description",
        content:
          "Alish is Afghanistan's trusted online marketplace. Buy and sell cars, property, phones, electronics and more across all 34 provinces. Dari, Pashto & English.",
      },
      { name: "author", content: "Alish" },
      { name: "theme-color", content: "#ffffff" },
      { name: "mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-title", content: "Alish" },
      { name: "google-site-verification", content: "IG-H3nn8dKbD3JoQFxLkuk2BscK4Hrw5RacNGsYH9B8" },
      { property: "og:title", content: "Alish — Buy & Sell across Afghanistan" },
      {
        property: "og:description",
        content: "Alish is Afghanistan's trusted online marketplace. Buy and sell cars, property, phones, electronics and more across all 34 provinces. Dari, Pashto & English.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Alish — Buy & Sell across Afghanistan" },
      { name: "twitter:description", content: "Alish is Afghanistan's trusted online marketplace. Buy and sell cars, property, phones, electronics and more across all 34 provinces. Dari, Pashto & English." },
      { property: "og:image", content: "https://pub-bb2e103a32db4e198524a2e9ed8f35b4.r2.dev/3f0b7e16-617d-424c-a4b3-cbc22ff7c31d/id-preview-a448862e--ac0b5238-a7f7-44e5-b6d4-f5b26dd75109.lovable.app-1783843727305.png" },
      { name: "twitter:image", content: "https://pub-bb2e103a32db4e198524a2e9ed8f35b4.r2.dev/3f0b7e16-617d-424c-a4b3-cbc22ff7c31d/id-preview-a448862e--ac0b5238-a7f7-44e5-b6d4-f5b26dd75109.lovable.app-1783843727305.png" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", type: "image/png", href: "/favicon.png" },
      { rel: "manifest", href: "/manifest.json" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Inter:ital,opsz,wght@0,14..32,100..900;1,14..32,100..900&family=JetBrains+Mono:wght@400;500&family=Vazirmatn:wght@400;500;700;900&display=swap",
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="fa" dir="rtl">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function AuthInvalidator() {
  const router = useRouter();
  const { queryClient } = Route.useRouteContext();
  useEffect(() => {
    import("@/integrations/supabase/client").then(({ supabase }) => {
      const { data } = supabase.auth.onAuthStateChange((event) => {
        if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
        router.invalidate();
        if (event !== "SIGNED_OUT") queryClient.invalidateQueries();
      });
      (window as unknown as { __abAuthSub?: unknown }).__abAuthSub = data;
    });
  }, [router, queryClient]);
  return null;
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  useEffect(() => {
    registerServiceWorker();
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <I18nProvider>
          <AuthProvider>
            <AuthInvalidator />
            <OfflineBanner />
            <Outlet />
            <ShareFallback />
            <DeferredAssistant />
            <WelcomeScreen />
            <Toaster position="top-center" richColors />
          </AuthProvider>
        </I18nProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
