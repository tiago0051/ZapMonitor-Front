import { Button } from "@/components/ui/button";
import { useClientContext } from "@/context/ClientContext/clientContext";
import { useBackgroundPush } from "@/pages/dashboard/whatsapp/notifications/useBackgroundPush";
import {
  isBrowserNotificationSupported,
  useNotificationPreferences,
} from "@/pages/dashboard/whatsapp/notifications/useNotificationPreferences";
import { GOOGLE_PLAY_URL, isAndroid, isIos, isStandalone } from "@/utils/androidApp";
import { Bell, BellOff, Loader2, Share, SquarePlus, X } from "lucide-react";
import { useEffect, useRef, useState, type FC, type ReactNode } from "react";
import { FaGooglePlay } from "react-icons/fa";
import { useLocalStorage } from "usehooks-ts";

// Pedido automático sem clique: uma vez por sessão, para não insistir a cada visita ao início
const AUTO_REQUEST_KEY = "zscale:notificationAutoRequest";

const readPermission = () => (isBrowserNotificationSupported() ? Notification.permission : "unsupported");

const Row: FC<{ icon: ReactNode; title: string; description: ReactNode; actions?: ReactNode; tone?: "default" | "warning" }> = ({
  icon,
  title,
  description,
  actions,
  tone = "default",
}) => (
  <div className="flex flex-wrap items-center gap-3">
    <span
      className={
        tone === "warning"
          ? "flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300"
          : "bg-primary/10 text-primary flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
      }
    >
      {icon}
    </span>
    <div className="min-w-0 flex-1 basis-48">
      <p className="font-semibold">{title}</p>
      <div className="text-muted-foreground text-sm">{description}</div>
    </div>
    {actions && <div className="flex items-center gap-1">{actions}</div>}
  </div>
);

/**
 * Preparação do aparelho no início: no celular oferece o app (Android: Google Play; iPhone: instalar na tela de início)
 * e depois confere se as notificações estão ligadas neste aparelho para o cliente atual, tentando ativar quando não estão.
 */
export const DeviceSetupCard: FC = () => {
  const { client } = useClientContext();
  const push = useBackgroundPush(client.id);
  const { preferences, updatePreferences } = useNotificationPreferences();
  const [permission, setPermission] = useState(readPermission);
  const [isRequesting, setIsRequesting] = useState(false);
  const [androidDismissed, setAndroidDismissed] = useLocalStorage("zscale:androidAppDismissed", false);
  const [deniedDismissed, setDeniedDismissed] = useLocalStorage("zscale:notificationDeniedDismissed", false);
  const autoTried = useRef(false);

  const standalone = isStandalone();
  const showAndroidApp = isAndroid() && !standalone && !androidDismissed;
  // iPhone no navegador: o Safari só entrega notificações para o app instalado na tela de início
  const showIosInstall = isIos() && !standalone;

  // Notificação ligada vale também para os avisos da tela de WhatsApp com a aba aberta
  const turnOnTabAlerts = () => {
    if (!preferences.queue && !preferences.mine) updatePreferences({ queue: true, mine: true });
  };

  const activate = async (silent: boolean) => {
    if (push.status === "off") {
      const enabled = await push.enable({ silent });
      if (enabled) turnOnTabAlerts();
    } else if (isBrowserNotificationSupported()) {
      // Sem push com o app fechado (navegador ou servidor): ao menos a permissão para os avisos com a aba aberta
      setIsRequesting(true);
      const result = await Notification.requestPermission().catch(() => Notification.permission);
      setIsRequesting(false);
      if (result === "granted") turnOnTabAlerts();
    }
    setPermission(readPermission());
  };

  useEffect(() => {
    if (push.isChecking || autoTried.current || !isBrowserNotificationSupported()) return;
    if (push.status !== "off" && Notification.permission !== "default") return;
    autoTried.current = true;

    // Permissão já dada: ativar não abre pedido nenhum, então liga direto
    // (fora do corpo do efeito, que só agenda a tentativa)
    if (Notification.permission === "granted") {
      queueMicrotask(() => activate(true));
      return;
    }
    // No iPhone o pedido só abre com um toque; nos outros tenta uma vez por sessão (o navegador pode ignorar sem clique)
    if (Notification.permission === "default" && !isIos() && !sessionStorage.getItem(AUTO_REQUEST_KEY)) {
      sessionStorage.setItem(AUTO_REQUEST_KEY, "1");
      queueMicrotask(() => activate(true));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [push.isChecking, push.status]);

  const isBusy = push.isBusy || isRequesting;
  const notificationRow = (() => {
    if (push.isChecking || push.status === "on" || showIosInstall) return null;

    if (push.status === "denied" || permission === "denied") {
      if (deniedDismissed) return null;
      return (
        <Row
          tone="warning"
          icon={<BellOff className="h-4 w-4" aria-hidden />}
          title="Notificações bloqueadas neste aparelho"
          description={
            standalone
              ? "Libere nos ajustes do celular, em Notificações → ZScale, e volte aqui."
              : "Libere nas configurações do site, no cadeado ao lado do endereço, e recarregue a página."
          }
          actions={
            <Button variant="ghost" size="icon" aria-label="Dispensar aviso de notificações" onClick={() => setDeniedDismissed(true)}>
              <X className="h-4 w-4" />
            </Button>
          }
        />
      );
    }

    const canActivate = push.status === "off" || (isBrowserNotificationSupported() && permission === "default");
    if (!canActivate) return null;

    return (
      <Row
        icon={<Bell className="h-4 w-4" aria-hidden />}
        title="Ative as notificações"
        description={`Saiba na hora quando chegar contato novo ou mensagem nos seus atendimentos de ${client.name}.`}
        actions={
          <Button size="sm" disabled={isBusy} onClick={() => activate(false)}>
            {isBusy && <Loader2 className="h-4 w-4 animate-spin" />}
            Ativar notificações
          </Button>
        }
      />
    );
  })();

  const rows = [
    showAndroidApp && (
      <Row
        key="android"
        icon={<FaGooglePlay className="h-4 w-4" aria-hidden />}
        title="ZScale no seu Android"
        description="Atenda os clientes e acompanhe o CRM pelo app, com notificações no celular."
        actions={
          <>
            <Button size="sm" asChild>
              <a href={GOOGLE_PLAY_URL} target="_blank" rel="noopener noreferrer">
                Baixar no Google Play
              </a>
            </Button>
            <Button variant="ghost" size="icon" aria-label="Dispensar convite do aplicativo" onClick={() => setAndroidDismissed(true)}>
              <X className="h-4 w-4" />
            </Button>
          </>
        }
      />
    ),
    showIosInstall && (
      <Row
        key="ios"
        icon={<SquarePlus className="h-4 w-4" aria-hidden />}
        title="Instale o ZScale no iPhone"
        description={
          <>
            No Safari, toque em <Share className="inline h-3.5 w-3.5 align-text-bottom" aria-label="Compartilhar" /> Compartilhar e depois
            em <strong>Adicionar à Tela de Início</strong>. Abra o ZScale pelo ícone para ativar as notificações (iOS 16.4 ou mais novo).
          </>
        }
      />
    ),
    notificationRow && <div key="notifications">{notificationRow}</div>,
  ].filter(Boolean);

  if (!rows.length) return null;

  return (
    <section aria-label="Aplicativo e notificações" className="bg-card space-y-4 rounded-xl border p-4 shadow-xs">
      {rows}
      {push.error && <p className="text-destructive text-xs">{push.error}</p>}
    </section>
  );
};
