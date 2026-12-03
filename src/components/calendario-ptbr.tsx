// Calendário em pt-BR carregado sob demanda (react-day-picker + date-fns saem do
// pacote principal; só baixam quando alguém abre um filtro de data).
import { ptBR } from "date-fns/locale";
import { Calendar } from "@/components/ui/calendar";
import type { ComponentProps } from "react";

export default function CalendarioPtBR(props: ComponentProps<typeof Calendar>) {
  return <Calendar locale={ptBR} {...props} />;
}
