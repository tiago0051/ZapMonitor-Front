import { LoadingState } from "@/components/state-message";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { crmSelectClassName } from "@/pages/dashboard/crm/crmUtils";
import { metaAdsService } from "@/services/api/metaAdsService";
import { requestErrorHandling } from "@/utils/request";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, CircleAlert, Loader2 } from "lucide-react";
import { useEffect, useState, type FC } from "react";
import { toast } from "sonner";

type PickKey = keyof MetaSetupPicks;

type ChoiceRowProps = {
  id: string;
  title: string;
  // Explica para que serve, em linguagem simples
  hint: string;
  choice: MetaSetupChoice;
  value: string;
  onChange: (value: string) => void;
  emptyText: string;
  disabled: boolean;
};

const ChoiceRow: FC<ChoiceRowProps> = ({ id, title, hint, choice, value, onChange, emptyText, disabled }) => (
  <section className="space-y-1.5" aria-labelledby={`${id}-title`}>
    <div className="flex items-center gap-2">
      {choice.status === "DONE" ? (
        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden />
      ) : (
        <CircleAlert className="h-4 w-4 shrink-0 text-amber-600" aria-hidden />
      )}
      <h3 id={`${id}-title`} className="text-sm font-semibold">
        {title}
      </h3>
      {choice.autoChosen && <Badge variant="secondary">escolhida sozinha</Badge>}
    </div>
    <p className="text-muted-foreground text-xs">{hint}</p>
    {choice.status === "DONE" && <p className="text-sm">{choice.chosenName ?? choice.chosenId}</p>}
    {choice.status === "NONE" && <p className="text-sm text-amber-700 dark:text-amber-400">{emptyText}</p>}
    {choice.status === "CONFIRM" && (
      <>
        <p className="text-sm">Encontramos mais de uma. Deixamos marcada a mais provável; confira:</p>
        <select
          id={id}
          aria-label={title}
          className={`${crmSelectClassName} w-full`}
          value={value}
          disabled={disabled}
          onChange={(event) => onChange(event.target.value)}
        >
          {choice.options.map((option) => (
            <option key={option.id} value={option.id}>
              {option.name}
              {option.detail ? ` · ${option.detail}` : ""}
            </option>
          ))}
        </select>
      </>
    )}
  </section>
);

