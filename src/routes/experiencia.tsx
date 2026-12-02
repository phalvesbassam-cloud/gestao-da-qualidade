import { createFileRoute } from "@tanstack/react-router";
import { Experiencia } from "@/components/experiencia/experiencia";
import xpCss from "@/components/experiencia/experiencia.css?url";

// Aba EXPERIÊNCIA — ambiente cinematográfico isolado do restante do sistema
// (o AppShell não desenha menu/cabeçalho nesta rota).
export const Route = createFileRoute("/experiencia")({
  head: () => ({
    meta: [{ title: "Experiência · Qualidade Fras-le Mobility" }],
    links: [
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,100..900&family=Instrument+Serif:ital@0;1&family=JetBrains+Mono:wght@400;500;600&display=swap",
      },
      { rel: "stylesheet", href: xpCss },
    ],
  }),
  component: Experiencia,
});
