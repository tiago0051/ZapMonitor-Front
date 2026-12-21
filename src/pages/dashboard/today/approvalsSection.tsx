import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { useClientContext } from "@/context/ClientContext/clientContext";
import { approvalsQueryKey } from "@/hooks/use-today";
import { todayService } from "@/services/api/todayService";
import { requestErrorHandling } from "@/utils/request";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { ArrowRight, Bot, Check, Images, Loader2, Megaphone, X, type LucideIcon } from "lucide-react";
import { useState, type FC } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import { crmTextareaClassName } from "../crm/crmUtils";

const AREAS: { area: TodayApprovalArea; title: string; icon: LucideIcon }[] = [
  { area: "ADS", title: "Tráfego pago", icon: Megaphone },
  { area: "POSTS", title: "Postagens", icon: Images },
  { area: "ASSISTANT", title: "Assistente", icon: Bot },
];

const APPROVED_MESSAGE: Record<TodayApprovalKind, string> = {
  AD_CHANGE: "Mudança aprovada e aplicada nos anúncios.",
  CREATIVE_BANK: "Criativo aprovado no banco.",
  PILOT_CREATIVES: "Criativos aprovados. O piloto vai montar a campanha.",
  CREATIVE_REFRESH: "Criativo trocado.",
  MANDATE_REVIEW: "Revisão do mandato aceita.",
  POST: "Postagem aprovada.",
  ASSISTANT_PLAN: "Plano aprovado.",
};

const dateTime = (value: string) => format(new Date(value), "dd/MM 'às' HH:mm", { locale: ptBR });

/**
 * Aprovações de todas as áreas na tela Hoje: anúncios (mudanças, criativos, piloto, trocas, mandato), postagens e artes
 * da pauta, e planos do assistente. Cada decisão usa a rota da própria área.
 */
export const ApprovalsSection: FC<{ items: TodayApproval[]; baseUrl: string; onChanged: () => void }> = ({ items, baseUrl, onChanged }) => {
  if (!items.length) return null;

  return (
    <section aria-labelledby="today-approvals" className="space-y-3">
      <h2 id="today-approvals" className="flex items-center gap-2 text-lg font-semibold">
        Para aprovar
        <Badge variant="secondary">{items.length}</Badge>
      </h2>
      {AREAS.map(({ area, title, icon: Icon }) => {
        const group = items.filter((item) => item.area === area);
        if (!group.length) return null;
        return (
          <div key={area} className="bg-card rounded-xl border shadow-xs">
            <h3 className="text-muted-foreground flex items-center gap-2 border-b px-4 py-2.5 text-sm font-medium">
              <Icon className="h-4 w-4" aria-hidden />
              {title}
              <span className="text-xs">({group.length})</span>
            </h3>
            <ul className="divide-y">
              {group.map((item) => (
                <li key={`${item.kind}-${item.id}`}>
                  <ApprovalRow item={item} baseUrl={baseUrl} onChanged={onChanged} />
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </section>
  );
};

const ApprovalRow: FC<{ item: TodayApproval; baseUrl: string; onChanged: () => void }> = ({ item, baseUrl, onChanged }) => {
  const { client } = useClientContext();
  const queryClient = useQueryClient();
  const [rejecting, setRejecting] = useState(false);
  const [note, setNote] = useState("");

  // Some da lista na hora; a recontagem do servidor confirma
  const removeFromList = () =>
    queryClient.setQueryData<TodayApprovalsView>(approvalsQueryKey(client.id), (current) =>
      current ? { ...current, items: current.items.filter((entry) => !(entry.kind === item.kind && entry.id === item.id)) } : current,
    );

  const approve = useMutation({
    mutationFn: () => todayService.approve(client.id, item),
    onError: (error) => {
      requestErrorHandling(error);
      onChanged();
    },
    onSuccess: () => {
      toast.success(APPROVED_MESSAGE[item.kind]);
      removeFromList();
      onChanged();
    },
  });
  const reject = useMutation({
    mutationFn: (text?: string) => todayService.reject(client.id, item, text),
    onError: (error) => {
      requestErrorHandling(error);
      onChanged();
    },
    onSuccess: () => {
      toast.success(item.kind === "POST" ? "Ajuste pedido a quem criou." : "Recusado.");
      setRejecting(false);
      removeFromList();
      onChanged();
    },
  });

  const isBusy = approve.isPending || reject.isPending;
  const startReject = () => {
    if (item.rejectNote === "NONE") reject.mutate(undefined);
    else {
      setNote("");
      setRejecting(true);
    }
  };
  const canConfirmReject = item.rejectNote !== "REQUIRED" || !!note.trim();

  return (
    <div className="space-y-2 px-4 py-3">
      <div className="flex items-start gap-3">
        {item.imageUrls.length > 0 && (
          <div className="flex shrink-0 gap-1">
            {item.imageUrls.slice(0, 2).map((url) => (
              <img key={url} src={url} alt="" loading="lazy" className="bg-muted h-14 w-14 rounded-md border object-cover" />
            ))}
            {item.imageUrls.length > 2 && (
              <span className="bg-muted text-muted-foreground flex h-14 w-10 items-center justify-center rounded-md border text-xs">
                +{item.imageUrls.length - 2}
              </span>
            )}
          </div>
        )}
        <div className="min-w-0 flex-1 space-y-0.5">
          <p className="font-medium">{item.title}</p>
          <p className="text-muted-foreground flex flex-wrap gap-x-2 text-xs">
            {item.accountName && <span>{item.accountName}</span>}
            {item.scheduledFor && <span>Sai em {dateTime(item.scheduledFor)}</span>}
            {item.expiresAt && <span>Vence em {dateTime(item.expiresAt)}</span>}
          </p>
          {item.detail && <p className="text-muted-foreground line-clamp-3 text-sm">{item.detail}</p>}
          {item.reason && <p className="text-sm">{item.reason}</p>}
        </div>
      </div>

      {item.blockedReason && (
        <p className="rounded-md bg-amber-50 p-2 text-xs text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">{item.blockedReason}</p>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {item.canApprove && (
          <Button size="sm" disabled={isBusy} onClick={() => approve.mutate()}>
            {approve.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
            {item.approveLabel}
          </Button>
        )}
        {item.canReject && (
          <Button size="sm" variant="outline" disabled={isBusy} onClick={startReject}>
            {reject.isPending && !rejecting ? <Loader2 className="h-4 w-4 animate-spin" /> : <X className="h-4 w-4" />}
            {item.rejectLabel}
          </Button>
        )}
        <Button size="sm" variant="ghost" asChild className="ml-auto">
          <Link to={`${baseUrl}/${item.web}`}>
            Detalhes
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </Button>
      </div>

      <Dialog open={rejecting} onOpenChange={(open) => !open && setRejecting(false)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{item.rejectLabel}</DialogTitle>
            <DialogDescription>{item.title}</DialogDescription>
          </DialogHeader>
          <div className="grid gap-2">
            <Label htmlFor={`reject-note-${item.id}`}>{item.kind === "POST" ? "O que precisa ajustar" : "Motivo (opcional)"}</Label>
            <textarea
              id={`reject-note-${item.id}`}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              maxLength={1000}
              placeholder={item.kind === "POST" ? "Ex.: Troque a foto e deixe a legenda mais curta" : undefined}
              className={crmTextareaClassName}
              autoFocus
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejecting(false)}>
              Cancelar
            </Button>
            <Button onClick={() => reject.mutate(note.trim() || undefined)} disabled={!canConfirmReject || reject.isPending}>
              {reject.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              {item.rejectLabel}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
