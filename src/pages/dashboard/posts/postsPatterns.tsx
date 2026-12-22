import { Badge } from "@/components/ui/badge";
import { useClientContext } from "@/context/ClientContext/clientContext";
import { useBaseUrl } from "@/hooks/use-baseUrl";
import { socialPostService } from "@/services/api/socialPostService";
import { useQuery } from "@tanstack/react-query";
import type { FC } from "react";
import { Link } from "react-router";
import { socialFormatLabel } from "./postsUtils";

const dimensionLabel: Record<SocialPatternDimension, string> = {
  FORMAT: "Formato",
  HOOK: "Gancho (como começa)",
  VISUAL: "Visual",
  CTA: "Chamada",
  PILLAR: "Pilar",
  WEEKDAY: "Dia da semana",
  PERIOD: "Período do dia",
};
const dimensions = Object.keys(dimensionLabel) as SocialPatternDimension[];

const valueLabel: Partial<Record<SocialPatternDimension, Record<string, string>>> = {
  FORMAT: socialFormatLabel,
  HOOK: {
    PERGUNTA: "Pergunta",
    NUMERO: "Número ou lista",
    ERRO_COMUM: "Erro comum",
    HISTORIA: "História",
    BENEFICIO: "Benefício direto",
    CONTRASTE: "Contraste",
    NOVIDADE: "Novidade",
    OUTRO: "Outro",
  },
  VISUAL: {
    PESSOA: "Pessoa em destaque",
    PRODUTO: "Produto em destaque",
    AMBIENTE: "Ambiente",
    TEXTO: "Texto em destaque",
    ILUSTRACAO: "Ilustração",
    OUTRO: "Outro",
  },
  CTA: {
    SALVAR: "Salvar",
    COMPARTILHAR: "Compartilhar",
    COMENTAR: "Comentar",
    SEGUIR: "Seguir",
    WHATSAPP: "WhatsApp",
    LINK: "Link",
    NENHUMA: "Sem chamada",
  },
  WEEKDAY: { 0: "Domingo", 1: "Segunda", 2: "Terça", 3: "Quarta", 4: "Quinta", 5: "Sexta", 6: "Sábado" },
  PERIOD: { MANHA: "Manhã", TARDE: "Tarde", NOITE: "Noite" },
};

const statusInfo: Record<SocialPatternStatus, { label: string; className: string }> = {
  WINNER: { label: "Funciona", className: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200" },
  WEAK: { label: "Fraco", className: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200" },
  AVERAGE: { label: "Na média", className: "bg-muted text-muted-foreground" },
  TESTING: { label: "Ainda testando", className: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200" },
};

const formatLift = (lift: number) => `${lift.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}x`;

/** O que mais engaja na conta: cada etiqueta contra a média da própria conta, com todas as postagens na mesma idade. */
export const PostsPatterns: FC = () => {
  const { client } = useClientContext();
  const baseUrl = useBaseUrl();
  const query = useQuery({
    meta: { errorHandledInline: true },
    queryKey: ["socialPosts", client.id, "patterns"],
    queryFn: () => socialPostService.findPatterns(client.id),
    staleTime: 5 * 60_000,
  });
  if (query.isLoading) return null;
  if (query.isError || !query.data)
    return <p className="text-muted-foreground text-sm">Não foi possível carregar o que funciona na conta.</p>;
  const { items, best, measured, waiting, byReach } = query.data;

  return (
    <section aria-labelledby="posts-patterns" className="grid gap-3 rounded-xl border p-4">
      <div>
        <h2 id="posts-patterns" className="font-semibold">
          O que funciona na sua conta
        </h2>
        <p className="text-muted-foreground text-xs">
          {measured > 0
            ? `${measured} postagens dos últimos 90 dias, medidas 7 dias depois de publicadas (story, 24 horas). 1x é a média da conta${
                byReach ? ", já descontado o alcance" : ""
              }. A pauta de artes repete o que funciona e reserva uma parte para testar.`
            : "As postagens são comparadas 7 dias depois de publicadas (story, 24 horas). Ainda não há postagens suficientes para comparar."}
          {waiting > 0 && ` ${waiting} ainda não chegaram lá.`}
        </p>
      </div>
      {measured > 0 && (
        <div className="grid gap-4 md:grid-cols-2">
          {dimensions.map((dimension) => {
            const rows = items.filter((item) => item.dimension === dimension);
            if (!rows.length) return null;
            return (
              <div key={dimension} className="min-w-0">
                <h3 className="mb-1 text-sm font-medium">{dimensionLabel[dimension]}</h3>
                <ul className="grid gap-1">
                  {rows.map((item) => (
                    <li key={item.value} className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
                      <span className="min-w-0 flex-1 truncate">{valueLabel[dimension]?.[item.value] ?? item.value}</span>
                      <span className="text-muted-foreground text-xs tabular-nums">
                        {item.posts} {item.posts === 1 ? "post" : "posts"}
                        {item.conversations !== null && ` · ${item.conversations} conversas`}
                      </span>
                      <span className="w-10 text-right font-medium tabular-nums">{formatLift(item.lift)}</span>
                      <Badge variant="outline" className={statusInfo[item.status].className}>
                        {statusInfo[item.status].label}
                      </Badge>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      )}
      {best.length > 0 && (
        <div>
          <h3 className="mb-1 text-sm font-medium">Postagens acima da média</h3>
          <ul className="grid gap-1 text-sm">
            {best.map((post) => (
              <li key={post.id} className="flex items-center gap-2">
                <Link to={`${baseUrl}/posts/${post.id}`} className="min-w-0 flex-1 truncate underline-offset-2 hover:underline">
                  {post.title}
                </Link>
                <span className="text-muted-foreground text-xs">{socialFormatLabel[post.format]}</span>
                <span className="font-medium tabular-nums">{formatLift(post.lift)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
};
