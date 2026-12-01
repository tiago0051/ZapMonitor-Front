import { useConfirm } from "@/components/confirm-dialog";
import { EmptyState, ErrorState, LoadingState } from "@/components/state-message";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useClientContext } from "@/context/ClientContext/clientContext";
import { blockedContactsQueryKey } from "@/pages/dashboard/whatsapp/block/useContactBlock";
import { BLOCK_REASON_MAX_LENGTH } from "@/pages/dashboard/whatsapp/block/blockContactDialog";
import { whatsappContactBlockService } from "@/services/api/whatsappContactBlockService";
import { requestErrorHandling } from "@/utils/request";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { Ban } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useDebounceValue } from "usehooks-ts";

const TAKE = 20;

/** Números bloqueados do tenant: buscar, bloquear um número novo e desbloquear. */
const BlockedContactsList = () => {
  const { client } = useClientContext();
  const queryClient = useQueryClient();
  const { confirm, confirmDialog } = useConfirm();
  const [search, setSearch] = useState("");
  const [debouncedSearch] = useDebounceValue(search.trim(), 300);
  const [page, setPage] = useState(1);
  const [phone, setPhone] = useState("");
  const [reason, setReason] = useState("");

  const query = useQuery({
    queryKey: [...blockedContactsQueryKey(client.id), debouncedSearch, page],
    queryFn: () => whatsappContactBlockService.findBlocked(client.id, { page, take: TAKE, search: debouncedSearch || undefined }),
    placeholderData: keepPreviousData,
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: blockedContactsQueryKey(client.id) });
    queryClient.invalidateQueries({ queryKey: ["whatsapp", "contacts"] });
  };

  const blockMutation = useMutation({
    mutationFn: () =>
      whatsappContactBlockService.blockByPhone(client.id, { phoneNumber: phone.trim(), reason: reason.trim() || undefined }),
    onError: requestErrorHandling,
    onSuccess: () => {
      setPhone("");
      setReason("");
      invalidate();
      toast.success("Número bloqueado");
    },
  });

  const unblockMutation = useMutation({
    mutationFn: (contactId: string) => whatsappContactBlockService.unblock(client.id, contactId),
    onError: requestErrorHandling,
    onSuccess: () => {
      invalidate();
      toast.success("Contato desbloqueado");
    },
  });

  const handleUnblock = async (item: WhatsappContactBlock) => {
    const ok = await confirm({
      title: `Desbloquear ${item.name || item.phoneNumber}?`,
      description: "As mensagens dele voltam a abrir atendimento e ele volta a receber mensagens, campanhas e lembretes.",
      confirmLabel: "Desbloquear",
    });
    if (ok) unblockMutation.mutate(item.id);
  };

  const items = query.data?.items ?? [];
  const pages = Math.max(1, Math.ceil((query.data?.total ?? 0) / TAKE));

  return (
    <div className="grid min-w-0 gap-4">
      {confirmDialog}

      <form
        className="grid gap-2 rounded-xl border p-3"
        onSubmit={(event) => {
          event.preventDefault();
          if (phone.trim()) blockMutation.mutate();
        }}
      >
        <p className="text-sm font-medium">Bloquear um número</p>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            id="block-phone"
            type="tel"
            aria-label="Número a bloquear"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            placeholder="11 99999-8888"
            className="sm:max-w-44"
          />
          <Input
            id="block-reason"
            aria-label="Motivo do bloqueio"
            value={reason}
            maxLength={BLOCK_REASON_MAX_LENGTH}
            onChange={(event) => setReason(event.target.value)}
            placeholder="Motivo (opcional)"
          />
          <Button type="submit" variant="destructive" disabled={!phone.trim() || blockMutation.isPending}>
            Bloquear
          </Button>
        </div>
      </form>

      <Input
        id="blocked-search"
        aria-label="Buscar bloqueados"
        value={search}
        onChange={(event) => {
          setSearch(event.target.value);
          setPage(1);
        }}
        placeholder="Buscar por nome ou telefone"
      />

      {query.isLoading && <LoadingState label="Carregando..." />}
      {query.isError && (
        <ErrorState message="Não foi possível buscar os bloqueados." onRetry={() => query.refetch()} isRetrying={query.isFetching} />
      )}
      {query.isSuccess && items.length === 0 && (
        <EmptyState
          title={debouncedSearch ? "Nenhum bloqueado encontrado" : "Ninguém bloqueado"}
          description="Bloqueie pela conversa (menu ⋯) ou digitando o número acima."
        />
      )}

      {items.length > 0 && (
        <div className="divide-y rounded-xl border">
          {items.map((item) => (
            <div key={item.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
              <div className="min-w-0">
                <p className="truncate font-medium">
                  {item.name ? `${item.name} · ` : ""}
                  <span className="tabular-nums">{item.phoneNumber}</span>
                </p>
                <p className="text-muted-foreground truncate text-xs">
                  {item.blockedAt ? format(new Date(item.blockedAt), "dd/MM/yyyy HH:mm") : ""}
                  {item.blockedBy ? ` · por ${item.blockedBy.name}` : ""}
                  {item.blockReason ? ` · ${item.blockReason}` : ""}
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="flex-shrink-0"
                disabled={unblockMutation.isPending}
                onClick={() => handleUnblock(item)}
              >
                Desbloquear
              </Button>
            </div>
          ))}
        </div>
      )}

      {pages > 1 && (
        <div className="flex items-center justify-end gap-2 text-sm">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
            Anterior
          </Button>
          <span className="text-muted-foreground tabular-nums">
            {page} de {pages}
          </span>
          <Button variant="outline" size="sm" disabled={page >= pages} onClick={() => setPage(page + 1)}>
            Próxima
          </Button>
        </div>
      )}
    </div>
  );
};

export const BlockedContactsDialog = () => (
  <Dialog>
    <DialogTrigger asChild>
      <Button variant="outline">
        <Ban className="h-4 w-4" />
        Bloqueados
      </Button>
    </DialogTrigger>
    <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-2xl">
      <DialogHeader>
        <DialogTitle>Contatos bloqueados</DialogTitle>
        <DialogDescription>
          O que um número bloqueado manda é descartado e nada sai para ele: mensagens, modelos, campanhas, follow-ups e lembretes.
        </DialogDescription>
      </DialogHeader>
      <BlockedContactsList />
    </DialogContent>
  </Dialog>
);
