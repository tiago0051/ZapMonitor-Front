import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useClientContext } from "@/context/ClientContext/clientContext";
import { useBaseUrl } from "@/hooks/use-baseUrl";
import { cn } from "@/lib/utils";
import { ArrowRight, CheckCircle2, Circle, Target } from "lucide-react";
import type { FC } from "react";
import { Link } from "react-router";
import { ITEM_CONTENT, MISSION_CONTENT } from "./onboardingContent";

/**
 * Começo guiado (o5): missões dos 30 dias depois do primeiro cliente. Uma em destaque, as próximas listadas; cada uma
 * some quando é feita de verdade no sistema, não por clique.
 */
export const OnboardingMissionsSection: FC<{ missions: OnboardingMissions }> = ({ missions }) => {
  const { can } = useClientContext();
  const baseUrl = useBaseUrl();
  const featured = missions.items.find((item) => item.mission === missions.featured) ?? null;
  const done = missions.items.filter((item) => item.done).length;
  const featuredContent = featured ? ITEM_CONTENT[featured.mission] : null;

  return (
    <section aria-labelledby="missions-title" className="space-y-3">
      <div className="bg-card border-primary/40 rounded-xl border p-4 shadow-xs md:p-5">
        <div className="flex items-start gap-3">
          <span className="bg-primary/10 text-primary flex h-10 w-10 shrink-0 items-center justify-center rounded-full">
            <Target className="h-5 w-5" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-primary text-xs font-medium">
              Primeiros 30 dias · dia {Math.min(missions.day, 30)} · {done} de {missions.items.length} missões
            </p>
            <h2 id="missions-title" className="text-lg font-semibold">
              {featured && featuredContent ? featuredContent.label : "Missões concluídas"}
            </h2>
            <p className="text-muted-foreground text-sm">
              {featured
                ? MISSION_CONTENT[featured.mission].why
                : "Você já usa o sistema no dia a dia. Agora é atender, marcar as vendas e aprovar o que a IA preparar."}
            </p>
          </div>
        </div>
        <Progress value={(done / Math.max(missions.items.length, 1)) * 100} className="mt-3 h-1.5" aria-hidden />
        {featured && featuredContent && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <span className="text-muted-foreground text-xs">
              {featured.available ? MISSION_CONTENT[featured.mission].when : `A partir do dia ${featured.fromDay + 1}`} · some sozinha
              quando você fizer
            </span>
            {can(featuredContent.permission) && (
              <Button asChild size="sm">
                <Link to={`${baseUrl}/${featured.target}`}>
                  {featuredContent.action}
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
              </Button>
            )}
          </div>
        )}
      </div>

      <ol className="bg-card divide-y overflow-hidden rounded-xl border shadow-xs" aria-label="Todas as missões">
        {missions.items.map((item) => {
          const content = ITEM_CONTENT[item.mission];
          const isFeatured = item.mission === missions.featured;
          return (
            <li key={item.mission} className={cn("flex flex-wrap items-center gap-3 px-4 py-3 md:px-5", isFeatured && "bg-primary/5")}>
              {item.done ? (
                <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" aria-hidden />
              ) : (
                <Circle className="text-muted-foreground h-5 w-5 shrink-0" aria-hidden />
              )}
              <span className="min-w-0 flex-1 basis-48">
                <span className={cn("block text-sm", item.done && "text-muted-foreground")}>
                  {content?.label}
                  <span className="sr-only">{item.done ? " (feita)" : " (falta)"}</span>
                </span>
                <span className="text-muted-foreground block text-xs">{MISSION_CONTENT[item.mission].when}</span>
              </span>
              {isFeatured && <Badge>Agora</Badge>}
              {!item.done && !isFeatured && content && can(content.permission) && (
                <Button asChild size="sm" variant="outline">
                  <Link to={`${baseUrl}/${item.target}`}>{content.action}</Link>
                </Button>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
};
