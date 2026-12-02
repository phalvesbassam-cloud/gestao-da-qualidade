import { createFileRoute } from "@tanstack/react-router";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Activity,
  AlertTriangle,
  Award,
  CheckCircle2,
  FileWarning,
  RotateCcw,
  ShieldAlert,
  Siren,
  TrendingUp,
  Trophy,
  Users,
} from "lucide-react";
import { useMemo, useState } from "react";
import { kpiSpec, tableSpec } from "@/lib/slide-spec";
import { cn } from "@/lib/utils";
import { calcPPM } from "@/lib/idf-calc";
import { useDashboardFiltered } from "@/hooks/use-data";
import { useFilters } from "@/hooks/use-dashboard";
import {
  KpiCard,
  PpmCard,
  SectionCard,
  StatusDot,
  ClassBadge,
  DeltaBadge,
  EmptyState,
  EficienciaInspecaoCard,
  PpmMensalCard,
} from "@/components/dashboard-ui";
import { Button } from "@/components/ui/button";
import { PresentationSelectable } from "@/components/presentation-selectable";
import { useNavigate } from "@tanstack/react-router";
import { parseBrDate, scoreFornecedores } from "@/lib/idf-calc";
import {
  QualityCommandHero,
  QualityIntelligenceSections,
} from "@/components/quality-command-center";
import { QualityDrilldown, type DrilldownKind } from "@/components/quality-drilldown";
import {
  buildChanges,
  buildMonthlyEfficiency,
  buildQualitySnapshot,
  buildRecentPeriodComparison,
  calculateSupplierQualityScores,
  detectQualityAnomalies,
} from "@/lib/quality-intelligence";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Consolidado — Gestão da Qualidade de Fornecedores" },
      { name: "description", content: "Visão consolidada de IDF, alertas e RNC dos fornecedores." },
    ],
  }),
  component: ConsolidadoPage,
});

const STATUS_COLORS: Record<string, string> = {
  verde: "var(--color-success)",
  azul: "var(--color-info)",
  amarelo: "var(--color-warning)",
  vermelho: "var(--color-destructive)",
};

const MESES_PT = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
];

