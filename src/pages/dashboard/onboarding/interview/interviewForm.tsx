import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useInterviewMutation } from "@/hooks/use-interview";
import { useUnsavedChangesGuard } from "@/hooks/use-unsaved-changes";
import { cn } from "@/lib/utils";
import { interviewService } from "@/services/api/interviewService";
import { Loader2, Wand2 } from "lucide-react";
import { useState, type FC, type ReactNode } from "react";
import { toast } from "sonner";
import { ATTENDANCE_OPTIONS, SALES_METHOD_OPTIONS, WEEKDAYS } from "./interviewContent";

const DEFAULT_HOURS: InterviewHours = { weekdays: [1, 2, 3, 4, 5], start: "08:00", end: "18:00" };

const Question: FC<{ number: number; title: string; hint?: string; htmlFor?: string; children: ReactNode }> = ({
  number,
  title,
  hint,
  htmlFor,
  children,
}) => (
  <section className="grid gap-2 border-b py-4 last:border-b-0">
    <Label htmlFor={htmlFor} className="flex items-start gap-2 text-sm font-medium">
      <span className="bg-primary/10 text-primary flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs">{number}</span>
      <span className="pt-0.5">{title}</span>
    </Label>
    {hint && <p className="text-muted-foreground -mt-1 pl-8 text-xs">{hint}</p>}
    <div className="pl-8">{children}</div>
  </section>
);

// Opções em botões grandes: no celular é mais fácil que uma lista
const Choice: FC<{ selected: boolean; onClick: () => void; label: string; hint?: string }> = ({ selected, onClick, label, hint }) => (
  <button
    type="button"
    aria-pressed={selected}
    onClick={onClick}
    className={cn(
      "rounded-lg border px-3 py-2.5 text-left text-sm transition-colors",
      selected ? "border-primary bg-primary/5 ring-primary/30 ring-2" : "hover:bg-muted/50",
    )}
  >
    <span className="block font-medium">{label}</span>
    {hint && <span className="text-muted-foreground block text-xs">{hint}</span>}
  </button>
);

type Props = {
  interview: ClientInterview;
  onBuilt: () => void;
  onCancel?: () => void;
};

