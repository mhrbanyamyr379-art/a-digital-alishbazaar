import { useEffect, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import { dismissWelcome, shouldShowWelcome } from "@/lib/welcome-preference";
import welcomeImage from "@/assets/alish-welcome.png.asset.json";

const labels = {
  fa: { title: "خوش آمدید به الیش", enter: "ورود به الیش", close: "بستن صفحه خوش‌آمدگویی" },
  ps: { title: "الیش ته ښه راغلاست", enter: "الیش ته ننوتل", close: "د ښه راغلاست پاڼه بندول" },
  en: { title: "Welcome to Alish", enter: "Enter Alish", close: "Close welcome screen" },
};

export function WelcomeScreen() {
  const { lang, dir } = useI18n();
  const [open, setOpen] = useState(false);
  const copy = labels[lang];

  useEffect(() => {
    try {
      setOpen(shouldShowWelcome(window.localStorage));
    } catch {
      setOpen(true);
    }
  }, []);

  function enter() {
    try {
      dismissWelcome(window.localStorage);
    } catch {
      // Storage access itself may be blocked in private webviews.
    }
    setOpen(false);
  }

  return (
    <Dialog.Root open={open} onOpenChange={(next) => { if (!next) enter(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[300] bg-background" />
        <Dialog.Content
          dir={dir}
          aria-describedby={undefined}
          className="fixed inset-0 z-[301] h-dvh w-full overflow-hidden bg-primary text-primary-foreground outline-hidden motion-safe:data-[state=open]:animate-in motion-safe:data-[state=open]:fade-in-0 motion-safe:data-[state=closed]:animate-out motion-safe:data-[state=closed]:fade-out-0 duration-200"
          onPointerDownOutside={(event) => event.preventDefault()}
        >
          <Dialog.Title className="sr-only">{copy.title}</Dialog.Title>
          <img src={welcomeImage.url} alt="" aria-hidden="true" width={768} height={1365} className="absolute inset-0 h-full w-full scale-110 object-cover blur-xl" />
          <img
            src={welcomeImage.url}
            alt={copy.title}
            width={768}
            height={1365}
            fetchPriority="high"
            className="absolute inset-0 h-full w-full object-contain"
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
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}