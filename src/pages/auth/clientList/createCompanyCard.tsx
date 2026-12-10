import { TalkToUs } from "@/components/plan/talkToUs";
import { ErrorState, LoadingState } from "@/components/state-message";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { renewSessionNow } from "@/services/api/api";
import { signupService } from "@/services/api/signupService";
import { requestErrorHandling } from "@/utils/request";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { Building2 } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router";
import z from "zod";

const FormSchema = z.object({
  companyName: z.string().trim().min(1, "Informe o nome da empresa").max(120, "Use até 120 letras"),
  // DDD + número; o servidor confere de novo e acrescenta o 55
  whatsapp: z
    .string()
    .trim()
    .refine((value) => value.replace(/\D/g, "").length >= 10, "Informe o WhatsApp com DDD"),
});

type FormSchemaType = z.infer<typeof FormSchema>;

const BLOCK_CODES: SignupBlockReason[] = ["HAS_COMPANY", "ALREADY_USED", "WHATSAPP_USED", "TOO_MANY"];

/**
 * Quem se cadastrou sozinho e ainda não está em nenhuma empresa cria a dele aqui (teste grátis de 14 dias) e vai
 * direto para o Começar. Um teste por pessoa e por WhatsApp; fora disso, leva ao "Falar com a gente".
 */
export const CreateCompanyCard = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [blockedMessage, setBlockedMessage] = useState<string | null>(null);

  const findStatusQuery = useQuery({
    meta: { errorHandledInline: true },
    queryKey: ["signup", "status"],
    queryFn: signupService.findStatus,
  });

  const createCompany = useMutation({
    mutationFn: signupService.createCompany,
    onError: (error) => {
      const data: { code?: SignupBlockReason; message?: string } | null = isAxiosError(error) ? error.response?.data : null;
      if (data?.code && BLOCK_CODES.includes(data.code)) setBlockedMessage(data.message ?? null);
      else requestErrorHandling(error);
    },
    onSuccess: async (company) => {
      // O token da sessão lista as empresas da pessoa (avisos em tempo real); renova para já trazer a nova
      await renewSessionNow().catch(() => undefined);
      await queryClient.invalidateQueries({ queryKey: ["clients"] });
      navigate(`/dashboard/client/${company.clientId}/comecar`, { replace: true });
    },
  });

  const form = useForm<FormSchemaType>({
    resolver: zodResolver(FormSchema),
    disabled: createCompany.isPending,
    defaultValues: { companyName: "", whatsapp: "" },
  });

  if (findStatusQuery.isLoading) return <LoadingState />;
  if (findStatusQuery.isError)
    return (
      <ErrorState
        message="Não foi possível carregar. Tente de novo."
        onRetry={() => findStatusQuery.refetch()}
        isRetrying={findStatusQuery.isFetching}
      />
    );

  const status = findStatusQuery.data!;
  const message = blockedMessage ?? (status.canCreate ? null : status.message);

  if (message)
    return (
      <div className="flex flex-col items-center gap-3 py-6 text-center">
        <Building2 className="text-muted-foreground h-8 w-8" />
        <p className="max-w-sm text-sm">{message}</p>
        <TalkToUs contact={status.contact} message="Olá! Quero usar o ZScale na minha empresa." />
      </div>
    );

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-4 py-2">
      <div className="space-y-1 text-center">
        <Building2 className="text-muted-foreground mx-auto h-8 w-8" />
        <h2 className="text-lg font-semibold">Criar minha empresa</h2>
        <p className="text-muted-foreground text-sm">
          Você usa grátis por {status.trialDays} dias, sem cartão. Depois, é só falar com a gente para escolher o plano.
        </p>
      </div>
      <Form {...form}>
        <form className="flex flex-col gap-4" onSubmit={form.handleSubmit((data) => createCompany.mutate(data))}>
          <FormField
            control={form.control}
            name="companyName"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Nome da empresa</FormLabel>
                <FormControl>
                  <Input placeholder="Padaria da Maria" autoComplete="organization" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="whatsapp"
            render={({ field }) => (
              <FormItem>
                <FormLabel>WhatsApp da empresa</FormLabel>
                <FormControl>
                  <Input placeholder="(11) 98765-4321" type="tel" inputMode="tel" autoComplete="tel" {...field} />
                </FormControl>
                <FormDescription>Com DDD. É por ele que a gente fala com você durante o teste.</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
          <Button type="submit" disabled={createCompany.isPending}>
            {createCompany.isPending ? "Criando sua empresa…" : "Criar e começar"}
          </Button>
        </form>
      </Form>
    </div>
  );
};