function ConsolidadoPage() {
  const { data, filtered, previous, compare, efficiency, previousEfficiency } =
    useDashboardFiltered();
  const { reset: resetFilters } = useFilters();
  const navigate = useNavigate();
  const idf = filtered.idf;
  const alertas = filtered.alerta;
  const rncs = filtered.rnc;
  const [drilldown, setDrilldown] = useState<DrilldownKind | null>(null);
  const [ncMode, setNcMode] = useState<"inspecoes" | "sku">("inspecoes");
  const lower = (value: unknown) => String(value ?? "").toLowerCase();

  const scopedData = useMemo(
    () => ({
      idf,
      alerta: alertas,
      rnc: rncs,
      fornecedores: [],
      divisoes: data?.divisoes ?? [],
      fetchedAt: data?.fetchedAt ?? "",
    }),
    [idf, alertas, rncs, data?.divisoes, data?.fetchedAt],
  );
  const snapshot = useMemo(
    () => buildQualitySnapshot(scopedData, efficiency),
    [efficiency, scopedData],
  );
  const qualityScores = useMemo(() => calculateSupplierQualityScores(scopedData), [scopedData]);
  const anomalies = useMemo(() => detectQualityAnomalies(idf), [idf]);
  const recentComparison = useMemo(() => (data ? buildRecentPeriodComparison(data) : null), [data]);
  const changes = useMemo(() => {
    if (compare && previous)
      return buildChanges(
        snapshot,
        buildQualitySnapshot(previous, previousEfficiency ?? undefined),
      );
    return recentComparison
      ? buildChanges(recentComparison.current, recentComparison.previous)
      : [];
  }, [compare, previous, previousEfficiency, recentComparison, snapshot]);

  const totalInsp = snapshot.inspecoes;
  const aprov = snapshot.aprovados;
  const cond = snapshot.condicionais;
  const repr = snapshot.reprovados;
  const idfGlobal = snapshot.idfGlobal;

  // Eficiência operacional da aba IDF:
  // Recebidas = registros com Data de Criação
  // Inspecionadas = registros com Data de Início
  const eficienciaPrev = compare ? (previousEfficiency?.percentual ?? null) : null;

  // métricas anteriores (modo comparação)
  const prev = useMemo(() => {
    if (!compare || !previous) return null;
    const pIdf = previous.idf;
    const pAprov = pIdf.filter((r) => lower(r.status).includes("aprovado")).length;
    const pCond = pIdf.filter(
      (r) =>
        lower(r.status).includes("aprovação condicional") ||
        lower(r.status).includes("aprovacao condicional"),
    ).length;
    const pRepr = pIdf.filter((r) => lower(r.status).includes("reprov")).length;
    const pTotal = pIdf.length;
    const pIdfPct = pTotal > 0 ? Math.round((pAprov / pTotal) * 1000) / 10 : 0;
    const pAqPend = previous.alerta.filter((a) => !a.finalizado).length;
    return {
      total: pTotal,
      aprov: pAprov,
      cond: pCond,
      repr: pRepr,
      idfPct: pIdfPct,
      alertas: previous.alerta.length,
      aqPend: pAqPend,
      rncs: previous.rnc.length,
    };
  }, [compare, previous]);

  // Score Frasle (NC por reprovadas × criticidade)
  const scored = useMemo(() => scoreFornecedores(idf, alertas, rncs), [idf, alertas, rncs]);
  const ranking = useMemo(() => {
    const INVALID_FORN = /^(ano fiscal|fornecedor|total|geral|resumo|n\/a|nd|null|—|-)$/i;
    return scored
      .filter((s) => {
        const nome = String(s.fornecedor ?? "").trim();
        if (!nome || nome.length < 2) return false;
        if (INVALID_FORN.test(nome)) return false;
        // só entra no ranking se houver inspeções reais
        if (!s.totalInsp || s.totalInsp <= 0) return false;
        return true;
      })
      .map((s) => ({
        f: s.fornecedor,
        total: s.totalInsp,
        ap: s.aprovados,
        co: s.condicionais,
        re: s.reprovados,
        al: s.alertas,
        rn: s.rncs,
        pct: s.idfPct,
        cls: s.classificacao,
        status: s.status,
      }));
  }, [scored]);

  const statusDist = [
    { name: "Aprovado", value: aprov, color: "var(--color-chart-approved)" },
    { name: "Condicional", value: cond, color: "var(--color-chart-conditional)" },
    { name: "Reprovado", value: repr, color: "var(--color-chart-rejected)" },
  ];
  const statusDistVisible = statusDist.filter((s) => s.value > 0);

  const porDivisao = useMemo(() => {
    const map = new Map<
      string,
      { divisao: string; aprovado: number; condicional: number; reprovado: number }
    >();
    for (const r of idf) {
      const d = r.divisao || "—";
      const e = map.get(d) ?? { divisao: d, aprovado: 0, condicional: 0, reprovado: 0 };
      const s = lower(r.status);
      if (s.includes("aprovação condicional") || s.includes("aprovacao condicional"))
        e.condicional++;
      else if (s.includes("reprov")) e.reprovado++;
      else if (s.includes("aprovado")) e.aprovado++;
      map.set(d, e);
    }
    return [...map.values()];
  }, [idf]);

  const evolucao = useMemo(() => {
    const map = new Map<string, { mes: string; idf: number; alertas: number; rnc: number }>();
    const k = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    for (const r of idf) {
      if (!r.dataReferencia) continue;
      const key = k(r.dataReferencia);
      const e = map.get(key) ?? { mes: key, idf: 0, alertas: 0, rnc: 0 };
      e.idf++;
      map.set(key, e);
    }
    for (const a of alertas) {
      if (!a.dataReferencia) continue;
      const key = k(a.dataReferencia);
      const e = map.get(key) ?? { mes: key, idf: 0, alertas: 0, rnc: 0 };
      e.alertas++;
      map.set(key, e);
    }
    for (const r of rncs) {
      if (!r.dataReferencia) continue;
      const key = k(r.dataReferencia);
      const e = map.get(key) ?? { mes: key, idf: 0, alertas: 0, rnc: 0 };
      e.rnc++;
      map.set(key, e);
    }
    return [...map.values()].sort((a, b) => a.mes.localeCompare(b.mes));
  }, [idf, alertas, rncs]);

// Índice de Não Conformidade mensal — alterna entre inspeções e SKUs únicos.
// A data-base é a Data de Início da Inspeção, a mesma usada em "Inspecionadas".
const indiceNC = useMemo(() => {
  const rows = efficiency.baseRows;

  return MESES_PT.map((mes, month) => {
    const monthRows = rows.filter((row) => {
      const date = parseBrDate(row.dataInicioInsp);
      return date?.getFullYear() === 2026 && date.getMonth() === month;
    });

    if (ncMode === "sku") {
      const inspectedSkus = new Set<string>();
      const rejectedSkus = new Set<string>();

      for (const row of monthRows) {
        const sku = (row.codigoItem || "").trim();
        if (!sku) continue;

        inspectedSkus.add(sku);

        if (lower(row.status).includes("reprov")) {
          rejectedSkus.add(sku);
        }
      }

      const reprovado = rejectedSkus.size;
      const totalInspecionado = inspectedSkus.size;
      const pct =
        totalInspecionado > 0
          ? (reprovado / totalInspecionado) * 100
          : 0;

      return {
        mes,
        mesCurto: mes.slice(0, 3),
        reprovado,
        totalInspecionado,
        pct: Math.round(pct * 100) / 100,
      };
    }

    const reprovado = monthRows.filter((row) =>
      lower(row.status).includes("reprov"),
    ).length;

    const totalInspecionado = monthRows.length;

    const pct =
      totalInspecionado > 0
        ? (reprovado / totalInspecionado) * 100
        : 0;

    return {
      mes,
      mesCurto: mes.slice(0, 3),
      reprovado,
      totalInspecionado,
      pct: Math.round(pct * 100) / 100,
    };
  });
}, [efficiency.baseRows, ncMode]);

const metaNC = 2.0;

  // Pareto de problemas (não conformidades = reprovados + condicionais)
  const pareto = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of idf) {
      const s = lower(r.status);
      const isNC = s.includes("reprov") || s.includes("condicional");
      if (!isNC) continue;
      const nome = (r.tipoProblema || r.problema || "").trim() || "Não informado";
      map.set(nome, (map.get(nome) ?? 0) + 1);
    }
    const arr = [...map.entries()]
      .map(([problema, qtd]) => ({ problema, qtd }))
      .sort((a, b) => b.qtd - a.qtd)
      .slice(0, 15);
    const total = arr.reduce((s, x) => s + x.qtd, 0);
    let acc = 0;
    return arr.map((x) => {
      acc += x.qtd;
      const pctAcc = total > 0 ? Math.round((acc / total) * 1000) / 10 : 0;
      const label = x.problema.length > 22 ? x.problema.slice(0, 20) + "…" : x.problema;
      return { ...x, label, pctAcc };
    });
  }, [idf]);
  const paretoTotal = pareto.reduce((s, x) => s + x.qtd, 0);
  const baseTemNC = Boolean(
    data?.idf.some((r) => {
      const status = lower(r.status);
      return status.includes("reprov") || status.includes("condicional");
    }),
  );
  const ncOcultasPelosFiltros = paretoTotal === 0 && baseTemNC;

  // Eficiência mensal: recebida pela Data de Criação e inspecionada pela Data de Início.
  const eficienciaMensal = useMemo(() => {
    const source = buildMonthlyEfficiency(efficiency.baseRows);
    const rows = source.map((row) => ({
      mes: row.mes,
      mesCurto: row.mesCurto,
      criadas: row.recebidas,
      iniciadas: row.inspecionadas,
      efic: row.eficiencia,
      year: row.year,
    }));
    const totCriadas = rows.reduce((s, r) => s + r.criadas, 0);
    const totIniciadas = rows.reduce((s, r) => s + r.iniciadas, 0);
    const totEfic = totCriadas > 0 ? Math.round((totIniciadas / totCriadas) * 10000) / 100 : null;
    return { rows, totCriadas, totIniciadas, totEfic, year: source[0]?.year };
  }, [efficiency]);

  // Ranking ponderado pelo volume recebido (limite de Wilson, 95%):
  // quem entrega muito com poucas reprovações sobe nos melhores; quem reprova
  // muito em relação ao que entrega sobe nos piores. Assim um fornecedor com
  // 15 entregas sem problema não passa à frente de um com 3.000 entregas e 5 NC.
  const top5 = [...ranking]
    .filter((r) => r.total > 0)
    .map((r) => ({ ...r, score: wilsonLower(r.total - r.re, r.total) }))
    .sort((a, b) => b.score - a.score || b.total - a.total)
    .slice(0, 5);
  const bottom5 = [...ranking]
    .filter((r) => r.re > 0)
    .map((r) => ({ ...r, score: wilsonLower(r.re, r.total) }))
    .sort((a, b) => b.score - a.score || b.re - a.re)
    .slice(0, 5);

  return (
    <div className="space-y-6">
      <QualityCommandHero snapshot={snapshot} fetchedAt={data?.fetchedAt} />

      <PresentationSelectable
        item={{
          id: "consolidado-kpis-qualidade",
          title: "Indicadores principais da Qualidade",
          subtitle: "IDF, PPM, inspeções, aprovados, condicionais e reprovados",
          type: "kpi-group",
          sourceRoute: "/",
          spec: kpiSpec([
            { label: "IDF Global", value: `${idfGlobal.toLocaleString("pt-BR")}%`, hint: "Aprovados / total", tone: "green" },
            { label: "PPM", value: calcPPM(idf).ppm.toLocaleString("pt-BR"), hint: "Peças NC ÷ peças inspecionadas", tone: "purple" },
            { label: "Inspeções", value: totalInsp.toLocaleString("pt-BR"), hint: "no período", tone: "neutral" },
            { label: "Aprovados", value: aprov.toLocaleString("pt-BR"), tone: "green" },
            { label: "Condicionais", value: cond.toLocaleString("pt-BR"), tone: "amber" },
            { label: "Reprovados", value: repr.toLocaleString("pt-BR"), tone: "red" },
          ]),
          data: {
            idfGlobal,
            inspecoes: totalInsp,
            aprovados: aprov,
            condicionais: cond,
            reprovados: repr,
          },
        }}
      >
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 2xl:grid-cols-8">
        <KpiCard
          destaque
          className="col-span-2"
          label="IDF Global"
          value={`${idfGlobal.toLocaleString("pt-BR")}%`}
          hint="Aprovados / Total"
          tone="success"
          icon={<TrendingUp className="h-4 w-4" />}
          delta={prev ? <DeltaBadge current={idfGlobal} previous={prev.idfPct} /> : undefined}
          onClick={() => setDrilldown("idf")}
          actionLabel="Por quê?"
        />
        <PpmCard destaque className="col-span-2" idf={idf} previous={previous?.idf} onClick={() => setDrilldown("ppm")} />
        <KpiCard
          label="Inspeções"
          value={totalInsp}
          hint="no período"
          icon={<Activity className="h-4 w-4" />}
          delta={prev ? <DeltaBadge current={totalInsp} previous={prev.total} /> : undefined}
          onClick={() => setDrilldown("inspecoes")}
        />
        <KpiCard
          label="Aprovados"
          value={aprov}
          tone="success"
          icon={<CheckCircle2 className="h-4 w-4" />}
          delta={prev ? <DeltaBadge current={aprov} previous={prev.aprov} /> : undefined}
          onClick={() => setDrilldown("aprovados")}
        />
        <KpiCard
          label="Condicionais"
          value={cond}
          tone="warning"
          icon={<ShieldAlert className="h-4 w-4" />}
          delta={prev ? <DeltaBadge current={cond} previous={prev.cond} invert /> : undefined}
          onClick={() => setDrilldown("condicionais")}
        />
        <KpiCard
          label="Reprovados"
          value={repr}
          tone="destructive"
          icon={<AlertTriangle className="h-4 w-4" />}
          delta={prev ? <DeltaBadge current={repr} previous={prev.repr} invert /> : undefined}
          onClick={() => setDrilldown("reprovados")}
        />
      </div>
      </PresentationSelectable>

      <PresentationSelectable
        item={{
          id: "consolidado-kpis-operacionais",
          title: "Indicadores operacionais",
          subtitle: "Eficiência, fornecedores, alertas, PPM mensal e RNCs",
          type: "kpi-group",
          sourceRoute: "/",
          spec: kpiSpec([
            {
              label: "Eficiência de inspeção",
              value: `${efficiency.percentual.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}%`,
              hint: `${efficiency.inspecionadas.toLocaleString("pt-BR")} de ${efficiency.recebidas.toLocaleString("pt-BR")} recebidas`,
              tone: efficiency.percentual >= 95 ? "green" : "amber",
            },
            { label: "Fornecedores", value: ranking.length.toLocaleString("pt-BR"), hint: "Fornecedores ativos", tone: "neutral" },
            { label: "Alertas (AQ)", value: alertas.length.toLocaleString("pt-BR"), hint: "Ocorrências detectadas", tone: "amber" },
            { label: "RNCs", value: rncs.length.toLocaleString("pt-BR"), hint: "Em acompanhamento", tone: "blue" },
          ]),
          data: {
            eficiencia: {
              recebidas: efficiency.recebidas,
              inspecionadas: efficiency.inspecionadas,
              pendentes: efficiency.pendentes,
            },
            fornecedores: ranking.length,
            alertas: alertas.length,
            rncs: rncs.length,
          },
        }}
      >
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
        <EficienciaInspecaoCard
          criadas={efficiency.recebidas}
          iniciadas={efficiency.inspecionadas}
          pendentes={efficiency.pendentes}
          previousPct={eficienciaPrev}
          onClick={() => setDrilldown("eficiencia")}
        />
        <KpiCard
          label="Fornecedores"
          value={ranking.length}
          hint="Fornecedores ativos"
          icon={<Users className="h-4 w-4" />}
        />
        <KpiCard
          label="Alertas (AQ)"
          value={alertas.length}
          hint="Ocorrências detectadas"
          tone="warning"
          icon={<AlertTriangle className="h-4 w-4" />}
          delta={
            prev ? (
              <DeltaBadge current={alertas.length} previous={prev.alertas} invert />
            ) : undefined
          }
          onClick={() => setDrilldown("alertas")}
        />
        <PpmMensalCard rows={efficiency.baseRows} />
        <KpiCard
          label="RNCs"
          value={rncs.length}
          hint="Em acompanhamento"
          tone="info"
          icon={<FileWarning className="h-4 w-4" />}
          delta={
            prev ? <DeltaBadge current={rncs.length} previous={prev.rncs} invert /> : undefined
          }
          onClick={() => setDrilldown("rnc")}
        />
      </div>
      </PresentationSelectable>

      <QualityIntelligenceSections
        idf={idf}
        snapshot={snapshot}
        scores={qualityScores}
        anomalies={anomalies}
        changes={changes}
        onSupplier={(supplier) =>
          navigate({
            to: "/fornecedor/$fornecedor",
            params: { fornecedor: encodeURIComponent(supplier) },
          })
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <PresentationSelectable
          item={{
            id: "consolidado-distribuicao-status",
            title: "Distribuição de Status (IDF)",
            type: "chart",
            sourceRoute: "/",
            data: statusDistVisible,
          }}
        >
        <SectionCard
          title="Distribuição de Status (IDF)"
          className="lg:col-span-1"
          printable
          printTitle="Distribuição de Status (IDF)"
        >
          {statusDistVisible.length === 0 ? (
            <EmptyState />
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie
                  data={statusDistVisible}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={55}
                  outerRadius={90}
                  paddingAngle={2}
                >
                  {statusDistVisible.map((e, i) => (
                    <Cell key={i} fill={e.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    background: "var(--color-popover)",
                    border: "1px solid var(--color-border)",
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </SectionCard>
        </PresentationSelectable>

        <PresentationSelectable
          item={{
            id: "consolidado-inspecoes-divisao",
            title: "Inspeções por Divisão",
            type: "chart",
            sourceRoute: "/",
            data: porDivisao,
          }}
        >
        <SectionCard
          title="Inspeções por Divisão"
          className="lg:col-span-2"
          printable
          printTitle="Inspeções por Divisão"
        >
          {porDivisao.length === 0 ? (
            <EmptyState />
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={porDivisao}>
                <CartesianGrid stroke="var(--color-border)" strokeDasharray="3 3" />
                <XAxis dataKey="divisao" stroke="var(--color-muted-foreground)" fontSize={12} />
                <YAxis stroke="var(--color-muted-foreground)" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    background: "var(--color-popover)",
                    border: "1px solid var(--color-border)",
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar
                  dataKey="aprovado"
                  stackId="a"
                  name="Aprovado"
                  fill="var(--color-chart-approved)"
                />
                <Bar
                  dataKey="condicional"
                  stackId="a"
                  name="Condicional"
                  fill="var(--color-chart-conditional)"
                />
                <Bar
                  dataKey="reprovado"
                  stackId="a"
                  name="Reprovado"
                  fill="var(--color-chart-rejected)"
                />
              </BarChart>
            </ResponsiveContainer>
          )}
        </SectionCard>
        </PresentationSelectable>
      </div>

      <PresentationSelectable
        item={{
          id: "consolidado-evolucao-mensal",
          title: "Evolução mensal — Inspeções, Alertas e RNC",
          type: "chart",
          sourceRoute: "/",
          data: evolucao,
        }}
      >
      <SectionCard
        title="Evolução mensal (Inspeções · Alertas · RNC)"
        printable
        printTitle="Evolução mensal — Inspeções · Alertas · RNC"
      >
        {evolucao.length === 0 ? (
          <EmptyState />
        ) : (
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={evolucao}>
              <CartesianGrid stroke="var(--color-border)" strokeDasharray="3 3" />
              <XAxis dataKey="mes" stroke="var(--color-muted-foreground)" fontSize={12} />
              <YAxis yAxisId="left" stroke="var(--color-muted-foreground)" fontSize={12} />
              <YAxis
                yAxisId="right"
                orientation="right"
                stroke="var(--color-muted-foreground)"
                fontSize={12}
              />
              <Tooltip
                contentStyle={{
                  background: "var(--color-popover)",
                  border: "1px solid var(--color-border)",
                  borderRadius: 8,
                  fontSize: 12,
                }}
              />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Line
                yAxisId="left"
                type="monotone"
                dataKey="idf"
                name="Inspeções"
                stroke="var(--color-chart-insp)"
                strokeWidth={2.5}
                dot={false}
              />
              <Line
                yAxisId="right"
                type="monotone"
                dataKey="alertas"
                name="Alertas"
                stroke="var(--color-chart-alert)"
                strokeWidth={2.5}
                dot={false}
              />
              <Line
                yAxisId="right"
                type="monotone"
                dataKey="rnc"
                name="RNC"
                stroke="var(--color-chart-rejected)"
                strokeWidth={2.5}
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </SectionCard>
      </PresentationSelectable>

      <PresentationSelectable
        item={{
          id: "consolidado-eficiencia-mensal",
          title: "Eficiência de Inspeção — Mensal",
          type: "chart",
          sourceRoute: "/",
          data: {
            rows: eficienciaMensal.rows,
            totalRecebidas: eficienciaMensal.totCriadas,
            totalInspecionadas: eficienciaMensal.totIniciadas,
            eficienciaTotal: eficienciaMensal.totEfic,
          },
        }}
      >
      <SectionCard
        printable
        className="print-efficiency-card"
        printTitle="Eficiência de Inspeção — Mensal (Recebidas x Inspecionadas)"
        title={
          <span className="inline-flex items-center gap-2 flex-wrap">
            <span>
              Eficiência de Inspeção — Mensal
              {eficienciaMensal.year ? ` · ${eficienciaMensal.year}` : ""}
            </span>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-success/15 text-success border border-success/30">
              <TrendingUp className="h-3.5 w-3.5" />
              Total: {eficienciaMensal.totEfic === null ? "—" : `${eficienciaMensal.totEfic}%`}
            </span>
          </span>
        }
      >
        <ResponsiveContainer width="100%" height={300} className="print-efficiency-chart">
          <ComposedChart
            data={eficienciaMensal.rows}
            margin={{ top: 10, right: 30, left: 0, bottom: 0 }}
          >
            <CartesianGrid stroke="var(--color-border)" strokeDasharray="3 3" />
            <XAxis dataKey="mesCurto" stroke="var(--color-muted-foreground)" fontSize={12} />
            <YAxis yAxisId="left" stroke="var(--color-muted-foreground)" fontSize={12} />
            <YAxis
              yAxisId="right"
              orientation="right"
              stroke="var(--color-muted-foreground)"
              fontSize={12}
              tickFormatter={(v) => `${v}%`}
              domain={[0, (dataMax: number) => Math.max(120, Math.ceil((dataMax + 20) / 50) * 50)]}
              allowDataOverflow={false}
            />
            <Tooltip
              contentStyle={{
                background: "var(--color-popover)",
                border: "1px solid var(--color-border)",
                borderRadius: 8,
                fontSize: 12, 
              }}
            />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Bar
              yAxisId="left"
              dataKey="criadas"
              name="Recebidas"
              fill="var(--color-chart-insp)"
              radius={[4, 4, 0, 0]}
            />
            <Bar
              yAxisId="left"
              dataKey="iniciadas"
              name="Inspecionadas"
              fill="var(--color-chart-approved)"
              radius={[4, 4, 0, 0]}
            />
            <Line
              yAxisId="right"
              type="monotone"
              dataKey="efic"
              name="Eficiência %"
              stroke="var(--color-warning)"
              strokeWidth={2.5}
              dot={{ r: 4 }}
            />
            <ReferenceLine
              yAxisId="right"
              y={95}
              stroke="var(--color-success)"
              strokeDasharray="6 4"
              label={{
                value: "Meta 95%",
                position: "right",
                fill: "var(--color-success)",
                fontSize: 11,
                fontWeight: 700,
              }}
            />
          </ComposedChart>
        </ResponsiveContainer>
        <div className="mt-4 overflow-x-auto print-efficiency-table">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-left text-muted-foreground border-b">
                <th className="py-2 pr-2"></th>
                {eficienciaMensal.rows.map((m) => (
                  <th key={m.mes} className="py-2 px-2 text-right font-semibold">
                    {m.mes}
                  </th>
                ))}
                <th className="py-2 px-2 text-right font-semibold">Total</th>
              </tr>
            </thead>
            <tbody className="tabular-nums">
              <tr className="border-b">
                <td className="py-1 pr-2 font-semibold italic">Recebidas</td>
                {eficienciaMensal.rows.map((m) => (
                  <td key={m.mes} className="py-1 px-2 text-right">
                    {m.criadas.toLocaleString("pt-BR")}
                  </td>
                ))}
                <td className="py-1 px-2 text-right font-semibold">
                  {eficienciaMensal.totCriadas.toLocaleString("pt-BR")}
                </td>
              </tr>
              <tr className="border-b">
                <td className="py-1 pr-2 font-semibold italic">Inspecionadas</td>
                {eficienciaMensal.rows.map((m) => (
                  <td key={m.mes} className="py-1 px-2 text-right">
                    {m.iniciadas.toLocaleString("pt-BR")}
                  </td>
                ))}
                <td className="py-1 px-2 text-right font-semibold">
                  {eficienciaMensal.totIniciadas.toLocaleString("pt-BR")}
                </td>
              </tr>
              <tr>
                <td className="py-1 pr-2 font-semibold italic">Efic.</td>
                {eficienciaMensal.rows.map((m) => (
                  <td
                    key={m.mes}
                    className={`py-1 px-2 text-right font-semibold ${m.efic === null ? "text-muted-foreground" : m.efic >= 95 ? "text-success" : m.efic >= 85 ? "text-warning" : "text-destructive"}`}
                  >
                    {m.efic === null ? "—" : `${m.efic.toFixed(2)}%`}
                  </td>
                ))}
                <td
                  className={`py-1 px-2 text-right font-semibold ${eficienciaMensal.totEfic === null ? "text-muted-foreground" : eficienciaMensal.totEfic >= 95 ? "text-success" : eficienciaMensal.totEfic >= 85 ? "text-warning" : "text-destructive"}`}
                >
                  {eficienciaMensal.totEfic === null ? "—" : `${eficienciaMensal.totEfic}%`}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </SectionCard>
      </PresentationSelectable>

      <PresentationSelectable
        item={{
          id: "consolidado-indice-nc",
          title: "Índice de Não Conformidade — Mensal",
          subtitle: ncMode === "inspecoes" ? "Por inspeções" : "Por SKU único",
          type: "chart",
          sourceRoute: "/",
          data: { modo: ncMode, meta: metaNC, rows: indiceNC },
        }}
      >
      <SectionCard
  printable
  printTitle={`Índice de Não Conformidade — ${
    ncMode === "inspecoes" ? "por inspeções" : "por SKU único"
  }`}
  title={
    <span className="inline-flex items-center gap-2 flex-wrap">
      <span>Índice de Não Conformidade — Mensal</span>

      <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-info/15 text-info border border-info/30">
        <TrendingUp className="h-3.5 w-3.5" />
        Meta: {metaNC.toFixed(1).replace(".0", "")}%
      </span>
    </span>
  }
>
  <div className="mb-4 grid grid-cols-2 rounded-xl bg-muted/60 p-1">
    <button
      type="button"
      onClick={() => setNcMode("inspecoes")}
      className={`rounded-lg px-3 py-2 text-xs font-semibold transition-all ${
        ncMode === "inspecoes"
          ? "border border-primary bg-background text-primary shadow-sm"
          : "text-muted-foreground hover:text-foreground"
      }`}
    >
      Por inspeções
    </button>

    <button
      type="button"
      onClick={() => setNcMode("sku")}
      className={`rounded-lg px-3 py-2 text-xs font-semibold transition-all ${
        ncMode === "sku"
          ? "border border-primary bg-background text-primary shadow-sm"
          : "text-muted-foreground hover:text-foreground"
      }`}
    >
      Por SKU único
    </button>
  </div>

  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground mb-2">
    <span>
      {ncMode === "inspecoes"
        ? "Reprovados do mês ÷ total de inspeções do mês × 100"
        : "SKUs únicos reprovados ÷ total de SKUs únicos inspecionados no mês × 100"}
    </span>

    <span>
      Linha azul = meta ({metaNC.toFixed(1).replace(".0", "")}%)
    </span>
  </div>

  {ncOcultasPelosFiltros && (
    <div className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-warning/35 bg-warning/10 px-3 py-2 text-xs text-foreground">
      <span>
        O recorte atual não contém não conformidades. Os dados continuam na base.
      </span>

      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={resetFilters}
        className="h-8 gap-1.5"
      >
        <RotateCcw className="h-3.5 w-3.5" />
        Limpar filtros e exibir dados
      </Button>
    </div>
  )}

  <ResponsiveContainer width="100%" height={280}>
    <BarChart
      data={indiceNC}
      margin={{ top: 10, right: 30, left: 0, bottom: 0 }}
    >
      <CartesianGrid
        stroke="var(--color-border)"
        strokeDasharray="3 3"
      />

      <XAxis
        dataKey="mesCurto"
        stroke="var(--color-muted-foreground)"
        fontSize={12}
      />

      <YAxis
        stroke="var(--color-muted-foreground)"
        fontSize={12}
        tickFormatter={(v) => `${v}%`}
      />

      <Tooltip
        contentStyle={{
          background: "var(--color-popover)",
          border: "1px solid var(--color-border)",
          borderRadius: 8,
          fontSize: 12,
        }}
        formatter={(v: number) => `${v.toFixed(2)}%`}
      />

      <ReferenceLine
        y={metaNC}
        stroke="var(--color-info)"
        strokeWidth={3}
        strokeDasharray="6 4"
        label={{
          value: `META ${metaNC.toFixed(1).replace(".0", "")}%`,
          position: "right",
          fill: "var(--color-info)",
          fontSize: 12,
          fontWeight: 700,
          offset: 10,
        }}
      />

      <Bar
        dataKey="pct"
        name="Índice NC"
        fill="var(--color-chart-rejected)"
        radius={[4, 4, 0, 0]}
      />
    </BarChart>
  </ResponsiveContainer>

  <div className="mt-4 overflow-x-auto">
    <table className="w-full text-xs">
      <thead>
        <tr className="text-left text-muted-foreground border-b">
          <th className="py-2 pr-2"></th>

          {indiceNC.map((m) => (
            <th
              key={m.mes}
              className="py-2 px-2 text-right font-semibold"
            >
              {m.mes}
            </th>
          ))}
        </tr>
      </thead>

      <tbody className="tabular-nums">
        <tr className="border-b">
          <td className="py-1 pr-2 font-semibold italic">
            {ncMode === "inspecoes" ? "Reprovados" : "SKUs NC"}
          </td>

          {indiceNC.map((m) => (
            <td
              key={m.mes}
              className="py-1 px-2 text-right"
            >
              {m.reprovado.toLocaleString("pt-BR")}
            </td>
          ))}
        </tr>

        <tr className="border-b">
          <td className="py-1 pr-2 font-semibold italic">
            {ncMode === "inspecoes"
              ? "Total inspecionado"
              : "SKUs inspecionados"}
          </td>

          {indiceNC.map((m) => (
            <td
              key={m.mes}
              className="py-1 px-2 text-right font-semibold"
            >
              {m.totalInspecionado.toLocaleString("pt-BR")}
            </td>
          ))}
        </tr>

        <tr>
          <td className="py-1 pr-2 font-semibold italic">
            Índice NC
          </td>

          {indiceNC.map((m) => (
            <td
              key={m.mes}
              className={`py-1 px-2 text-right font-semibold ${
                m.totalInspecionado === 0
                  ? "text-muted-foreground"
                  : m.pct <= metaNC
                    ? "text-success"
                    : "text-destructive"
              }`}
            >
              {m.totalInspecionado > 0
                ? `${m.pct.toFixed(2)}%`
                : "—"}
            </td>
          ))}
        </tr>
      </tbody>
    </table>
  </div>
</SectionCard>
      </PresentationSelectable>

      <PresentationSelectable
        item={{
          id: "consolidado-pareto-problemas",
          title: "Pareto de Problemas (Não Conformidades)",
          type: "chart",
          sourceRoute: "/",
          data: { total: paretoTotal, rows: pareto },
        }}
      >
      <SectionCard
        printable
        printTitle="Pareto de Problemas (Não Conformidades)"
        title={
          <span className="inline-flex items-center gap-2 flex-wrap">
            <span>Pareto de Problemas (Não Conformidades)</span>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-destructive/15 text-destructive border border-destructive/30">
              <AlertTriangle className="h-3.5 w-3.5" />
              Total NC: {paretoTotal}
            </span>
          </span>
        }
      >
        {pareto.length === 0 ? (
          ncOcultasPelosFiltros ? (
            <div className="flex min-h-40 flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-warning/40 bg-warning/5 p-5 text-center">
              <AlertTriangle className="h-6 w-6 text-warning" />
              <div>
                <p className="text-sm font-semibold text-foreground">
                  Nenhuma não conformidade neste recorte
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Os registros permanecem na base. Remova os filtros para recuperar o Pareto
                  completo.
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={resetFilters}
                className="gap-1.5"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Limpar filtros e exibir gráfico
              </Button>
            </div>
          ) : (
            <EmptyState />
          )
        ) : (
          <>
            <ResponsiveContainer width="100%" height={320}>
              <ComposedChart data={pareto} margin={{ top: 10, right: 30, left: 0, bottom: 60 }}>
                <CartesianGrid stroke="var(--color-border)" strokeDasharray="3 3" />
                <XAxis
                  dataKey="label"
                  stroke="var(--color-muted-foreground)"
                  fontSize={11}
                  angle={-35}
                  textAnchor="end"
                  interval={0}
                  height={70}
                />
                <YAxis yAxisId="left" stroke="var(--color-muted-foreground)" fontSize={12} />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  stroke="var(--color-muted-foreground)"
                  fontSize={12}
                  tickFormatter={(v) => `${v}%`}
                  domain={[0, 100]}
                />
                <Tooltip
                  contentStyle={{
                    background: "var(--color-popover)",
                    border: "1px solid var(--color-border)",
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                  formatter={(v: number, name: string) =>
                    name === "% Acumulado" ? `${v.toFixed(1)}%` : v
                  }
                  labelFormatter={(_, payload) => payload?.[0]?.payload?.problema ?? ""}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar
                  yAxisId="left"
                  dataKey="qtd"
                  name="Ocorrências"
                  fill="var(--color-chart-rejected)"
                  radius={[4, 4, 0, 0]}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="pctAcc"
                  name="% Acumulado"
                  stroke="var(--color-warning)"
                  strokeWidth={2.5}
                  dot={{ r: 3 }}
                />
                <ReferenceLine
                  yAxisId="right"
                  y={80}
                  stroke="var(--color-info)"
                  strokeDasharray="6 4"
                  label={{
                    value: "80%",
                    position: "right",
                    fill: "var(--color-info)",
                    fontSize: 11,
                    fontWeight: 700,
                  }}
                />
              </ComposedChart>
            </ResponsiveContainer>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="text-left text-muted-foreground border-b">
                    <th className="py-2 pr-2">#</th>
                    <th className="py-2 pr-2">Problema</th>
                    <th className="py-2 px-2 text-right">Ocorrências</th>
                    <th className="py-2 px-2 text-right">% Acumulado</th>
                  </tr>
                </thead>
                <tbody className="tabular-nums">
                  {pareto.map((p, i) => (
                    <tr key={p.problema} className="border-b last:border-0">
                      <td className="py-1 pr-2">{i + 1}</td>
                      <td className="py-1 pr-2">{p.problema}</td>
                      <td className="py-1 px-2 text-right font-semibold">{p.qtd}</td>
                      <td
                        className={`py-1 px-2 text-right font-semibold ${p.pctAcc <= 80 ? "text-destructive" : "text-muted-foreground"}`}
                      >
                        {p.pctAcc.toFixed(1)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </SectionCard>
      </PresentationSelectable>

      <PresentationSelectable
        item={{
          id: "consolidado-ranking-fornecedores",
          title: "Ranking de Fornecedores",
          subtitle: "Ponderado pelo volume recebido: mais entregas com menos reprovações",
          type: "ranking",
          sourceRoute: "/",
          spec: tableSpec(
            ["#", "Melhores (volume × reprovações)", "Insp.", "Reprov.", "Piores (volume × reprovações)", "Insp.", "Reprov."],
            Array.from({ length: Math.max(top5.length, bottom5.length) }, (_, i) => [
              String(i + 1),
              top5[i]?.f ?? "",
              top5[i] ? top5[i].total.toLocaleString("pt-BR") : "",
              top5[i] ? `${top5[i].re} (${pctNC(top5[i])})` : "",
              bottom5[i]?.f ?? "",
              bottom5[i] ? bottom5[i].total.toLocaleString("pt-BR") : "",
              bottom5[i] ? `${bottom5[i].re} (${pctNC(bottom5[i])})` : "",
            ]),
          ),
          data: { melhores: top5, piores: bottom5 },
        }}
      >
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <SectionCard
          printable
          printTitle="Top 5 Melhores Fornecedores — maior volume recebido com menos reprovações"
          icon={<Trophy className="h-4 w-4 text-success" />}
          title="Top 5 Melhores Fornecedores"
          subtitle="Mais entregas recebidas com menos reprovações"
        >
          <RankingTable rows={top5} tone="good" />
        </SectionCard>
        <SectionCard
          printable
          printTitle="Top 5 Piores Fornecedores — mais reprovações em relação ao volume recebido"
          icon={<Siren className="h-4 w-4 text-destructive" />}
          title="Top 5 Piores Fornecedores"
          subtitle="Mais reprovações em relação ao volume recebido"
        >
          <RankingTable rows={bottom5} tone="bad" />
        </SectionCard>
      </div>
      </PresentationSelectable>

      <QualityDrilldown
        kind={drilldown}
        open={drilldown !== null}
        onOpenChange={(open) => {
          if (!open) setDrilldown(null);
        }}
        data={{ idf, alerta: alertas, rnc: rncs }}
        efficiency={efficiency}
        onSupplier={(supplier) =>
          navigate({
            to: "/fornecedor/$fornecedor",
            params: { fornecedor: encodeURIComponent(supplier) },
          })
        }
      />
    </div>
  );
}

/** Limite inferior de Wilson (95%) para uma proporção: favorece amostras grandes. */
function wilsonLower(sucessos: number, total: number) {
  if (total <= 0) return 0;
  const z = 1.96;
  const p = sucessos / total;
  const den = 1 + (z * z) / total;
  const centro = p + (z * z) / (2 * total);
  const margem = z * Math.sqrt((p * (1 - p) + (z * z) / (4 * total)) / total);
  return (centro - margem) / den;
}

const pctNC = (r: { re: number; total: number }) =>
  `${((r.re / Math.max(r.total, 1)) * 100).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`;

function RankingTable({
  rows,
  tone,
}: {
  tone: "good" | "bad";
  rows: Array<{
    f: string;
    total: number;
    ap: number;
    co: number;
    re: number;
    al: number;
    rn: number;
    pct: number;
    cls: "A" | "B" | "C" | "D";
    status: "verde" | "azul" | "amarelo" | "vermelho";
  }>;
}) {
  if (rows.length === 0) return <EmptyState />;
  const maxTotal = Math.max(...rows.map((r) => r.total), 1);
  return (
    <div className="space-y-3">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-left text-[11px] uppercase tracking-wider text-muted-foreground">
              <th className="py-2 pr-2">#</th>
              <th className="py-2 pr-2">Fornecedor</th>
              <th className="py-2 pr-2">Recebido (insp.)</th>
              <th className="py-2 pr-2 text-right">Reprov.</th>
              <th className="py-2 pr-2 text-right">Taxa NC</th>
              <th className="py-2 pr-2 text-right">AQ</th>
              <th className="py-2 pr-2 text-right">RNC</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r.f} className="border-b last:border-0 hover:bg-muted/40">
                <td className="py-2 pr-2">
                  <span
                    className={cn(
                      "inline-flex h-6 w-6 items-center justify-center rounded-md text-xs font-bold",
                      tone === "good" ? "bg-success/15 text-success" : "bg-destructive/15 text-destructive",
                    )}
                  >
                    {i + 1}
                  </span>
                </td>
                <td className="py-2 pr-2 font-semibold">{r.f}</td>
                <td className="py-2 pr-2">
                  <div className="flex items-center gap-2">
                    <div className="h-1.5 w-20 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-[var(--chart-rnc)]"
                        style={{ width: `${(r.total / maxTotal) * 100}%` }}
                      />
                    </div>
                    <span className="tabular-nums">{r.total.toLocaleString("pt-BR")}</span>
                  </div>
                </td>
                <td className="py-2 pr-2 text-right font-semibold tabular-nums">{r.re}</td>
                <td
                  className={cn(
                    "py-2 pr-2 text-right font-semibold tabular-nums",
                    tone === "good" ? "text-success" : "text-destructive",
                  )}
                >
                  {pctNC(r)}
                </td>
                <td className="py-2 pr-2 text-right tabular-nums">{r.al}</td>
                <td className="py-2 pr-2 text-right tabular-nums">{r.rn}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-[11px] leading-snug text-muted-foreground">
        {tone === "good"
          ? "Considera o volume recebido: entregar muito com poucas reprovações vale mais do que entregar pouco sem problema."
          : "Considera o volume recebido: pesa quem reprova muito em relação ao que entrega, não só quem entrega pouco."}
      </p>
    </div>
  );
}
