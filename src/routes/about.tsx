import { createFileRoute } from "@tanstack/react-router";

import { TopBar } from "@/components/TopBar";
import logoAsset from "@/assets/logo.webp.asset.json";
import { BottomNav } from "@/components/BottomNav";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { useI18n } from "@/lib/i18n";
import { APP_VERSION } from "@/lib/app-meta";

export const Route = createFileRoute("/about")({
  component: AboutPage,
  head: () => ({
    meta: [
      { title: "درباره الیش؛ بازار آنلاین افغانستان | Alish" },
      {
        name: "description", content: "با الیش، بازار آنلاین آگهی‌های خرید و فروش در افغانستان آشنا شوید؛ با پشتیبانی از دری، پشتو و انگلیسی.",
      },
      { property: "og:title", content: "درباره الیش؛ بازار آنلاین افغانستان | Alish" },
      { property: "og:description", content: "با الیش، بازار آنلاین آگهی‌های خرید و فروش در افغانستان آشنا شوید؛ با پشتیبانی از دری، پشتو و انگلیسی." },
      { property: "og:url", content: "https://a-digital-alishbazaar.lovable.app/about" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: "https://a-digital-alishbazaar.lovable.app/about" }],
  }),
});

function AboutPage() {
  const { t } = useI18n();
  return (
    <div className="min-h-screen bg-background pb-32">
      <TopBar title={t("aboutApp")} right={<LanguageSwitcher variant="onLight" />} />
      <div className="mx-auto w-full max-w-2xl px-4 py-5">
        <div className="rounded-2xl border border-border bg-card p-5">
          <div className="flex items-center gap-3">
            <img src={logoAsset.url} alt={t("appName")} width={1402} height={1122} className="h-10 w-auto shrink-0 rounded-lg object-contain" />
            <div className="min-w-0">
              <h1 className="truncate font-display text-lg font-black">{t("appName")}</h1>
              <p className="truncate text-xs text-muted-foreground">{t("tagline")}</p>
            </div>
          </div>
          <p className="mt-4 break-words text-sm leading-relaxed text-muted-foreground">{t("aboutBody")}</p>
          <p className="mt-4 font-mono text-xs text-muted-foreground">
            {t("appVersion")} {APP_VERSION}
          </p>
        </div>
      </div>
      <BottomNav />
    </div>
  );
}
