import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import { checkMedianPushPermission, getMedianPushBridge, registerMedianPushToken, type PushRegistrationStatus } from "@/lib/median-push";

const copy = {
  fa: { title: "اعلان‌های گوشی", enable: "فعال‌کردن اعلان‌های گوشی", retry: "تلاش دوباره", ready: "اجازه اعلان‌ها فعال است. دریافت پیام‌ها و تغییرات آگهی به اتصال گوشی بستگی دارد.", denied: "برای پیام‌ها و تغییرات آگهی اجازه اعلان بدهید. اگر گوشی دوباره اجازه نمی‌پرسد، اعلان‌های الیش را در تنظیمات اندروید فعال کنید.", error: "ثبت اعلان‌های گوشی انجام نشد؛ اتصال اینترنت را بررسی و دوباره تلاش کنید.", done: "این گوشی برای اعلان‌های چت و آگهی ثبت شد.", busy: "در حال فعال‌سازی…" },
  ps: { title: "د موبایل خبرتیاوې", enable: "د موبایل خبرتیاوې فعالول", retry: "بیا هڅه", ready: "د خبرتیاوو اجازه فعاله ده. د پیغامونو او اعلانونو بدلونونه د موبایل په اتصال پورې تړلي دي.", denied: "د پیغامونو او اعلانونو لپاره د خبرتیاوو اجازه ورکړئ. که موبایل بیا اجازه نه غواړي، د اندروید په تنظیماتو کې د الیش خبرتیاوې فعالې کړئ.", error: "خبرتیاوې ثبت نه شوې؛ انټرنېټ وګورئ او بیا هڅه وکړئ.", done: "دا موبایل د چټ او اعلانونو خبرتیاوو لپاره ثبت شو.", busy: "د فعالولو په حال کې…" },
  en: { title: "Phone notifications", enable: "Enable phone notifications", retry: "Try again", ready: "Notification permission is enabled. Message and listing delivery depends on your phone’s connection.", denied: "Allow notifications for messages and listing updates. If Android does not ask again, enable Alish notifications in Android settings.", error: "Phone notification registration failed. Check your connection and try again.", done: "This phone is registered for chat and listing notifications.", busy: "Enabling…" },
};

export function PhonePushSettings() {
  const { lang } = useI18n();
  const [status, setStatus] = useState<PushRegistrationStatus>("unavailable");
  const [native, setNative] = useState(false);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    if (!getMedianPushBridge(window)) return;
    setNative(true);
    let active = true;
    void checkMedianPushPermission().then((result) => { if (active) setStatus(result); });
    return () => { active = false; };
  }, []);
  if (!native) return null;
  const text = copy[lang];
  const enable = async () => {
    setBusy(true);
    try {
      const result = await registerMedianPushToken(window, true);
      setStatus(result);
      setSaved(result === "registered");
    } finally { setBusy(false); }
  };
  return <section aria-label={text.title} className="mx-auto mt-5 w-full max-w-3xl px-4 sm:px-6">
    <div className="rounded-2xl border border-border bg-card p-4">
      <h2 className="font-semibold">{text.title}</h2>
      <p role="status" className="mt-2 text-sm text-muted-foreground">{status === "registered" ? (saved ? text.done : text.ready) : status === "denied" ? text.denied : text.error}</p>
      <Button className="mt-3" disabled={busy} onClick={enable}>{busy ? text.busy : status === "error" ? text.retry : text.enable}</Button>
    </div>
  </section>;
}