type MetaSetupSheetProps = {
  clientId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

/**
 * Conectar de uma vez: logo depois do login com a Meta o sistema escolhe a conta de anúncios, a página (com o Instagram) e
 * o conjunto de dados quando só há uma opção. Com várias, a mais provável vem marcada e o cliente confirma aqui.
 */
export const MetaSetupSheet: FC<MetaSetupSheetProps> = ({ clientId, open, onOpenChange }) => (
  <Sheet open={open} onOpenChange={onOpenChange}>
    <SheetContent className="w-full overflow-y-auto sm:max-w-md">
      {/* O conteúdo só existe aberto: cada abertura confere de novo o que a conexão enxerga agora */}
      <MetaSetupBody clientId={clientId} onClose={() => onOpenChange(false)} />
    </SheetContent>
  </Sheet>
);

const MetaSetupBody: FC<{ clientId: string; onClose: () => void }> = ({ clientId, onClose }) => {
  const queryClient = useQueryClient();
  const [setup, setSetup] = useState<MetaSetup | null>(null);
  const [picks, setPicks] = useState<Record<PickKey, string>>({ metaAccountId: "", metaPageId: "", datasetId: "" });

  const run = useMutation({
    mutationFn: (body: MetaSetupPicks) => metaAdsService.runSetup({ params: { clientId }, body }),
    onError: requestErrorHandling,
    onSuccess: (result, body) => {
      setSetup(result);
      setPicks({
        metaAccountId: result.adAccount?.chosenId ?? "",
        metaPageId: result.page.chosenId ?? "",
        datasetId: result.dataset?.chosenId ?? "",
      });
      void queryClient.invalidateQueries({ queryKey: ["metaAds"] });
      void queryClient.invalidateQueries({ queryKey: ["onboarding"] });
      if (Object.keys(body).length) toast.success("Escolhas salvas");
    },
  });

  useEffect(() => {
    run.mutate({});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pending = setup
    ? (
        [
          ["metaAccountId", setup.adAccount],
          ["metaPageId", setup.page],
          ["datasetId", setup.dataset],
        ] as const
      ).filter(([, choice]) => choice?.status === "CONFIRM")
    : [];
  // Conta antes do conjunto de dados: o conjunto só aparece depois da conta escolhida
  const confirm = () =>
    run.mutate(Object.fromEntries(pending.map(([key]) => [key, picks[key]]).filter(([, value]) => !!value)) as MetaSetupPicks);
  const setPick = (key: PickKey) => (value: string) => setPicks((current) => ({ ...current, [key]: value }));

  return (
    <>
      <SheetHeader>
        <SheetTitle>Conferir a conexão com a Meta</SheetTitle>
        <SheetDescription>
          O que tinha uma opção só já foi escolhido. Se aparecer mais de uma, confirme a que é da sua empresa.
        </SheetDescription>
      </SheetHeader>

      <div className="space-y-5 px-4">
        {!setup && <LoadingState className="py-8" />}
        {setup && (
          <>
            {setup.adAccount && (
              <ChoiceRow
                id="meta-setup-account"
                title="Conta de anúncios"
                hint="Onde as campanhas são criadas e de onde vêm os resultados."
                choice={setup.adAccount}
                value={picks.metaAccountId}
                onChange={setPick("metaAccountId")}
                emptyText="Nenhuma conta de anúncios foi liberada. Conecte de novo e marque a conta da empresa em editar acesso."
                disabled={run.isPending}
              />
            )}
            <ChoiceRow
              id="meta-setup-page"
              title="Página do Facebook"
              hint="Aparece nos anúncios e é de onde lemos a identidade da marca."
              choice={setup.page}
              value={picks.metaPageId}
              onChange={setPick("metaPageId")}
              emptyText="Nenhuma página apareceu. Conecte de novo e marque a página da empresa."
              disabled={run.isPending}
            />
            {setup.page.status === "DONE" && (
              <p className="text-sm">
                Instagram:{" "}
                {setup.instagramUsername ? (
                  <span className="font-medium">@{setup.instagramUsername}</span>
                ) : (
                  <span className="text-muted-foreground">nenhuma conta profissional ligada a esta página</span>
                )}
              </p>
            )}
            {setup.identity === "REFRESHING" && (
              <p className="text-muted-foreground flex items-center gap-2 text-xs">
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />A IA está lendo a página para montar a identidade da marca. Leva
                alguns minutos.
              </p>
            )}
            {setup.identity === "NO_AI" && (
              <p className="text-muted-foreground text-xs">
                A identidade da marca não foi lida agora: a IA não está disponível no seu plano ou acabou a cota do mês.
              </p>
            )}
            {setup.dataset && (
              <ChoiceRow
                id="meta-setup-dataset"
                title="Cadastros dos formulários"
                hint="Conjunto de dados da Meta que recebe o aviso de venda de quem veio por formulário."
                choice={setup.dataset}
                value={picks.datasetId}
                onChange={setPick("datasetId")}
                emptyText="A conta não tem conjunto de dados. Só faz falta se você usa formulário de cadastro nos anúncios."
                disabled={run.isPending}
              />
            )}
            {setup.adAccount && (
              <p className="text-sm">
                Avisar as vendas para a Meta:{" "}
                {setup.saleEventEnabled ? (
                  <span className="font-medium text-emerald-700 dark:text-emerald-400">
                    ligado{setup.saleEventAutoEnabled ? " agora" : ""}
                  </span>
                ) : (
                  <span className="text-muted-foreground">liga sozinho quando o WhatsApp oficial estiver conectado</span>
                )}
              </p>
            )}
          </>
        )}
      </div>

      <SheetFooter>
        {pending.length > 0 ? (
          <Button onClick={confirm} disabled={run.isPending}>
            {run.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            Confirmar escolhas
          </Button>
        ) : (
          <Button variant="outline" onClick={onClose} disabled={run.isPending}>
            Fechar
          </Button>
        )}
      </SheetFooter>
    </>
  );
};
