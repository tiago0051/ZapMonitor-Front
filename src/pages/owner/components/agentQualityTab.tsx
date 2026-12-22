import { EmptyState, ErrorState, LoadingState } from "@/components/state-message";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ownerService } from "@/services/api/ownerService";
import { useQuery } from "@tanstack/react-query";
import type { FC, ReactNode } from "react";
import { formatCurrency, formatNumber } from "../ownerFormat";

const percent = (value: number | null) => (value === null ? "—" : `${Math.round(value * 100)}%`);
const decimal = (value: number) => value.toLocaleString("pt-BR", { maximumFractionDigits: 1 });

const Section = ({ title, description, children }: { title: string; description: string; children: ReactNode }) => (
  <Card className="gap-3">
    <CardHeader>
      <CardTitle>{title}</CardTitle>
      <CardDescription>{description}</CardDescription>
    </CardHeader>
    <CardContent className="overflow-x-auto">{children}</CardContent>
  </Card>
);

/**
 * Qualidade e custo da agência de IA: quanto cada agente roda e custa, como cada validador se sai contra as pessoas e os
 * limites de uso que o consumo medido sugere (os limites seguem desligados).
 */
export const AgentQualityTab: FC<{ period: OwnerPeriodRequestQuery }> = ({ period }) => {
  const query = useQuery({
    meta: { errorHandledInline: true },
    queryKey: ["owner", "agentQuality", period],
    queryFn: () => ownerService.findAgentQuality(period),
  });
  if (query.isLoading) return <LoadingState />;
  if (query.isError || !query.data)
    return <ErrorState message="Não foi possível carregar a qualidade dos agentes" onRetry={() => query.refetch()} />;
  const { agents, validators, limits, costPerMillionTokens, usageWindowDays } = query.data;
  const totalCost = agents.reduce((sum, agent) => sum + agent.cost, 0);

  return (
    <div className="flex flex-col gap-4">
      <Section
        title="Agentes"
        description={`Execuções, falhas, tokens e custo no período (${formatCurrency(costPerMillionTokens)} por milhão de tokens). Total: ${formatCurrency(totalCost)}.`}
      >
        {agents.length ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Agente</TableHead>
                <TableHead className="text-right">Execuções</TableHead>
                <TableHead className="text-right">Falhas</TableHead>
                <TableHead className="text-right">Tokens</TableHead>
                <TableHead className="text-right">Custo</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {agents.map((agent) => (
                <TableRow key={agent.agentId}>
                  <TableCell>
                    <span className="block">{agent.label ?? agent.agentId}</span>
                    <span className="text-muted-foreground text-xs">{agent.agentId}</span>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{formatNumber(agent.runs)}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatNumber(agent.failed)}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatNumber(agent.totalTokens)}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatCurrency(agent.cost)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <EmptyState title="Nenhuma execução no período" />
        )}
      </Section>

      <Section
        title="Validadores"
        description="Quanto cada validador aprova, barra e fica em dúvida; as decisões das pessoas e a concordância na amostra semanal."
      >
        {validators.length ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Validador</TableHead>
                <TableHead className="text-right">Validações</TableHead>
                <TableHead className="text-right">Aprova</TableHead>
                <TableHead className="text-right">Barrou / dúvida / código</TableHead>
                <TableHead className="text-right">Pessoas aprovaram / recusaram</TableHead>
                <TableHead className="text-right">Concordância na amostra</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {validators.map((validator) => (
                <TableRow key={validator.validatorId}>
                  <TableCell>{validator.label}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatNumber(validator.total)}</TableCell>
                  <TableCell className="text-right tabular-nums">{percent(validator.passRate)}</TableCell>
                  <TableCell className="text-right tabular-nums">
                    {validator.failed} / {validator.unsure} / {validator.codeFailed}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {validator.humanApproved} / {validator.humanRejected}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {percent(validator.sampleAgreement)}
                    {validator.sampleAgree + validator.sampleDisagree > 0 && (
                      <span className="text-muted-foreground text-xs"> ({validator.sampleAgree + validator.sampleDisagree})</span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <EmptyState title="Nenhuma validação no período" />
        )}
      </Section>

      <Section
        title="Limites de uso sugeridos"
        description={`Pelo consumo medido dos tenants nos últimos ${usageWindowDays} dias: 90% cabem no limite com 20% de folga. Só sugestão; os limites seguem desligados.`}
      >
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Recurso</TableHead>
              <TableHead className="text-right">Tenants que usaram</TableHead>
              <TableHead className="text-right">Mediana</TableHead>
              <TableHead className="text-right">90%</TableHead>
              <TableHead className="text-right">Maior</TableHead>
              <TableHead className="text-right">Sugerido</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {limits.map((limit) => (
              <TableRow key={limit.resource}>
                <TableCell>
                  <span className="block">{limit.label}</span>
                  <span className="text-muted-foreground text-xs">{limit.unit}</span>
                </TableCell>
                <TableCell className="text-right tabular-nums">{limit.tenants}</TableCell>
                <TableCell className="text-right tabular-nums">{decimal(limit.p50)}</TableCell>
                <TableCell className="text-right tabular-nums">{decimal(limit.p90)}</TableCell>
                <TableCell className="text-right tabular-nums">{decimal(limit.max)}</TableCell>
                <TableCell className="text-right tabular-nums">
                  {decimal(limit.suggested)}
                  {!limit.enoughData && (
                    <Badge variant="outline" className="ml-2">
                      pouca amostra
                    </Badge>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Section>
    </div>
  );
};
