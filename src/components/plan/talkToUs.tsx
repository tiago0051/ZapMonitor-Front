import { Button } from "@/components/ui/button";
import { Mail, MessageCircle } from "lucide-react";
import type { FC } from "react";

const whatsappLink = (digits: string, message: string) => `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;

type TalkToUsProps = {
  contact: PlanContact | null;
  // Texto que já vai escrito na conversa e no assunto do e-mail
  message: string;
  size?: "sm" | "default";
};

/**
 * "Falar com a gente": WhatsApp do comercial e e-mail do implantador responsável (ou do comercial). Escolher e pagar o
 * plano dentro do sistema não existe; quem continua com a pessoa é o implantador ou o comercial.
 */
export const TalkToUs: FC<TalkToUsProps> = ({ contact, message, size = "default" }) => {
  if (!contact || (!contact.whatsapp && !contact.email))
    return <p className="text-muted-foreground text-sm">Fale com quem apresentou o ZScale para você.</p>;

  return (
    <div className="flex flex-wrap justify-center gap-2">
      {contact.whatsapp && (
        <Button size={size} asChild>
          <a href={whatsappLink(contact.whatsapp, message)} target="_blank" rel="noreferrer">
            <MessageCircle />
            Falar com a gente
          </a>
        </Button>
      )}
      {contact.email && (
        <Button size={size} variant={contact.whatsapp ? "outline" : "default"} asChild>
          <a href={`mailto:${contact.email}?subject=${encodeURIComponent(message)}`}>
            <Mail />
            {contact.whatsapp ? "Mandar e-mail" : "Falar com a gente"}
          </a>
        </Button>
      )}
    </div>
  );
};
