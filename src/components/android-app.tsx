import { Button } from "@/components/ui/button";
import { canOfferAndroidApp, GOOGLE_PLAY_URL } from "@/utils/androidApp";
import { X } from "lucide-react";
import type { FC } from "react";
import { FaGooglePlay } from "react-icons/fa";
import { useLocalStorage } from "usehooks-ts";

/** Convite para o app de Android no início. Dispensado, não volta neste navegador; o link continua no menu da conta. */
export const AndroidAppCard: FC = () => {
  const [dismissed, setDismissed] = useLocalStorage("zscale:androidAppDismissed", false);
  if (dismissed || !canOfferAndroidApp()) return null;

  return (
    <section aria-label="Aplicativo para Android" className="bg-card flex flex-wrap items-center gap-3 rounded-xl border p-4 shadow-xs">
      <span className="bg-primary/10 text-primary flex h-10 w-10 shrink-0 items-center justify-center rounded-full">
        <FaGooglePlay className="h-4 w-4" aria-hidden />
      </span>
      <div className="min-w-0 flex-1 basis-48">
        <p className="font-semibold">ZScale no seu Android</p>
        <p className="text-muted-foreground text-sm">Atenda os clientes e acompanhe o CRM pelo celular.</p>
      </div>
      <div className="flex items-center gap-1">
        <Button size="sm" asChild>
          <a href={GOOGLE_PLAY_URL} target="_blank" rel="noopener noreferrer">
            Baixar no Google Play
          </a>
        </Button>
        <Button variant="ghost" size="icon" aria-label="Dispensar convite do aplicativo" onClick={() => setDismissed(true)}>
          <X className="h-4 w-4" />
        </Button>
      </div>
    </section>
  );
};
