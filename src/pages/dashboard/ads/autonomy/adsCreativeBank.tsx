import { EmptyState, ErrorState, LoadingState } from "@/components/state-message";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useClientContext } from "@/context/ClientContext/clientContext";
import { cn } from "@/lib/utils";
import { adAutonomyService } from "@/services/api/adAutonomyService";
import { metaAdsService } from "@/services/api/metaAdsService";
import { requestErrorHandling } from "@/utils/request";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { AlertTriangle, Check, Film, ImagePlus, Library, Loader2, Pencil, Sparkles, Undo2, Upload, Wand2, X } from "lucide-react";
import { useRef, useState, type FC } from "react";
import { toast } from "sonner";
import { bankOriginLabel, bankStatusInfo, secondsLabel, textareaClassName } from "./autonomyUtils";

type Filter = "waiting" | "scripts" | "approved" | "rejected" | "adjusting" | "archive";

const FILTERS: { id: Filter; label: string; statuses: AdBankStatus[] }[] = [
  { id: "waiting", label: "Esperando você", statuses: ["PENDING_APPROVAL"] },
  { id: "scripts", label: "Roteiros para gravar", statuses: ["AWAITING_MEDIA"] },
  { id: "approved", label: "Aprovados", statuses: ["APPROVED"] },
  { id: "rejected", label: "Barrados pela revisora", statuses: ["REVIEW_REJECTED"] },
  { id: "adjusting", label: "IA ajustando", statuses: ["CHANGES_REQUESTED"] },
  { id: "archive", label: "Descartados e fora de uso", statuses: ["DISCARDED", "RETIRED"] },
];

type TextsForm = { angle: string; headline: string; primaryText: string; description: string; welcomeMessage: string };

/**
 * Banco de criativos aprovados da conta: a IA só testa e escala o que está aprovado aqui. Toda segunda chega um lote
 * novo; o dono aprova, pede ajuste ou descarta, e pode trazer vídeos reais, postagens e criativos da biblioteca.
 */
