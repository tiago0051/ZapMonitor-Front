import { useBaseUrl } from "@/hooks/use-baseUrl";
import { useToday } from "@/hooks/use-today";
import { ArrowRight, CheckCircle2, Sun } from "lucide-react";
import type { FC } from "react";
import { Link } from "react-router";

/** Entrada da tela Hoje no início: quantas coisas esperam a pessoa e as duas primeiras, numa linha que leva para lá. */
export const TodaySummaryCard: FC = () => {
  const baseUrl = useBaseUrl();
  const todayQuery = useToday();
  // Erro ou carregando: o início segue sem o cartão (a tela Hoje mostra o erro)
  if (!todayQuery.data) return null;

  const items = todayQuery.data.items;
  const preview = items
    .slice(0, 2)
    .map((item) => item.title)
    .join(" · ");

  return (
    <Link
      to={`${baseUrl}/hoje`}
      className="bg-card hover:bg-accent/50 focus-visible:ring-ring flex items-center gap-3 rounded-xl border p-4 shadow-xs transition-colors focus-visible:ring-2 focus-visible:outline-none"
    >
      <span className="bg-primary/10 text-primary flex h-10 w-10 shrink-0 items-center justify-center rounded-full">
        {items.length ? <Sun className="h-5 w-5" aria-hidden /> : <CheckCircle2 className="h-5 w-5" aria-hidden />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">
          {items.length
            ? `Hoje: ${items.length === 1 ? "1 coisa espera" : `${items.length} coisas esperam`} por você`
            : "Hoje: nada esperando por você"}
        </span>
        {preview && <span className="text-muted-foreground block truncate text-sm">{preview}</span>}
      </span>
      <ArrowRight className="text-muted-foreground h-4 w-4 shrink-0" aria-hidden />
    </Link>
  );
};
