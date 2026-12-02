// Painel de abertura dos módulos (Quality Command Center).
// Mesma linguagem visual em todo o sistema, mas cada módulo escolhe sua "leitura":
//  • leituras  — números de instrumento (monitoramento, analítico)
//  • barra     — distribuição em uma régua (ex.: finalizados × pendentes)
//  • etapas    — esteira de rastreabilidade (ex.: RNC registrada → concluída)
// Todos os valores vêm prontos da própria página (nada é calculado aqui).
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { ValorAnimado } from "@/components/valor-animado";

type Tom = "default" | "success" | "warning" | "destructive" | "info" | "ppm";
const COR: Record<Tom, string> = {
  default: "text-foreground",
  success: "text-success",
  warning: "text-warning",
  destructive: "text-destructive",
  info: "text-info",
  ppm: "text-[var(--chart-ppm)]",
};

export type Leitura = { rotulo: string; valor: ReactNode; tom?: Tom; nota?: ReactNode };
export type Segmento = { rotulo: string; valor: number; cor: string };
export type Etapa = { rotulo: string; valor: number; cor?: string };

export function ModuloHero({
  eyebrow,
  icone,
  titulo,
  descricao,
  status,
  acoes,
  leituras,
  barra,
  etapas,
  className,
}: {
  eyebrow: string;
  icone?: ReactNode;
  titulo: ReactNode;
  descricao?: ReactNode;
  status?: ReactNode;
  acoes?: ReactNode;
  leituras?: Leitura[];
  barra?: { titulo: string; segmentos: Segmento[] };
  etapas?: { titulo: string; itens: Etapa[]; progresso: number };
  className?: string;
}) {
  const totalBarra = barra ? barra.segmentos.reduce((s, x) => s + x.valor, 0) : 0;
  return (
    <section className={cn("hero-panel", className)}>
      <div className="grid gap-6 p-5 md:p-7 xl:grid-cols-[minmax(0,1fr)_auto] xl:items-center xl:gap-10">
        <div className="min-w-0">
          <div className="eyebrow">
            {icone}
            {eyebrow}
          </div>
          <h2
            className="mt-3 font-display font-extrabold leading-[0.98] tracking-[-0.025em]"
            style={{ fontSize: "clamp(1.6rem, 2.6vw, 2.5rem)", fontVariationSettings: '"wdth" 112' }}
          >
            {titulo}
          </h2>
          {descricao && <p className="mt-2 max-w-2xl text-sm text-muted-foreground md:text-[15px]">{descricao}</p>}
          {(status || acoes) && (
            <div className="mt-5 flex flex-wrap items-center gap-2">
              {status}
              {acoes}
            </div>
          )}
          {barra && totalBarra > 0 && (
            <div className="mt-6 max-w-xl">
              <div className="t-label mb-2">{barra.titulo}</div>
              <div className="flex h-2 w-full overflow-hidden rounded-full bg-muted">
                {barra.segmentos.map((sg) => (
                  <span
                    key={sg.rotulo}
                    className="h-full transition-[width] duration-700 ease-out"
                    style={{ width: `${(sg.valor / totalBarra) * 100}%`, background: sg.cor }}
                  />
                ))}
              </div>
              <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-[12px] text-muted-foreground">
                {barra.segmentos.map((sg) => (
                  <span key={sg.rotulo} className="flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-[2px]" style={{ background: sg.cor }} />
                    {sg.rotulo}
                    <b className="font-display font-semibold text-foreground tabular-nums">{sg.valor.toLocaleString("pt-BR")}</b>
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {leituras && leituras.length > 0 && (
          <div className="grid grid-cols-2 overflow-hidden rounded-[var(--radius-lg)] border border-border bg-background/40 sm:grid-cols-4 xl:grid-cols-2 2xl:grid-cols-4">
            {leituras.map((l, i) => (
              <div
                key={l.rotulo}
                className={cn(
                  "min-w-[150px] px-4 py-3.5",
                  "border-border [&:not(:last-child)]:border-r",
                  i >= 2 && "max-sm:border-t xl:border-t 2xl:border-t-0",
                )}
              >
                <div className="t-label truncate">{l.rotulo}</div>
                <div className={cn("kpi-value mt-2 truncate text-[1.85rem]", COR[l.tom ?? "default"])}>
                  <ValorAnimado value={l.valor} />
                </div>
                {l.nota && <div className="mt-1 truncate text-[11px] text-muted-foreground">{l.nota}</div>}
              </div>
            ))}
          </div>
        )}

        {etapas && (
          <div className="w-full min-w-[300px] xl:w-[460px]">
            <div className="t-label mb-4">{etapas.titulo}</div>
            <div className="relative">
              <div className="absolute left-[10px] right-[10px] top-[9px] h-[2px] rounded-full bg-muted" />
              <div
                className="absolute left-[10px] top-[9px] h-[2px] rounded-full bg-[var(--modulo)] transition-[width] duration-700 ease-out"
                style={{ width: `calc((100% - 20px) * ${Math.max(0, Math.min(1, etapas.progresso))})` }}
              />
              <div className="relative flex justify-between">
                {etapas.itens.map((e) => (
                  <div key={e.rotulo} className="flex flex-col items-center text-center">
                    <span
                      className="grid h-5 w-5 place-items-center rounded-full border-2 bg-card"
                      style={{ borderColor: e.cor ?? "var(--modulo)" }}
                    >
                      <span className="h-1.5 w-1.5 rounded-full" style={{ background: e.cor ?? "var(--modulo)" }} />
                    </span>
                    <span className="kpi-value mt-3 text-[1.7rem]">
                      <ValorAnimado value={e.valor} />
                    </span>
                    <span className="mt-1 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">{e.rotulo}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

/** Selo de estado ("ao vivo", "sem pendências", "atenção"). */
export function StatusChip({ tom = "success", children }: { tom?: "success" | "warning" | "destructive"; children: ReactNode }) {
  const cor = tom === "success" ? "var(--color-success)" : tom === "warning" ? "var(--color-warning)" : "var(--color-destructive)";
  return (
    <span className="chip !text-foreground" style={{ borderColor: `color-mix(in oklab, ${cor} 35%, transparent)` }}>
      <span className="live-dot" style={{ background: cor, color: cor }} />
      {children}
    </span>
  );
}
