import { useEffect, useId, useRef, useState } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import { dismissWelcome, shouldShowWelcome } from "@/lib/welcome-preference";
import welcomeImage from "@/assets/alish-welcome.webp.asset.json";

const labels = {
  fa: { title: "خوش آمدید به الیش", enter: "ورود به الیش", close: "بستن صفحه خوش‌آمدگویی" },
  ps: { title: "الیش ته ښه راغلاست", enter: "الیش ته ننوتل", close: "د ښه راغلاست پاڼه بندول" },
  en: { title: "Welcome to Alish", enter: "Enter Alish", close: "Close welcome screen" },
};

export function WelcomeScreen() {
  const { lang, dir } = useI18n();
  const [open, setOpen] = useState(false);
  const copy = labels[lang];
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    try {
      setOpen(shouldShowWelcome(window.localStorage));
    } catch {
      setOpen(true);
    }
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  function enter() {
    try {
      dismissWelcome(window.localStorage);
    } catch {
      // Storage access itself may be blocked in private webviews.
    }
    setOpen(false);
  }

  return (
    <dialog
      ref={dialogRef}
      dir={dir}
      aria-labelledby={titleId}
      onCancel={(event) => { event.preventDefault(); enter(); }}
      onClose={enter}
      className="fixed inset-0 z-[301] m-0 h-dvh max-h-none w-full max-w-none overflow-hidden border-0 bg-primary p-0 text-primary-foreground outline-hidden"
    >
      {open && <>
          <h2 id={titleId} className="sr-only">{copy.title}</h2>
          <img
            src={welcomeImage.url}
            alt={copy.title}
            width={941}
            height={1672}
            fetchPriority="high"
            decoding="async"
            className="absolute inset-0 h-full w-full object-cover object-center"
          />
          <Button
            variant="secondary"
            size="icon"
            aria-label={copy.close}
            onClick={enter}
            className="absolute end-4 top-[max(1rem,env(safe-area-inset-top))] size-11 rounded-full shadow-lg"
          >
            <X className="size-5" />
          </Button>
          <div className="absolute inset-x-0 bottom-0 flex justify-center px-6 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4">
            <Button onClick={enter} size="lg" className="h-12 w-full max-w-xs rounded-full border border-primary-foreground/40 text-base font-bold shadow-lg">
              {copy.enter}
            </Button>
          </div>
      </>}
    </dialog>
  );
}