export const AdsCreativeBank: FC<{ account: AdAccount }> = ({ account }) => {
  const { client, can } = useClientContext();
  const queryClient = useQueryClient();
  const params = { clientId: client.id, accountId: account.id };
  const bankKey = ["adAutonomy", "bank", client.id, account.id];
  const [filter, setFilter] = useState<Filter>("waiting");
  const [adjusting, setAdjusting] = useState<AdBankItem | null>(null);
  const [feedback, setFeedback] = useState("");
  const [editing, setEditing] = useState<AdBankItem | null>(null);
  const [texts, setTexts] = useState<TextsForm | null>(null);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [postsOpen, setPostsOpen] = useState(false);
  const videoInput = useRef<HTMLInputElement>(null);
  const [recordingFor, setRecordingFor] = useState<string | null>(null);

  const bankQuery = useQuery({
    queryKey: bankKey,
    queryFn: () => adAutonomyService.findBank({ params }),
    // Enquanto a IA trabalha (lote, ajuste ou texto do vídeo), a tela se atualiza sozinha
    refetchInterval: (query) => {
      const data = query.state.data;
      const busy =
        data?.batches.some((batch) => batch.status === "QUEUED" || batch.status === "RUNNING") ||
        data?.items.some((item) => item.status === "CHANGES_REQUESTED" || item.writing);
      return busy ? 5000 : false;
    },
  });
  const assetsQuery = useQuery({
    queryKey: ["metaAds", "assets", client.id, account.id],
    queryFn: () => metaAdsService.findAssets({ params }),
    enabled: libraryOpen,
  });
  const brandQuery = useQuery({
    queryKey: ["metaAds", "brandProfile", client.id, account.id],
    queryFn: () => metaAdsService.findBrandProfile({ params }),
    enabled: postsOpen,
  });

  const refresh = () => queryClient.invalidateQueries({ queryKey: bankKey });
  const requestBatch = useMutation({
    mutationFn: () => adAutonomyService.requestBatch({ params }),
    onError: requestErrorHandling,
    onSuccess: () => {
      refresh();
      toast.success("A IA está preparando o lote; avisamos quando ficar pronto");
    },
  });
  const decide = useMutation({
    mutationFn: ({ item, decision, note }: { item: AdBankItem; decision: AdBankDecision; note?: string }) =>
      adAutonomyService.decide({ params: { ...params, itemId: item.id }, decision, feedback: note }),
    onError: requestErrorHandling,
    onSuccess: (_, { decision }) => {
      refresh();
      setAdjusting(null);
      setFeedback("");
      toast.success(DECISION_TOAST[decision]);
    },
  });
  const saveTexts = useMutation({
    mutationFn: () =>
      adAutonomyService.updateTexts({
        params: { ...params, itemId: editing!.id },
        body: { ...texts!, description: texts!.description.trim() || null },
      }),
    onError: requestErrorHandling,
    onSuccess: () => {
      refresh();
      setEditing(null);
      toast.success("Textos salvos");
    },
  });
  const uploadVideo = useMutation({
    mutationFn: ({ file, itemId }: { file: File; itemId?: string }) => adAutonomyService.uploadVideo({ params, file, itemId }),
    onError: requestErrorHandling,
    onSuccess: (item) => {
      refresh();
      setFilter(item.status === "PENDING_APPROVAL" ? "waiting" : filter);
      toast.success(item.writing ? "Vídeo enviado; a IA está escrevendo o anúncio" : "Vídeo enviado");
    },
  });
  const addFromLibrary = useMutation({
    mutationFn: (asset: AdCreativeAsset) =>
      adAutonomyService.addFromLibrary({ params, body: { assetId: asset.id, angle: asset.angle ?? undefined } }),
    onError: requestErrorHandling,
    onSuccess: (item) => {
      refresh();
      setLibraryOpen(false);
      setFilter("waiting");
      openEditor(item);
      toast.success("Criativo no banco; escreva o texto e aprove");
    },
  });
  const addFromPost = useMutation({
    mutationFn: (post: AdBrandPost) => adAutonomyService.addFromPost({ params, postId: post.id }),
    onError: requestErrorHandling,
    onSuccess: () => {
      refresh();
      setPostsOpen(false);
      toast.success("Postagem no banco para aprovação");
    },
  });

  const openEditor = (item: AdBankItem) => {
    setEditing(item);
    setTexts({
      angle: item.angle,
      headline: item.headline,
      primaryText: item.primaryText,
      description: item.description ?? "",
      welcomeMessage: item.welcomeMessage,
    });
  };
  const pickVideo = (itemId: string | null) => {
    setRecordingFor(itemId);
    videoInput.current?.click();
  };

  if (account.platform !== "META")
    return <p className="text-muted-foreground text-sm">O banco de criativos funciona nas contas da Meta.</p>;
  if (bankQuery.isLoading) return <LoadingState />;
  if (bankQuery.isError || !bankQuery.data)
    return (
      <ErrorState message="Não foi possível carregar o banco." onRetry={() => bankQuery.refetch()} isRetrying={bankQuery.isFetching} />
    );

  const bank = bankQuery.data;
  const lastBatch = bank.batches[0];
  const batchBusy = lastBatch && (lastBatch.status === "QUEUED" || lastBatch.status === "RUNNING");
  const counts = Object.fromEntries(
    FILTERS.map((item) => [item.id, bank.items.filter((bankItem) => item.statuses.includes(bankItem.status)).length]),
  ) as Record<Filter, number>;
  const visible = bank.items.filter((item) => FILTERS.find((entry) => entry.id === filter)!.statuses.includes(item.status));
  const busy = decide.isPending;

  return (
    <div className="space-y-4">
      <input
        ref={videoInput}
        type="file"
        accept="video/mp4,video/quicktime"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) uploadVideo.mutate({ file, itemId: recordingFor ?? undefined });
        }}
      />

      <section className="flex flex-wrap items-start gap-3">
        <div className="mr-auto max-w-2xl min-w-0">
          <h2 className="text-lg font-semibold">Banco de criativos</h2>
          <p className="text-muted-foreground text-sm">
            A IA só testa e escala o que está aprovado aqui. Toda segunda chega um lote novo com imagens, postagens que engajaram e roteiros
            para gravar. Uma IA revisora barra antes o que tem texto deformado, logo errada ou pessoa com defeito; vídeo feito por IA sempre
            espera você.
          </p>
        </div>
        {can("ads.manage") && (
          <div className="flex flex-wrap gap-2">
            <Button size="sm" disabled={batchBusy || requestBatch.isPending} onClick={() => requestBatch.mutate()}>
              {batchBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              Pedir lote agora
            </Button>
            <Button size="sm" variant="outline" disabled={uploadVideo.isPending} onClick={() => pickVideo(null)}>
              {uploadVideo.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
              Vídeo da empresa
            </Button>
            <Button size="sm" variant="outline" onClick={() => setLibraryOpen(true)}>
              <Library className="h-4 w-4" /> Da biblioteca
            </Button>
            <Button size="sm" variant="outline" onClick={() => setPostsOpen(true)}>
              <ImagePlus className="h-4 w-4" /> Postagem da página
            </Button>
          </div>
        )}
      </section>

      <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm">
        <span>
          <span className="font-semibold tabular-nums">{bank.counts.approved}</span> aprovado(s) em uso
        </span>
        <span>
          <span className="font-semibold tabular-nums">{bank.counts.waiting}</span> esperando você
        </span>
        <span className="text-muted-foreground">
          {bank.quota.unlimited
            ? `Imagens da IA no mês: ${bank.quota.used} (sem limite nos testes)`
            : `Cota do mês: ${bank.quota.used} de ${bank.quota.limit} imagem(ns) da IA`}
        </span>
      </div>

      {bank.counts.approved + bank.counts.waiting < bank.lowThreshold && (
        <p className="flex items-center gap-2 rounded-md border border-amber-300 bg-amber-50 p-2 text-sm dark:border-amber-800 dark:bg-amber-950/40">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          Banco baixo: com poucos criativos aprovados a IA não tem o que testar. Peça um lote ou envie vídeos da empresa.
        </p>
      )}
      {bank.quota.limit === 0 && (
        <p className="text-muted-foreground text-xs">
          O plano não tem criativos de anúncio por mês: os lotes trazem só postagens e roteiros. Fale com o responsável pelo plano.
        </p>
      )}
      {lastBatch && (
        <p className="text-muted-foreground flex items-center gap-1 text-xs">
          {batchBusy && <Loader2 className="h-3 w-3 animate-spin" />}
          Último lote ({format(new Date(lastBatch.createdAt), "dd/MM HH:mm")}):{" "}
          {batchBusy ? "a IA está preparando…" : (lastBatch.summary ?? lastBatch.error ?? "—")}
        </p>
      )}

      <div role="tablist" aria-label="Situação dos criativos" className="flex flex-wrap gap-1">
        {FILTERS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={filter === item.id}
            onClick={() => setFilter(item.id)}
            className={cn(
              "rounded-full border px-3 py-1 text-xs",
              filter === item.id ? "bg-muted font-medium" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {item.label} <span className="tabular-nums">({counts[item.id]})</span>
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <EmptyState title="Nenhum criativo aqui" />
      ) : (
        <div className="grid gap-3 xl:grid-cols-2">
          {visible.map((item) => (
            <article key={item.id} className="flex flex-col gap-3 rounded-lg border p-3 sm:flex-row">
              <BankMedia item={item} />
              <div className="min-w-0 flex-1 space-y-1.5 text-sm">
                <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                  <span className={cn("rounded px-1.5 py-0.5 font-medium", bankStatusInfo[item.status].className)}>
                    {bankStatusInfo[item.status].label}
                  </span>
                  <span className="bg-muted rounded px-1.5 py-0.5">{bankOriginLabel[item.origin]}</span>
                  {item.revisions > 0 && <span className="text-muted-foreground">ajustado {item.revisions}x</span>}
                </div>
                <p className="font-semibold">{item.angle}</p>
                {item.hypothesis && <p className="text-muted-foreground text-xs">Testa: {item.hypothesis}</p>}
                {item.writing ? (
                  <p className="text-muted-foreground flex items-center gap-1 text-xs">
                    <Loader2 className="h-3 w-3 animate-spin" /> A IA está assistindo o vídeo e escrevendo o anúncio…
                  </p>
                ) : (
                  <>
                    <p className="font-medium">{item.headline}</p>
                    {item.primaryText && <p className="line-clamp-4 whitespace-pre-line">{item.primaryText}</p>}
                    <p className="text-muted-foreground text-xs">WhatsApp: “{item.welcomeMessage}”</p>
                  </>
                )}
                {item.origin === "AI_VIDEO" && (
                  <p className="text-xs font-medium text-violet-700 dark:text-violet-300">
                    {item.requiresApproval ? "Vídeo de IA: passa pela sua aprovação." : "Vídeo de IA: outra IA assiste antes de liberar."}
                  </p>
                )}
                {item.review && item.review.issues.length > 0 && (
                  <ul className="space-y-0.5 text-xs">
                    {item.review.issues.map((issue, index) => (
                      <li key={index} className={issue.severity === "BLOCK" ? "text-destructive" : "text-amber-700 dark:text-amber-300"}>
                        {issue.severity === "BLOCK" ? "Barra: " : "Atenção: "}
                        {issue.message}
                      </li>
                    ))}
                  </ul>
                )}
                {item.cuts && item.cuts.length > 0 && (
                  <div className="text-xs">
                    <p className="font-medium">Cortes sugeridos para um vídeo curto:</p>
                    <ul className="text-muted-foreground">
                      {item.cuts.map((cut, index) => (
                        <li key={index}>
                          {secondsLabel(cut.start)}–{secondsLabel(cut.end)}: {cut.reason}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {item.script && <ScriptDetails script={item.script} open={item.status === "AWAITING_MEDIA"} />}
                {item.feedback && <p className="text-muted-foreground text-xs">Seu pedido de ajuste: {item.feedback}</p>}
                {item.decidedAt && item.decidedByName && (
                  <p className="text-muted-foreground text-xs">
                    Decidido por {item.decidedByName} em {format(new Date(item.decidedAt), "dd/MM HH:mm")}
                  </p>
                )}

                <div className="flex flex-wrap gap-2 pt-1">
                  {can("ads.approve") && ["PENDING_APPROVAL", "REVIEW_REJECTED"].includes(item.status) && !item.writing && (
                    <Button size="sm" disabled={busy || !item.asset} onClick={() => decide.mutate({ item, decision: "APPROVE" })}>
                      <Check className="h-4 w-4" /> Aprovar
                    </Button>
                  )}
                  {can("ads.approve") && ["PENDING_APPROVAL", "REVIEW_REJECTED"].includes(item.status) && !item.writing && (
                    <Button size="sm" variant="outline" disabled={busy} onClick={() => setAdjusting(item)}>
                      <Wand2 className="h-4 w-4" /> Pedir ajuste
                    </Button>
                  )}
                  {item.status === "AWAITING_MEDIA" && can("ads.manage") && (
                    <Button size="sm" disabled={uploadVideo.isPending} onClick={() => pickVideo(item.id)}>
                      <Film className="h-4 w-4" /> Enviar gravação
                    </Button>
                  )}
                  {can("ads.manage") && !["DISCARDED", "RETIRED", "CHANGES_REQUESTED"].includes(item.status) && !item.writing && (
                    <Button size="sm" variant="ghost" onClick={() => openEditor(item)}>
                      <Pencil className="h-4 w-4" /> Editar textos
                    </Button>
                  )}
                  {can("ads.approve") && item.status === "APPROVED" && (
                    <Button size="sm" variant="ghost" disabled={busy} onClick={() => decide.mutate({ item, decision: "RETIRE" })}>
                      Tirar de uso
                    </Button>
                  )}
                  {can("ads.approve") && ["DISCARDED", "RETIRED"].includes(item.status) && (
                    <Button size="sm" variant="ghost" disabled={busy} onClick={() => decide.mutate({ item, decision: "RESTORE" })}>
                      <Undo2 className="h-4 w-4" /> Voltar ao banco
                    </Button>
                  )}
                  {can("ads.approve") && !["DISCARDED", "RETIRED"].includes(item.status) && (
                    <Button size="sm" variant="ghost" disabled={busy} onClick={() => decide.mutate({ item, decision: "DISCARD" })}>
                      <X className="h-4 w-4" /> Descartar
                    </Button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Pedir ajuste */}
      <Dialog open={!!adjusting} onOpenChange={(open) => !open && setAdjusting(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Pedir ajuste</DialogTitle>
            <DialogDescription>
              Diga o que mudar. A IA refaz o texto e, nas imagens dela, a arte também (conta na cota do mês).
            </DialogDescription>
          </DialogHeader>
          <textarea
            aria-label="O que ajustar"
            rows={4}
            maxLength={1000}
            className={textareaClassName}
            placeholder="Ex.: fundo mais claro, sem pessoas, destacar o preço"
            value={feedback}
            onChange={(event) => setFeedback(event.target.value)}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setAdjusting(null)}>
              Cancelar
            </Button>
            <Button
              disabled={!feedback.trim() || decide.isPending}
              onClick={() => adjusting && decide.mutate({ item: adjusting, decision: "REQUEST_CHANGES", note: feedback })}
            >
              Pedir ajuste
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Editar textos */}
      <Dialog open={!!editing} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Textos do anúncio</DialogTitle>
            <DialogDescription>A política de anúncios continua valendo ao salvar.</DialogDescription>
          </DialogHeader>
          {texts && (
            <div className="grid gap-3">
              <div className="grid gap-1">
                <Label htmlFor="bank-angle">Ângulo</Label>
                <Input
                  id="bank-angle"
                  maxLength={120}
                  value={texts.angle}
                  onChange={(event) => setTexts({ ...texts, angle: event.target.value })}
                />
              </div>
              <div className="grid gap-1">
                <Label htmlFor="bank-headline">Título</Label>
                <Input
                  id="bank-headline"
                  maxLength={255}
                  value={texts.headline}
                  onChange={(event) => setTexts({ ...texts, headline: event.target.value })}
                />
              </div>
              <div className="grid gap-1">
                <Label htmlFor="bank-text">Texto principal</Label>
                <textarea
                  id="bank-text"
                  rows={5}
                  maxLength={2000}
                  className={textareaClassName}
                  value={texts.primaryText}
                  onChange={(event) => setTexts({ ...texts, primaryText: event.target.value })}
                />
              </div>
              <div className="grid gap-1">
                <Label htmlFor="bank-description">Descrição (opcional)</Label>
                <Input
                  id="bank-description"
                  maxLength={255}
                  value={texts.description}
                  onChange={(event) => setTexts({ ...texts, description: event.target.value })}
                />
              </div>
              <div className="grid gap-1">
                <Label htmlFor="bank-welcome">Primeira mensagem no WhatsApp</Label>
                <Input
                  id="bank-welcome"
                  maxLength={500}
                  value={texts.welcomeMessage}
                  onChange={(event) => setTexts({ ...texts, welcomeMessage: event.target.value })}
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditing(null)}>
              Cancelar
            </Button>
            <Button disabled={!texts?.primaryText.trim() || saveTexts.isPending} onClick={() => saveTexts.mutate()}>
              Salvar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Criativo da biblioteca */}
      <Dialog open={libraryOpen} onOpenChange={setLibraryOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Criativo da biblioteca</DialogTitle>
            <DialogDescription>
              Imagens e vídeos já enviados para esta conta. Vídeo feito por IA entra esperando sua aprovação.
            </DialogDescription>
          </DialogHeader>
          {assetsQuery.isLoading && <LoadingState />}
          {assetsQuery.data && assetsQuery.data.length === 0 && <EmptyState title="A biblioteca desta conta está vazia" />}
          <div className="grid max-h-[60vh] grid-cols-2 gap-2 overflow-auto sm:grid-cols-4">
            {(assetsQuery.data ?? []).map((asset) => (
              <button
                key={asset.id}
                type="button"
                disabled={addFromLibrary.isPending}
                onClick={() => addFromLibrary.mutate(asset)}
                className="hover:border-primary rounded-md border p-1 text-left text-xs"
              >
                {asset.previewUrl ? (
                  <img src={asset.previewUrl} alt={asset.name} className="aspect-square w-full rounded object-cover" />
                ) : (
                  <div className="bg-muted flex aspect-square w-full items-center justify-center rounded">
                    <Film className="text-muted-foreground h-6 w-6" />
                  </div>
                )}
                <span className="mt-1 line-clamp-2 block">{asset.name}</span>
              </button>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      {/* Postagem da página */}
      <Dialog open={postsOpen} onOpenChange={setPostsOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Postagem da página</DialogTitle>
            <DialogDescription>As postagens lidas na base da marca, das que mais engajaram para as que menos.</DialogDescription>
          </DialogHeader>
          {brandQuery.isLoading && <LoadingState />}
          {brandQuery.data && brandQuery.data.posts.filter((post) => post.mediaUrl).length === 0 && (
            <EmptyState title="Nenhuma postagem com imagem" description="Atualize a base da marca no Piloto automático." />
          )}
          <div className="grid max-h-[60vh] grid-cols-2 gap-2 overflow-auto sm:grid-cols-4">
            {(brandQuery.data?.posts ?? [])
              .filter((post) => post.mediaUrl)
              .sort((first, second) => second.engagement - first.engagement)
              .map((post) => (
                <button
                  key={post.id}
                  type="button"
                  disabled={addFromPost.isPending}
                  onClick={() => addFromPost.mutate(post)}
                  className="hover:border-primary rounded-md border p-1 text-left text-xs"
                >
                  <img src={post.mediaUrl!} alt="" className="aspect-square w-full rounded object-cover" />
                  <span className="text-muted-foreground mt-1 block">
                    {post.likes} curtida(s) · {post.comments} comentário(s)
                  </span>
                </button>
              ))}
          </div>
          {addFromPost.isPending && (
            <p className="text-muted-foreground flex items-center gap-1 text-xs">
              <Loader2 className="h-3 w-3 animate-spin" /> Enviando a imagem para a Meta e passando pela revisora…
            </p>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

const DECISION_TOAST: Record<AdBankDecision, string> = {
  APPROVE: "Criativo aprovado: já pode entrar nos testes",
  REQUEST_CHANGES: "Ajuste pedido; a IA avisa quando refizer",
  DISCARD: "Criativo descartado",
  RETIRE: "Criativo tirado de uso",
  RESTORE: "Criativo de volta ao banco",
};

const BankMedia: FC<{ item: AdBankItem }> = ({ item }) => {
  const className = "aspect-square w-full max-w-64 shrink-0 rounded sm:h-36 sm:w-36";
  if (item.asset?.previewUrl) return <img src={item.asset.previewUrl} alt={item.angle} className={cn(className, "object-cover")} />;

  return (
    <div className={cn(className, "bg-muted text-muted-foreground flex flex-col items-center justify-center gap-1 text-center text-xs")}>
      <Film className="h-6 w-6" />
      {item.asset ? "Vídeo na Meta" : item.origin === "SCRIPT" ? "Grave e envie" : "Sem mídia"}
    </div>
  );
};

const ScriptDetails: FC<{ script: AdBankScript; open: boolean }> = ({ script, open }) => (
  <details open={open} className="rounded-md border p-2 text-xs">
    <summary className="cursor-pointer font-medium">
      Roteiro{script.durationSeconds ? ` (${script.durationSeconds}s)` : ""}: {script.hook}
    </summary>
    <ol className="mt-2 space-y-1.5">
      {script.scenes.map((scene, index) => (
        <li key={index}>
          <span className="font-medium tabular-nums">{scene.time}</span> — {scene.speech}
          {scene.caption && <span className="text-muted-foreground"> · Legenda: {scene.caption}</span>}
          {scene.visual && <span className="text-muted-foreground"> · Imagem: {scene.visual}</span>}
        </li>
      ))}
    </ol>
    {script.callToAction && <p className="mt-2">Chamada: {script.callToAction}</p>}
  </details>
);
