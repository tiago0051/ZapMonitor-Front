import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useBaseUrl } from "@/hooks/use-baseUrl";
import { ArrowRight, ListChecks, X } from "lucide-react";
import type { FC } from "react";
import { Link } from "react-router";
import type { GuideStep } from "./gettingStartedSteps";

type GuideBarProps = {
  steps: (GuideStep & { done: boolean })[];
  onShowAll: () => void;
  onHide: () => void;
};

/** Primeiros passos numa linha só: o próximo passo e o andamento; a lista inteira abre sob demanda. */
export const GuideBar: FC<GuideBarProps> = ({ steps, onShowAll, onHide }) => {
  const baseUrl = useBaseUrl();
  const doneCount = steps.filter((step) => step.done).length;
  const next = steps.find((step) => !step.done);
  if (!next) return null;

  return (
    <section aria-label="Primeiros passos" className="bg-card flex flex-wrap items-center gap-3 rounded-xl border px-4 py-3 shadow-xs">
      <ListChecks className="text-primary h-5 w-5 shrink-0" aria-hidden />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm">
          <span className="font-medium">Próximo passo:</span> {next.title}
        </p>
        <div className="mt-1 flex items-center gap-2">
          <Progress value={(doneCount / steps.length) * 100} className="h-1 max-w-40" aria-hidden />
          <span className="text-muted-foreground text-xs tabular-nums">
            {doneCount} de {steps.length}
          </span>
        </div>
      </div>
      <div className="flex items-center gap-1">
        <Button asChild size="sm">
          <Link to={`${baseUrl}/${next.url}`}>
            {next.action}
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </Button>
        <Button size="sm" variant="ghost" onClick={onShowAll}>
          Ver todos
        </Button>
        <Button size="icon" variant="ghost" className="text-muted-foreground size-8" onClick={onHide} aria-label="Ocultar primeiros passos">
          <X className="h-4 w-4" />
        </Button>
      </div>
    </section>
  );
};
