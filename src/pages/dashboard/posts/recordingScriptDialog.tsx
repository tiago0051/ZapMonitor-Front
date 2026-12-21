import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { useClientContext } from "@/context/ClientContext/clientContext";
import { cn } from "@/lib/utils";
import { socialPostService } from "@/services/api/socialPostService";
import { requestErrorHandling } from "@/utils/request";
import { useMutation } from "@tanstack/react-query";
import { Loader2, Sparkles } from "lucide-react";
import { type FC, type FormEvent, useState } from "react";
import { TeleprompterCopy } from "./postEditor";
import { socialTextareaClassName } from "./postsUtils";

const SECONDS = [15, 30, 60, 90];

/** Roteiro para alguém da empresa gravar com o celular: a IA escreve as falas e o botão copia para o teleprompter do Edits. */
export const RecordingScriptDialog: FC<{ open: boolean; onOpenChange: (open: boolean) => void }> = ({ open, onOpenChange }) => {
  const { client } = useClientContext();
  const [idea, setIdea] = useState("");
  const [seconds, setSeconds] = useState(30);
  const write = useMutation({
    mutationFn: () => socialPostService.writeRecordingScript(client.id, { idea: idea.trim(), seconds }),
    onError: requestErrorHandling,
  });
  const result = write.data;

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    write.mutate();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Roteiro para gravar</DialogTitle>
          <DialogDescription>
            A IA escreve o roteiro no tom da marca para você gravar com o celular. Copie as falas para o teleprompter do Edits do Instagram,
            grave e depois envie o vídeo em um reel.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} className="grid gap-4">
          <div className="grid gap-1.5">
            <Label htmlFor="recording-idea">Sobre o que é o vídeo</Label>
            <textarea
              id="recording-idea"
              value={idea}
              maxLength={2000}
              onChange={(event) => setIdea(event.target.value)}
              placeholder="Ex.: mostrar como escolher o tamanho certo do produto"
              className={cn(socialTextareaClassName, "min-h-24")}
            />
          </div>
          <fieldset className="grid gap-1.5">
            <legend className="mb-1 text-sm font-medium">Duração</legend>
            <div className="flex flex-wrap gap-2">
              {SECONDS.map((value) => (
                <Button
                  key={value}
                  type="button"
                  size="sm"
                  variant={seconds === value ? "default" : "outline"}
                  aria-pressed={seconds === value}
                  onClick={() => setSeconds(value)}
                >
                  até {value}s
                </Button>
              ))}
            </div>
          </fieldset>
          <Button type="submit" className="justify-self-start" disabled={!idea.trim() || write.isPending}>
            {write.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" aria-hidden />}
            {result ? "Escrever outro" : "Escrever roteiro"}
          </Button>
        </form>

        {result && (
          <section className="grid gap-3 rounded-xl border p-3" aria-label="Roteiro">
            <div>
              <h3 className="font-medium">{result.title || "Roteiro"}</h3>
              <p className="text-muted-foreground text-xs">
                Cerca de {result.seconds} segundos{result.why ? ` · ${result.why}` : ""}
              </p>
            </div>
            <ol className="grid gap-2 text-sm">
              {(result.script.cenas ?? []).map((scene, index) => (
                <li key={index} className="grid gap-0.5">
                  <span className="text-muted-foreground text-xs">{scene.tempo || `Cena ${index + 1}`}</span>
                  {scene.fala && <span className="font-medium">“{scene.fala}”</span>}
                  {scene.imagem && <span className="text-muted-foreground text-xs">Imagem: {scene.imagem}</span>}
                  {scene.legenda && <span className="text-muted-foreground text-xs">Na tela: {scene.legenda}</span>}
                </li>
              ))}
            </ol>
            {result.script.chamada && <p className="text-primary text-sm font-medium">{result.script.chamada}</p>}
            <TeleprompterCopy script={result.script} />
          </section>
        )}
      </DialogContent>
    </Dialog>
  );
};