/** As 8 perguntas da entrevista. "Montar tudo" grava as respostas e põe a montagem na fila. */
export const InterviewForm: FC<Props> = ({ interview, onBuilt, onCancel }) => {
  const initial: InterviewAnswers = { ...interview.answers, hours: interview.answers.hours ?? interview.suggestedHours ?? DEFAULT_HOURS };
  const [answers, setAnswers] = useState<InterviewAnswers>(initial);
  const [isDirty, setIsDirty] = useState(false);
  const { guardDialog } = useUnsavedChangesGuard(isDirty);

  const set = <K extends keyof InterviewAnswers>(key: K, value: InterviewAnswers[K]) => {
    setAnswers((current) => ({ ...current, [key]: value }));
    setIsDirty(true);
  };
  const hours = answers.hours ?? DEFAULT_HOURS;
  const toggleDay = (day: number) =>
    set("hours", {
      ...hours,
      weekdays: hours.weekdays.includes(day) ? hours.weekdays.filter((item) => item !== day) : [...hours.weekdays, day],
    });

  const save = useInterviewMutation((clientId, body: InterviewAnswers) =>
    interviewService.save({ params: { clientId }, body: { answers: body } }),
  );
  const build = useInterviewMutation((clientId, body: InterviewAnswers) =>
    interviewService.build({ params: { clientId }, body: { answers: body } }),
  );

  const hoursValid = hours.weekdays.length > 0 && hours.start < hours.end;
  const missing = [
    !answers.product?.trim() && "o que você vende",
    !answers.salesMethod && "como vende",
    !answers.attendance && "quem atende",
  ].filter(Boolean);
  // Horário inválido não vai para o servidor: some da resposta e o da empresa continua
  const payload = (): InterviewAnswers => ({ ...answers, hours: hoursValid ? hours : null });

  const onSave = () =>
    save.mutate(payload(), {
      onSuccess: () => {
        setIsDirty(false);
        toast.success("Respostas salvas");
      },
    });
  const onBuild = () =>
    build.mutate(payload(), {
      onSuccess: () => {
        setIsDirty(false);
        onBuilt();
      },
    });

  return (
    <div className="bg-card rounded-xl border p-4 shadow-xs md:p-5">
      <Question number={1} title="O que você vende?" hint="Do jeito que você explicaria para um cliente" htmlFor="interview-product">
        <textarea
          id="interview-product"
          maxLength={500}
          rows={3}
          value={answers.product ?? ""}
          placeholder="Ex.: energia solar para casas e pequenos comércios, com instalação"
          onChange={(event) => set("product", event.target.value)}
          className="border-input focus-visible:border-ring focus-visible:ring-ring/50 w-full rounded-md border bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:ring-[3px]"
        />
      </Question>

      <Question number={2} title="Quanto custa, em média, uma venda?" hint="Pode ser um valor aproximado" htmlFor="interview-ticket">
        <div className="flex max-w-xs items-center gap-2">
          <span className="text-muted-foreground text-sm">R$</span>
          <Input
            id="interview-ticket"
            type="number"
            inputMode="decimal"
            min={0}
            value={answers.averageTicket ?? ""}
            onChange={(event) => set("averageTicket", Number.isNaN(event.target.valueAsNumber) ? null : event.target.valueAsNumber)}
          />
        </div>
      </Question>

      <Question number={3} title="Onde você atende?" hint="Cidade, bairros, estado ou o Brasil todo" htmlFor="interview-region">
        <Input
          id="interview-region"
          maxLength={300}
          value={answers.region ?? ""}
          placeholder="Ex.: Campinas e região"
          onChange={(event) => set("region", event.target.value)}
        />
      </Question>

      <Question number={4} title="Como você vende?">
        <div className="grid gap-2 sm:grid-cols-2" role="group" aria-label="Como você vende">
          {SALES_METHOD_OPTIONS.map((option) => (
            <Choice
              key={option.value}
              selected={answers.salesMethod === option.value}
              onClick={() => set("salesMethod", option.value)}
              label={option.label}
              hint={option.hint}
            />
          ))}
        </div>
      </Question>

      <Question number={5} title="Em que horário você atende?">
        <div className="grid gap-3">
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Dias de atendimento">
            {WEEKDAYS.map((day) => (
              <button
                key={day.value}
                type="button"
                aria-pressed={hours.weekdays.includes(day.value)}
                onClick={() => toggleDay(day.value)}
                className={cn(
                  "h-9 min-w-11 rounded-md border px-2 text-sm",
                  hours.weekdays.includes(day.value) ? "bg-primary text-primary-foreground border-primary" : "hover:bg-muted/50",
                )}
              >
                {day.short}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <Label htmlFor="interview-start" className="sr-only">
              Abre às
            </Label>
            <Input
              id="interview-start"
              type="time"
              className="w-28"
              value={hours.start}
              onChange={(event) => set("hours", { ...hours, start: event.target.value })}
            />
            <span className="text-muted-foreground text-sm">às</span>
            <Label htmlFor="interview-end" className="sr-only">
              Fecha às
            </Label>
            <Input
              id="interview-end"
              type="time"
              className="w-28"
              value={hours.end}
              onChange={(event) => set("hours", { ...hours, end: event.target.value })}
            />
          </div>
          {!hoursValid && <p className="text-destructive text-xs">Escolha ao menos um dia e um horário que comece antes de terminar.</p>}
        </div>
      </Question>

      <Question
        number={6}
        title="Sua empresa tem site?"
        hint="A IA lê o site para conhecer melhor o negócio (opcional)"
        htmlFor="interview-site"
      >
        <Input
          id="interview-site"
          inputMode="url"
          maxLength={300}
          value={answers.site ?? ""}
          placeholder="minhaempresa.com.br"
          onChange={(event) => set("site", event.target.value)}
        />
      </Question>

      <Question number={7} title="E Instagram?" hint="Opcional" htmlFor="interview-instagram">
        <Input
          id="interview-instagram"
          maxLength={200}
          value={answers.instagram ?? ""}
          placeholder="@minhaempresa"
          onChange={(event) => set("instagram", event.target.value)}
        />
      </Question>

      <Question number={8} title="Quem vai atender as conversas?">
        <div className="grid gap-2" role="group" aria-label="Quem atende">
          {ATTENDANCE_OPTIONS.map((option) => (
            <Choice
              key={option.value}
              selected={answers.attendance === option.value}
              onClick={() => set("attendance", option.value)}
              label={option.label}
            />
          ))}
        </div>
      </Question>

      <div className="flex flex-col-reverse gap-2 pt-4 sm:flex-row sm:items-center sm:justify-end">
        {onCancel && (
          <Button variant="ghost" onClick={onCancel} disabled={build.isPending || save.isPending}>
            Cancelar
          </Button>
        )}
        <Button variant="outline" onClick={onSave} disabled={build.isPending || save.isPending}>
          {save.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
          Salvar e continuar depois
        </Button>
        <Button onClick={onBuild} disabled={missing.length > 0 || build.isPending || save.isPending}>
          {build.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />}
          Montar tudo
        </Button>
      </div>
      {missing.length > 0 && <p className="text-muted-foreground pt-2 text-right text-xs">Para montar, responda {missing.join(", ")}.</p>}
      {guardDialog}
    </div>
  );
};
