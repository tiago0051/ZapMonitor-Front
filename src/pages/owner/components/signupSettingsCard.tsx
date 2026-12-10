import { ErrorState, LoadingState } from "@/components/state-message";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { billingFeatureResources, billingResourceLabel } from "@/contants/billingContants";
import { signupService } from "@/services/api/signupService";
import { requestErrorHandling } from "@/utils/request";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { formatNumber } from "../ownerFormat";

/** Contato do comercial; o estado nasce das configurações salvas (o componente remonta quando elas mudam). */
const SalesContactForm = ({ settings }: { settings: SignupSettings }) => {
  const queryClient = useQueryClient();
  const [contact, setContact] = useState<SaveSignupSettingsBody>({
    salesContactName: settings.salesContactName,
    salesWhatsapp: settings.salesWhatsapp,
    salesEmail: settings.salesEmail,
  });

  const saveSettings = useMutation({
    mutationFn: signupService.saveSettings,
    onError: requestErrorHandling,
    onSuccess: (saved) => {
      queryClient.setQueryData(["owner", "signupSettings"], saved);
      toast.success("Contato do comercial salvo");
    },
  });

  const change = (values: Partial<SaveSignupSettingsBody>) => setContact((current) => ({ ...current, ...values }));
  const isDirty =
    (contact.salesContactName ?? "") !== (settings.salesContactName ?? "") ||
    (contact.salesWhatsapp ?? "") !== (settings.salesWhatsapp ?? "") ||
    (contact.salesEmail ?? "") !== (settings.salesEmail ?? "");

  return (
    <>
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="space-y-1">
          <Label htmlFor="sales-contact-name">Nome do contato</Label>
          <Input
            id="sales-contact-name"
            maxLength={80}
            placeholder="Ex.: Equipe comercial"
            value={contact.salesContactName ?? ""}
            onChange={(event) => change({ salesContactName: event.target.value || null })}
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="sales-contact-whatsapp">WhatsApp</Label>
          <Input
            id="sales-contact-whatsapp"
            type="tel"
            inputMode="tel"
            maxLength={30}
            placeholder="(11) 98765-4321"
            value={contact.salesWhatsapp ?? ""}
            onChange={(event) => change({ salesWhatsapp: event.target.value || null })}
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="sales-contact-email">E-mail</Label>
          <Input
            id="sales-contact-email"
            type="email"
            maxLength={160}
            placeholder="vendas@empresa.com"
            value={contact.salesEmail ?? ""}
            onChange={(event) => change({ salesEmail: event.target.value || null })}
          />
        </div>
      </div>
      <p className="text-muted-foreground text-xs">
        O WhatsApp também aparece para as empresas que já têm implantador, junto do e-mail dele, porque o cadastro do implantador não tem
        telefone.
      </p>
      <Button className="self-start" disabled={!isDirty || saveSettings.isPending} onClick={() => saveSettings.mutate(contact)}>
        Salvar contato
      </Button>
    </>
  );
};

/**
 * Entrada sem implantador (o7): o que a empresa criada pelo cadastro recebe no teste grátis e quem atende o "Falar com a
 * gente" quando ela não tem implantador responsável. Pagamento pelo sistema não existe: o fim do teste leva a esse contato.
 */
export const SignupSettingsCard = () => {
  const findSettingsQuery = useQuery({
    meta: { errorHandledInline: true },
    queryKey: ["owner", "signupSettings"],
    queryFn: signupService.findSettings,
  });
  const settings = findSettingsQuery.data;

  const trialSummary = settings?.trialItems
    .filter((item) => item.quantity > 0)
    .map((item) =>
      billingFeatureResources.includes(item.resource)
        ? billingResourceLabel[item.resource]
        : `${formatNumber(item.quantity)} ${billingResourceLabel[item.resource]}`,
    )
    .join(" · ");

  return (
    <Card className="gap-3">
      <CardHeader>
        <CardTitle>Cadastro sem implantador</CardTitle>
        <CardDescription>
          Quem cria a conta sozinho cria a empresa com um teste grátis. No fim do teste, o acesso é bloqueado como num plano vencido e a
          tela leva ao contato do implantador responsável ou, sem responsável, ao comercial abaixo.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {findSettingsQuery.isLoading && <LoadingState />}
        {findSettingsQuery.isError && (
          <ErrorState
            message="Não foi possível buscar as configurações do cadastro."
            onRetry={() => findSettingsQuery.refetch()}
            isRetrying={findSettingsQuery.isFetching}
          />
        )}
        {settings && (
          <>
            <div className="rounded-md border p-3 text-sm">
              <p className="font-medium">
                Teste grátis de {settings.trialDays} dias ·{" "}
                {settings.trialPlanTemplate ? `modelo ${settings.trialPlanTemplate.name}` : "padrão do sistema"}
              </p>
              <p className="text-muted-foreground mt-1 text-xs">{trialSummary || "Nenhum recurso"}</p>
              <p className="text-muted-foreground mt-1 text-xs">
                Para trocar, marque "Usar no teste grátis do cadastro" num modelo abaixo. Sem modelo marcado vale o padrão do sistema.
              </p>
            </div>

            <SalesContactForm
              key={[settings.salesContactName, settings.salesWhatsapp, settings.salesEmail].join("|")}
              settings={settings}
            />
          </>
        )}
      </CardContent>
    </Card>
  );
};
