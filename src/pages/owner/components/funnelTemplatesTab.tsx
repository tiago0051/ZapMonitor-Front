import { useConfirm } from "@/components/confirm-dialog";
import { ErrorState, LoadingState } from "@/components/state-message";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { stageOwnerLabel } from "@/pages/dashboard/crm/crmUtils";
import { textareaClassName } from "@/pages/dashboard/strategies/strategyUtils";
import { ownerFunnelTemplateService } from "@/services/api/funnelMoldService";
import { requestErrorHandling } from "@/utils/request";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Pencil, Plus, RotateCcw, Trash2 } from "lucide-react";
import { useState, type FC } from "react";
import { toast } from "sonner";

const queryKey = ["owner", "funnelTemplates"];

const sourceLabel: Record<FunnelTemplateEntry["source"], string | null> = { SYSTEM: null, EDITED: "Editado", CUSTOM: "Criado por você" };

const toTemplate = ({ key, name, description, bestFor, segments, blueprint }: FunnelTemplateEntry): FunnelTemplate => ({
  key,
  name,
  description,
  bestFor,
  segments,
  blueprint,
});

/** Modelos de funil (d-01): os padrões vêm do código; o dono edita, cria novos e esconde os que não quer oferecer. */
export const FunnelTemplatesTab = () => {
  const queryClient = useQueryClient();
  const { confirm, confirmDialog } = useConfirm();
  const [editor, setEditor] = useState<{ editing: FunnelTemplateEntry | null; base: FunnelTemplate } | null>(null);

  const query = useQuery({ queryKey, queryFn: ownerFunnelTemplateService.findAll });
  const refresh = () => queryClient.invalidateQueries({ queryKey });

  const toggle = useMutation({
    mutationFn: (template: FunnelTemplateEntry) => ownerFunnelTemplateService.setEnabled(template.key, !template.enabled),
    onError: requestErrorHandling,
    onSuccess: (saved) => {
      refresh();
      toast.success(saved.enabled ? "Modelo visível para os tenants" : "Modelo escondido");
    },
  });
  const reset = useMutation({
    mutationFn: (key: string) => ownerFunnelTemplateService.resetOrDelete(key),
    onError: requestErrorHandling,
    onSuccess: () => {
      refresh();
      toast.success("Pronto");
    },
  });

  if (query.isLoading) return <LoadingState />;
  if (query.isError || !query.data)
    return <ErrorState message="Não foi possível carregar os modelos de funil" onRetry={() => query.refetch()} />;

  return (
    <div className="space-y-4">
      {confirmDialog}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <p className="text-muted-foreground max-w-2xl text-sm">
          Modelos de venda que os tenants usam para criar funis sob medida. A IA também parte deles para adaptar ao negócio.
        </p>
        <Button
          variant="outline"
          disabled={!query.data.length}
          onClick={() => setEditor({ editing: null, base: { ...toTemplate(query.data[0]), key: "novo-modelo", name: "Novo modelo" } })}
        >
          <Plus className="h-4 w-4" />
          Novo modelo
        </Button>
      </div>

      <ul className="grid gap-3">
        {query.data.map((template) => (
          <li key={template.key} className={cn("rounded-lg border p-4", !template.enabled && "opacity-60")}>
            <div className="flex flex-wrap items-start gap-2">
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium">{template.name}</span>
                  {sourceLabel[template.source] && <Badge variant="outline">{sourceLabel[template.source]}</Badge>}
                  {!template.enabled && <Badge variant="secondary">Escondido</Badge>}
                </div>
                <p className="text-muted-foreground text-sm">{template.description}</p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {template.blueprint.stages.map((stage) => (
                    <span key={stage.key} className="bg-muted inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs">
                      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: stage.color }} />
                      {stage.name}
                      {stage.type === "OPEN" && <span className="text-muted-foreground">· {stageOwnerLabel[stage.owner]}</span>}
                    </span>
                  ))}
                </div>
              </div>
              <div className="flex items-center gap-1">
                <Switch
                  aria-label={template.enabled ? `Esconder ${template.name}` : `Mostrar ${template.name}`}
                  checked={template.enabled}
                  disabled={toggle.isPending}
                  onCheckedChange={() => toggle.mutate(template)}
                />
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Editar ${template.name}`}
                  onClick={() => setEditor({ editing: template, base: toTemplate(template) })}
                >
                  <Pencil className="h-4 w-4" />
                </Button>
                {template.source !== "SYSTEM" && (
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={template.source === "CUSTOM" ? `Excluir ${template.name}` : `Voltar ${template.name} ao padrão`}
                    disabled={reset.isPending}
                    onClick={async () => {
                      const custom = template.source === "CUSTOM";
                      const ok = await confirm({
                        title: custom ? `Excluir o modelo "${template.name}"?` : `Voltar "${template.name}" ao padrão?`,
                        description: custom
                          ? "O modelo deixa de aparecer para os tenants. Funis já criados com ele não mudam."
                          : "As suas edições neste modelo são descartadas. Funis já criados não mudam.",
                        confirmLabel: custom ? "Excluir" : "Voltar ao padrão",
                        destructive: custom,
                      });
                      if (ok) reset.mutate(template.key);
                    }}
                  >
                    {template.source === "CUSTOM" ? <Trash2 className="h-4 w-4" /> : <RotateCcw className="h-4 w-4" />}
                  </Button>
                )}
              </div>
            </div>
          </li>
        ))}
      </ul>

      {editor && <FunnelTemplateEditor editing={editor.editing} base={editor.base} onClose={() => setEditor(null)} onSaved={refresh} />}
    </div>
  );
};

/** Editor do dono: o modelo em JSON (mesmo formato do código); o servidor confere etapas, campos e caminho da IA antes de salvar. */
const FunnelTemplateEditor: FC<{ editing: FunnelTemplateEntry | null; base: FunnelTemplate; onClose: () => void; onSaved: () => void }> = ({
  editing,
  base,
  onClose,
  onSaved,
}) => {
  const [text, setText] = useState(() => JSON.stringify(base, null, 2));
  const [parseError, setParseError] = useState<string | null>(null);

  const save = useMutation({
    mutationFn: (template: FunnelTemplate) =>
      editing ? ownerFunnelTemplateService.update(editing.key, template) : ownerFunnelTemplateService.create(template),
    onError: requestErrorHandling,
    onSuccess: () => {
      onSaved();
      toast.success(editing ? "Modelo salvo" : "Modelo criado");
      onClose();
    },
  });

  const submit = () => {
    try {
      const parsed = JSON.parse(text) as FunnelTemplate;
      setParseError(null);
      save.mutate(parsed);
    } catch (error) {
      setParseError(`JSON inválido: ${(error as Error).message}`);
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{editing ? `Editar "${editing.name}"` : "Novo modelo de funil"}</DialogTitle>
          <DialogDescription>
            Tipos de etapa: OPEN, WON ou LOST. Quem cuida: AI, TEAM ou BOTH. O caminho da IA (aiRouting) usa as chaves (key) das etapas.
            {editing ? " A chave do modelo não muda." : ""}
          </DialogDescription>
        </DialogHeader>
        <textarea
          aria-label="Modelo de funil em JSON"
          spellCheck={false}
          rows={24}
          className={cn(textareaClassName, "font-mono text-xs")}
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
        {parseError && <p className="text-destructive text-sm">{parseError}</p>}
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button disabled={save.isPending} onClick={submit}>
            {save.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            Salvar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
