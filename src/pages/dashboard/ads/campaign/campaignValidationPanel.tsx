import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { format } from "date-fns";
import { CheckCircle2, Loader2, ShieldAlert, ShieldCheck, ShieldQuestion } from "lucide-react";
import type { FC } from "react";

const STATUS: Record<AdDraftValidationStatus, { label: string; className: string }> = {
  PASSED: { label: "Aprovada", className: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300" },
  FAILED: { label: "Reprovada", className: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300" },
  UNSURE: { label: "Em dúvida", className: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300" },
  CODE_FAILED: { label: "Barrada pelas regras", className: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300" },
};

const ICON: Record<AdDraftValidationStatus, typeof ShieldCheck> = {
  PASSED: ShieldCheck,
  FAILED: ShieldAlert,
  UNSURE: ShieldQuestion,
  CODE_FAILED: ShieldAlert,
};

type Props = {
  validation: AdDraftValidation | null | undefined;
  // O plano na tela mudou e ainda não foi salvo: o parecer é do salvo
  isStale: boolean;
  isValidating: boolean;
  canValidate: boolean;
  onValidate: () => void;
};

/**
 * Validador de campanha (agência de IA): a campanha só é criada na Meta depois dele. Política da Meta, região e verba
 * dentro do mandato são conferidas por regra; a IA olha oferta, público, verba e rastreio.
 */
export const CampaignValidationPanel: FC<Props> = ({ validation, isStale, isValidating, canValidate, onValidate }) => {
  const current = !!validation?.current && !isStale;
  const status = validation ? STATUS[validation.status] : null;
  const Icon = validation ? ICON[validation.status] : ShieldQuestion;

  return (
    <div className="space-y-2 rounded-md border p-3">
      <div className="flex flex-wrap items-center gap-2">
        <Icon className="text-muted-foreground h-4 w-4" />
        <p className="text-sm font-medium">Validador de campanha</p>
        {status && current && <Badge className={status.className}>{status.label}</Badge>}
        {validation && !current && <Badge variant="outline">Plano mudou: valide de novo</Badge>}
        {canValidate && (
          <Button size="sm" variant="outline" className="ml-auto" disabled={isValidating} onClick={onValidate}>
            {isValidating ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
            {validation ? "Validar de novo" : "Validar campanha"}
          </Button>
        )}
      </div>
      {!validation && (
        <p className="text-muted-foreground text-xs">
          Antes de criar na Meta, a campanha passa pelo validador: política da Meta, região da empresa e verba dentro do mandato por regra,
          e a IA confere oferta, público, verba e rastreio da venda. Ao criar, ele roda sozinho se você ainda não validou.
        </p>
      )}
      {validation && current && (
        <>
          {validation.summary && <p className="text-sm">{validation.summary}</p>}
          {validation.reasons.length > 0 && (
            <ul className="list-disc space-y-1 pl-5 text-sm text-amber-700 dark:text-amber-400">
              {validation.reasons.map((reason) => (
                <li key={reason}>{reason}</li>
              ))}
            </ul>
          )}
          <p className="text-muted-foreground text-xs">
            Validada em {format(new Date(validation.checkedAt), "dd/MM HH:mm")}
            {validation.aiChecked ? "" : " · só as regras (a IA não está ativa)"}
            {validation.overriddenByUserId ? " · publicada com a sua confirmação, contra o parecer" : ""}
          </p>
          {(validation.status === "FAILED" || validation.status === "UNSURE") && (
            <p className="text-muted-foreground text-xs">
              Ajuste o plano e valide de novo. Se discordar do validador, você pode criar mesmo assim confirmando; isso ajuda a calibrá-lo.
            </p>
          )}
        </>
      )}
    </div>
  );
};
