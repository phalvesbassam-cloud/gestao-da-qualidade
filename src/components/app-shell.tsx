import { Link, Outlet, useLocation, useRouter } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  PresentationProvider,
  usePresentation,
} from "@/contexts/presentation-context";
import { Suspense, lazy, useCallback, useMemo, useState } from "react";
const CalendarioPtBR = lazy(() => import("@/components/calendario-ptbr"));
import {
  LayoutDashboard,
  ClipboardCheck,
  AlertTriangle,
  FileWarning,
  RefreshCw,
  Moon,
  Sun,
  Tv,
  Filter,
  Search,
  X,
  GitCompareArrows,
  Repeat,
  History,
  Settings,
  Users,
  ScanBarcode,
  Cog,
  CalendarDays,
  Activity,
  Network,
  CloudUpload,
  FileBarChart,
  Presentation,
  Boxes,
  LayoutTemplate,
  Clapperboard,
  Menu,
  ChevronRight,
} from "lucide-react";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import logoBranca from "@/assets/templates/logo-frasle-branca.png";
import logoQualiHub from "@/assets/logo-qualihub.webp";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { MultiSelect } from "@/components/multi-select";
import {
  FiltersProvider,
  useFilters,
  useTheme,
  useTvController,
  type Filters,
} from "@/hooks/use-dashboard";
import { TvControls } from "@/components/tv-controls";
import { Toaster } from "@/components/ui/sonner";
import { ErrorBoundary } from "@/components/error-boundary";
import { QualityHeaderIntelligence } from "@/components/quality-assistant";
import type { DashboardData } from "@/lib/types";
import { useDashboardFiltered, useDashboardQuery, useForceRefreshDashboard } from "@/hooks/use-data";
import { cn } from "@/lib/utils";
import logo from "@/assets/frasle-logo.png";

const NAV = [
  { to: "/", label: "Consolidado", icon: LayoutDashboard, group: "Visão executiva" },
  { to: "/reuniao", label: "Reunião Mensal", icon: Presentation, group: "Visão executiva" },
  { to: "/rdm", label: "RDM", icon: FileBarChart, group: "Visão executiva" },
  { to: "/qld-qlde", label: "QLD / QLDE", icon: Boxes, group: "Visão executiva" },

  { to: "/idf", label: "IDF", icon: ClipboardCheck, group: "Gestão da Qualidade" },
  { to: "/alerta", label: "Alertas", icon: AlertTriangle, group: "Gestão da Qualidade" },
  { to: "/rnc", label: "RNC", icon: FileWarning, group: "Gestão da Qualidade" },
  { to: "/inspecao", label: "Inspeção", icon: Activity, group: "Gestão da Qualidade" },

  { to: "/organograma", label: "Organograma", icon: Network, group: "Equipe" },
  { to: "/templates", label: "Templates", icon: LayoutTemplate, group: "Recursos" },
  { to: "/experiencia", label: "Experiência", icon: Clapperboard, group: "Recursos" },

  { to: "/atualizar", label: "Atualizar dados", icon: CloudUpload, group: "Sistema" },
  { to: "/auditoria", label: "Auditoria", icon: History, group: "Sistema" },
  { to: "/admin", label: "Admin", icon: Settings, group: "Sistema" },
] as const;

/** Personalidade visual de cada módulo (acento discreto em painéis e breadcrumbs). */
function moduloDaRota(path: string): string {
  if (path.startsWith("/fornecedor/")) return "fornecedores";
  if (["/reuniao", "/rdm", "/qld-qlde", "/apresentacao"].includes(path)) return "executivo";
  if (path === "/alerta") return "monitoramento";
  if (path === "/rnc") return "rastreabilidade";
  if (path === "/organograma") return "equipe";
  if (["/atualizar", "/auditoria", "/admin", "/templates"].includes(path)) return "sistema";
  return "analitico";
}

function NavLista({ expandido, aoNavegar }: { expandido: boolean; aoNavegar?: () => void }) {
  const location = useLocation();
  return (
    <nav className="flex-1 overflow-y-auto overflow-x-hidden px-2 py-2">
      {NAV.map((n, i) => {
        const active = location.pathname === n.to;
        const Icon = n.icon;
        const newGroup = i === 0 || NAV[i - 1].group !== n.group;
        return (
          <div key={n.to}>
            {newGroup && (
              <div className={cn("flex h-7 items-end px-3 pb-1.5", i > 0 && "mt-3")}>
                {expandido ? (
                  <span className="nav-group">{n.group}</span>
                ) : (
                  i > 0 && <span className="mx-auto block h-px w-5 bg-sidebar-border" />
                )}
              </div>
            )}
            <Link
              to={n.to}
              title={n.label}
              onClick={aoNavegar}
              data-active={active}
              className={cn("nav-item mb-0.5", !expandido && "justify-center px-0")}
            >
              <Icon className="h-[17px] w-[17px] shrink-0" />
              {expandido && <span>{n.label}</span>}
            </Link>
          </div>
        );
      })}
    </nav>
  );
}

function countActiveFilters(filters: Filters): number {
  return (
    filters.divisao.length +
    filters.fornecedor.length +
    filters.inspetor.length +
    filters.criticidade.length +
    filters.tipoProblema.length +
    filters.classificacao.length +
    filters.statusRNC.length +
    filters.statusAlerta.length +
    filters.status.length +
    filters.origem.length +
    (filters.item ? 1 : 0) +
    (filters.processo ? 1 : 0) +
    (filters.search ? 1 : 0) +
    (filters.from ? 1 : 0) +
    (filters.to ? 1 : 0) +
    (filters.compare ? 1 : 0) +
    (filters.recorrencia !== "todas" ? 1 : 0)
  );
}

export function AppShell() {
  const { pathname } = useLocation();
  // A Experiência é um ambiente cinematográfico próprio: sem menu, cabeçalho ou filtros.
  if (pathname.startsWith("/experiencia")) return <Outlet />;
  return (
    <FiltersProvider>
      <PresentationProvider>
        <Shell />
      </PresentationProvider>
    </FiltersProvider>
  );
}

function Shell() {
  const q = useDashboardQuery();
  const forceRefresh = useForceRefreshDashboard();
  const [refreshing, setRefreshing] = useState(false);
  const refreshNow = useCallback(async () => {
    setRefreshing(true);
    try {
      await forceRefresh();
    } finally {
      setRefreshing(false);
    }
  }, [forceRefresh]);
  const router = useRouter();
  const location = useLocation();
  const { filters } = useFilters();
const {
  selecting,
  selectedItems,
  slides,
  destino,
  startSelection,
  cancelSelection,
  finishSelection,
} = usePresentation();

const handleFinishSelection = useCallback(() => {
  const alvo = finishSelection();
  // Dados escolhidos para um template voltam para a Biblioteca de Templates.
  router.navigate({ to: alvo?.tipo === "template" ? "/templates" : "/apresentacao" });
}, [finishSelection, router]);

const { dark, mounted, toggle: toggleTheme } = useTheme();
  const [hover, setHover] = useState(false);
  const [menuMobile, setMenuMobile] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const activeFilterCount = countActiveFilters(filters);

  const navigateTo = useCallback(
    (to: string) => {
      router.navigate({ to });
    },
    [router],
  );
  const tvOnTick = useCallback(() => {
    q.refetch();
  }, [q]);
  const tvCtl = useTvController(location.pathname, navigateTo, tvOnTick);
  const { tv, toggle: toggleTv } = tvCtl;

  const sidebarOpen = hover && !tv;
  const sidebarVisible = !tv;

  return (
    <div className="min-h-screen">
      {/* Trilho lateral — compacto; expande ao passar o mouse (sobrepõe, sem empurrar o conteúdo) */}
      {sidebarVisible && (
        <aside
          onMouseEnter={() => setHover(true)}
          onMouseLeave={() => setHover(false)}
          className={cn(
            "nav-rail hidden md:flex fixed inset-y-0 left-0 z-40 flex-col overflow-hidden border-r border-sidebar-border text-sidebar-foreground transition-[width,box-shadow] duration-200 ease-out",
            sidebarOpen ? "w-64 shadow-[24px_0_60px_-30px_rgb(0_0_0/0.8)]" : "w-[68px]",
          )}
        >
          <div className="flex h-16 shrink-0 items-center gap-3 border-b border-sidebar-border px-4">
            <img src={logoQualiHub} alt="QualiHub" className="h-9 w-9 shrink-0 drop-shadow-[0_4px_14px_oklch(0.6_0.22_27/0.45)]" />
            {sidebarOpen && (
              <div className="min-w-0 leading-tight">
                <img src={logoBranca} alt="Frasle Mobility" className="h-[15px] w-auto opacity-95" />
                <div className="mt-1 whitespace-nowrap font-mono text-[9.5px] uppercase tracking-[0.2em] text-sidebar-foreground/55">
                  QualiHub · Qualidade
                </div>
              </div>
            )}
          </div>
          <NavLista expandido={sidebarOpen} />
          <div className={cn("flex items-center gap-2.5 border-t border-sidebar-border px-[26px] py-3.5", sidebarOpen && "px-5")}>
            <span className={cn("live-dot shrink-0", q.isFetching && "!bg-warning")} />
            {sidebarOpen && (
              <span className="whitespace-nowrap font-mono text-[10px] uppercase tracking-[0.14em] text-sidebar-foreground/55">
                {q.isFetching ? "Sincronizando" : "Sincronizado"} ·{" "}
                {q.data?.fetchedAt ? new Date(q.data.fetchedAt).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) : "—"}
              </span>
            )}
          </div>
        </aside>
      )}

      {/* TV mode mini logo */}
      {tv && (
        <div className="fixed top-3 left-3 z-40 bg-white rounded-md px-2 py-1 shadow logo-glow">
          <img src={logo} alt="Frasle" className="h-6 w-auto" />
        </div>
      )}

      {/* Conteúdo principal */}
      <div
        data-modulo={moduloDaRota(location.pathname)}
        className={cn("flex flex-col min-w-0 transition-[margin] duration-200", !tv && "md:ml-[68px]")}
      >
        <header className="topbar sticky top-0 z-30 border-b border-border">
          <div className="flex min-h-16 items-center gap-2 px-3 py-2.5 md:gap-3 md:px-6 xl:px-8">
            {!tv && (
              <Sheet open={menuMobile} onOpenChange={setMenuMobile}>
                <SheetTrigger asChild>
                  <Button size="icon" variant="ghost" className="md:hidden h-9 w-9 shrink-0" title="Menu">
                    <Menu className="h-5 w-5" />
                  </Button>
                </SheetTrigger>
                <SheetContent side="left" className="nav-rail w-72 border-sidebar-border p-0 text-sidebar-foreground">
                  <SheetTitle className="sr-only">Navegação</SheetTitle>
                  <div className="flex h-16 items-center gap-3 border-b border-sidebar-border px-5">
                    <img src={logoQualiHub} alt="QualiHub" className="h-9 w-9" />
                    <img src={logoBranca} alt="Frasle Mobility" className="h-[15px] w-auto" />
                  </div>
                  <NavLista expandido aoNavegar={() => setMenuMobile(false)} />
                </SheetContent>
              </Sheet>
            )}
            <PageTitle />
            <div className="flex-1" />
            <div className="tv-hide flex shrink-0 items-center gap-1 sm:gap-2">
              {!selecting && (
                <div className="hidden sm:flex items-center">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => startSelection()}
                    className={cn(
                      "gap-2 border-primary/30 bg-primary/5 text-primary hover:bg-primary/10",
                      slides.length > 0 && "rounded-r-none",
                    )}
                    title="Escolher cards e gráficos para a apresentação"
                  >
                    <Presentation className="h-4 w-4" />
                    <span className="hidden lg:inline">{slides.length > 0 ? "Adicionar slides" : "Criar apresentação"}</span>
                  </Button>
                  {slides.length > 0 && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => router.navigate({ to: "/apresentacao" })}
                      className="-ml-px rounded-l-none border-primary/30 bg-primary/5 px-2.5 text-primary hover:bg-primary/10"
                      title="Abrir o editor de apresentação"
                    >
                      {slides.length} slide{slides.length > 1 ? "s" : ""}
                    </Button>
                  )}
                </div>
              )}
              <QualityHeaderIntelligence isFetching={q.isFetching} fetchedAt={q.data?.fetchedAt} />
              <div className="toolbar">
              <Button
                size="sm"
                variant={filtersOpen ? "secondary" : "ghost"}
                onClick={() => setFiltersOpen((open) => !open)}
                title={filtersOpen ? "Fechar filtros" : "Abrir filtros"}
                aria-expanded={filtersOpen}
                aria-controls="dashboard-filters"
              >
                <Filter className="h-4 w-4" />
                <span className="hidden lg:inline ml-1">Filtros</span>
                {activeFilterCount > 0 && (
                  <Badge
                    variant="secondary"
                    className="ml-1 h-5 min-w-5 px-1.5 text-[10px] font-semibold"
                  >
                    {activeFilterCount}
                  </Badge>
                )}
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={refreshNow}
                disabled={refreshing}
                title="Ler a planilha agora"
              >
                <RefreshCw className={cn("h-4 w-4", (refreshing || q.isFetching) && "animate-spin")} />
                <span className="hidden xl:inline ml-1">Atualizar</span>
              </Button>
              <Button size="sm" variant="ghost" onClick={toggleTheme} title="Alternar tema">
                {mounted && dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                <span className="hidden xl:inline ml-1">
                  {mounted && dark ? "Claro" : "Escuro"}
                </span>
              </Button>
              </div>
              <Button
                size="sm"
                variant={tv ? "default" : "outline"}
                onClick={toggleTv}
                title="Modo TV"
                className="hidden sm:inline-flex"
              >
                <Tv className="h-4 w-4 md:mr-1" />
                <span className="hidden md:inline">TV</span>
              </Button>
            </div>
            {tv && (
              <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em]">
                <span className="live-dot" />
                <span className="text-muted-foreground">ao vivo</span>
              </div>
            )}
          </div>
          <FilterBar data={q.data} open={filtersOpen} onClose={() => setFiltersOpen(false)} />
        
{selecting && (
  <div className="tv-hide border-t border-primary/20 bg-primary/5">
    <div className="flex flex-wrap items-center gap-3 px-4 py-2.5 md:px-6">
      <div className="flex items-center gap-2">
        <Presentation className="h-4 w-4 text-primary" />

        <span className="text-sm font-semibold">
          {destino?.tipo === "template"
            ? `Escolhendo dados para o modelo ${destino.nome}`
            : "Selecionando conteúdo para apresentação"}
        </span>
      </div>

      <Badge variant="secondary">
        {selectedItems.length}{" "}
        {selectedItems.length === 1 ? "item" : "itens"}
      </Badge>

      <span className="hidden text-xs text-muted-foreground md:inline">
        {destino?.tipo === "template"
          ? "Navegue pelas abas e clique em Adicionar nos cards e gráficos que vão para o PowerPoint."
          : "Navegue pelo QualiHub e escolha os conteúdos da reunião."}
      </span>

      <div className="flex-1" />

      <Button
        size="sm"
        variant="ghost"
        onClick={cancelSelection}
      >
        Cancelar
      </Button>

      <Button
        size="sm"
        onClick={handleFinishSelection}
        disabled={selectedItems.length === 0}
      >
        {destino?.tipo === "template" ? "Concluir e montar PowerPoint" : "Concluir seleção"}
      </Button>
    </div>
  </div>
)}

        </header>

        <main className={cn("mx-auto w-full max-w-[2160px] flex-1 p-4 md:p-6 xl:px-8", tv && "tv-fade")}>
          {q.isError && (
            <div className="rounded-lg border border-destructive/40 bg-destructive/10 text-destructive p-4 mb-4">
              <div className="font-semibold mb-1">Erro ao carregar a planilha</div>
              <div className="text-sm whitespace-pre-wrap">{String(q.error)}</div>
            </div>
          )}
          <ErrorBoundary
            resetKey={`${location.pathname}:${q.data?.fetchedAt ?? ""}:${JSON.stringify(filters)}`}
          >
            <CompareBanner />
            {location.pathname === "/organograma" || q.data ? (
              <div key={location.pathname} className="page-enter">
                <Outlet />
              </div>
            ) : q.isLoading ? (
              <LoadingState />
            ) : null}
          </ErrorBoundary>
        </main>
      </div>
      <TvControls controller={tvCtl} />
      <Toaster richColors closeButton position="bottom-right" />
    </div>
  );
}

function PageTitle() {
  const loc = useLocation();
  const n = NAV.find((x) => x.to === loc.pathname);
  const isSupplier = loc.pathname.startsWith("/fornecedor/");
const subtitles: Record<string, string> = {
  "/": "Visão executiva da qualidade de fornecedores",
  "/reuniao": "Resumo executivo para a reunião mensal da Qualidade",
  "/qld-qlde": "Exposição financeira e materiais sob gestão da Qualidade",
  "/idf": "Índice de desempenho de fornecedores",
  "/alerta": "Alertas da qualidade",
  "/rnc": "Não conformidades registradas",
  "/inspecao": "Monitoramento operacional e desempenho da equipe",
    "/atualizar": "Importe a planilha mestre direto pelo sistema",
  "/templates": "Modelos oficiais de PowerPoint para Engenharia e Qualidade",
  "/rdm": "Reunião de Desempenho Mensal — slide da diretoria e PowerPoint oficial",
  "/apresentacao": "Monte, apresente e exporte em PowerPoint editável",
  "/organograma": "Estrutura da Qualidade — Controle de Qualidade e Adequação",
  "/auditoria": "Trilha de auditoria",
  "/admin": "Configurações do dashboard",
};
  const labels: Record<string, string> = {
    "/inspecao": "Gestão de Inspeção",
    "/apresentacao": "Editor de apresentação",
    "/rdm": "RDM",
    "/atualizar": "Atualizar dados",
    "/templates": "Biblioteca de Templates",
  };
  const grupo = isSupplier ? "Gestão da Qualidade" : (n?.group ?? "QualiHub");
  return (
    <div className="min-w-0 max-w-40 flex flex-col leading-tight sm:max-w-none">
      <div className="crumbs mb-1 hidden md:flex">
        <span>{grupo}</span>
        <ChevronRight className="h-3 w-3 opacity-50" />
        <i />
      </div>
      <h1 className="truncate text-[15px] font-display font-bold tracking-tight md:text-[22px]">
        {isSupplier ? "Fornecedor 360°" : (labels[loc.pathname] ?? n?.label ?? "QualiHub")}
      </h1>
      <span className="hidden md:inline mt-0.5 text-[12px] text-muted-foreground">
        {isSupplier
          ? "Análise completa de desempenho e risco"
          : (subtitles[loc.pathname] ?? "Gestão da Qualidade de Fornecedores")}
      </span>
    </div>
  );
}

function FilterBar({
  data,
  open,
  onClose,
}: {
  data?: DashboardData;
  open: boolean;
  onClose: () => void;
}) {
  const { filters, setFilters, reset } = useFilters();

  const fornecedores = useMemo(
    () => (data ? [...data.fornecedores.map((f) => f.fornecedor)].sort() : []),
    [data],
  );
  const statusRncOpts = useMemo(() => {
    if (!data) return [];
    return [...new Set(data.rnc.map((r) => r.statusRNC).filter(Boolean))].sort();
  }, [data]);

  const activeCount = countActiveFilters(filters);
  const hasFilters = activeCount > 0;

  if (!open) return null;

  return (
    <div id="dashboard-filters" className="tv-hide relative">
      {/* Cabeçalho do painel aberto */}
      <div className="filter-tab">
        <Filter className="h-3.5 w-3.5 text-primary" />
        <span className="font-semibold uppercase tracking-wider text-[11px] text-muted-foreground">
          Filtros
        </span>
        {hasFilters && (
          <Badge variant="secondary" className="h-5 px-1.5 text-[10px] font-semibold">
            {activeCount} ativo{activeCount > 1 ? "s" : ""}
          </Badge>
        )}
        {hasFilters && (
          <button
            type="button"
            onClick={reset}
            className="text-[11px] text-muted-foreground hover:text-foreground underline-offset-2 hover:underline transition-colors"
          >
            Limpar tudo
          </button>
        )}

        <div className="flex-1" />

        {data && (
          <div className="hidden md:flex items-center gap-2 mr-1">
            <div className="kpi-mini text-info">
              <span className="kpi-icon">
                <ClipboardCheck className="h-4 w-4" />
              </span>
              <div className="flex flex-col">
                <span className="kpi-value text-foreground">
                  {data.idf.length.toLocaleString("pt-BR")}
                </span>
                <span className="kpi-label">IDF</span>
              </div>
            </div>
            <div className="kpi-mini text-warning">
              <span className="kpi-icon">
                <AlertTriangle className="h-4 w-4" />
              </span>
              <div className="flex flex-col">
                <span className="kpi-value text-foreground">
                  {data.alerta.length.toLocaleString("pt-BR")}
                </span>
                <span className="kpi-label">AQ</span>
              </div>
            </div>
            <div className="kpi-mini text-destructive">
              <span className="kpi-icon">
                <FileWarning className="h-4 w-4" />
              </span>
              <div className="flex flex-col">
                <span className="kpi-value text-foreground">
                  {data.rnc.length.toLocaleString("pt-BR")}
                </span>
                <span className="kpi-label">RNC</span>
              </div>
            </div>
          </div>
        )}

        <button
          type="button"
          className="filter-tab-btn"
          onClick={onClose}
          title="Fechar filtros"
          aria-label="Fechar filtros"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="filter-panel-wrap filter-panel-wrap--open">
        <div className="filter-panel-inner">
          <div className="filter-shell px-4 md:px-6 py-3 space-y-2.5">
            {/* Linha 2 — filtros principais */}
            <div className="filter-grid-primary">
              <MultiSelect
                label="Divisão"
                icon={<LayoutDashboard className="h-3.5 w-3.5" />}
                options={data?.divisoes ?? []}
                value={filters.divisao}
                onChange={(v) => setFilters({ divisao: v })}
              />
              <MultiSelect
                label="Fornecedor"
                icon={<Users className="h-3.5 w-3.5" />}
                options={fornecedores}
                value={filters.fornecedor}
                onChange={(v) => setFilters({ fornecedor: v })}
              />
              <MultiSelect
                label="Status RNC"
                icon={<FileWarning className="h-3.5 w-3.5" />}
                options={statusRncOpts}
                value={filters.statusRNC}
                onChange={(v) => setFilters({ statusRNC: v })}
              />
              <MultiSelect
                label="Status"
                icon={<ClipboardCheck className="h-3.5 w-3.5" />}
                options={["Aprovado", "Aprovação Condicional", "Reprovado"]}
                value={filters.status}
                onChange={(v) => setFilters({ status: v })}
              />
              <MultiSelect
                label="Status Alerta"
                icon={<AlertTriangle className="h-3.5 w-3.5" />}
                options={["Pendente", "Falta enviar", "Finalizado"]}
                value={filters.statusAlerta}
                onChange={(v) => setFilters({ statusAlerta: v })}
              />
            </div>

            {/* Linha 3 — filtros secundários */}
            <div className="filter-grid-secondary">
              <label className="filter-control" data-active={filters.item ? "true" : "false"}>
                <ScanBarcode className="h-3.5 w-3.5 opacity-70 shrink-0" />
                <input
                  type="text"
                  placeholder="Item / código"
                  value={filters.item}
                  onChange={(e) => setFilters({ item: e.target.value })}
                />
                {filters.item && (
                  <button
                    type="button"
                    onClick={() => setFilters({ item: "" })}
                    aria-label="Limpar item"
                  >
                    <X className="h-3.5 w-3.5 opacity-60 hover:opacity-100" />
                  </button>
                )}
              </label>

              <label className="filter-control" data-active={filters.processo ? "true" : "false"}>
                <Cog className="h-3.5 w-3.5 opacity-70 shrink-0" />
                <input
                  type="text"
                  placeholder="Processo"
                  value={filters.processo}
                  onChange={(e) => setFilters({ processo: e.target.value })}
                />
                {filters.processo && (
                  <button
                    type="button"
                    onClick={() => setFilters({ processo: "" })}
                    aria-label="Limpar processo"
                  >
                    <X className="h-3.5 w-3.5 opacity-60 hover:opacity-100" />
                  </button>
                )}
              </label>

              <DateField
                value={filters.from}
                onChange={(v) => setFilters({ from: v })}
                placeholder="Data inicial"
              />
              <DateField
                value={filters.to}
                onChange={(v) => setFilters({ to: v })}
                placeholder="Data final"
              />

              <label className="filter-control" data-active={filters.search ? "true" : "false"}>
                <Search className="h-3.5 w-3.5 opacity-70 shrink-0" />
                <input
                  type="text"
                  placeholder="Buscar fornecedor, item ou código..."
                  value={filters.search}
                  onChange={(e) => setFilters({ search: e.target.value })}
                />
                {filters.search && (
                  <button
                    type="button"
                    onClick={() => setFilters({ search: "" })}
                    aria-label="Limpar busca"
                  >
                    <X className="h-3.5 w-3.5 opacity-60 hover:opacity-100" />
                  </button>
                )}
              </label>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  data-active={filters.compare ? "true" : "false"}
                  onClick={() => setFilters({ compare: !filters.compare })}
                  className="filter-control justify-center cursor-pointer whitespace-nowrap"
                  title="Comparar com período anterior equivalente"
                >
                  <GitCompareArrows className="h-3.5 w-3.5" />
                  <span>Comparar</span>
                </button>
              </div>
            </div>

            {/* Recorrência (linha extra discreta) */}
            <div className="flex flex-wrap items-center gap-2">
              <Repeat className="h-3.5 w-3.5 text-muted-foreground" />
              <Select
                value={filters.recorrencia}
                onValueChange={(v) => setFilters({ recorrencia: v as Filters["recorrencia"] })}
              >
                <SelectTrigger
                  className="filter-control h-9 w-auto min-w-[210px] text-xs"
                  data-active={filters.recorrencia !== "todas" ? "true" : "false"}
                  title="Filtrar por reincidência"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todas">Recorrência: Todas</SelectItem>
                  <SelectItem value="reincidentes">🔥 Só reincidentes</SelectItem>
                  <SelectItem value="nao-reincidentes">Só não reincidentes</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function CompareBanner() {
  const { filters } = useFilters();
  const { compare, compareLabel, previous, filtered } = useDashboardFiltered();
  if (!compare || !compareLabel) return null;
  const curN = filtered.idf.length + filtered.alerta.length + filtered.rnc.length;
  const prevN = previous ? previous.idf.length + previous.alerta.length + previous.rnc.length : 0;
  return (
    <div className="tv-hide mb-4 rounded-lg border border-primary/30 bg-primary/5 px-4 py-2 flex items-center gap-3 text-xs">
      <GitCompareArrows className="h-4 w-4 text-primary" />
      <span className="font-medium text-foreground">Modo Comparação:</span>
      <span className="text-muted-foreground">{compareLabel}</span>
      <span className="ml-auto text-muted-foreground">
        {prevN.toLocaleString("pt-BR")} registros (anterior) →{" "}
        <span className="text-foreground font-semibold">
          {curN.toLocaleString("pt-BR")} (atual)
        </span>
      </span>
      {!filters.from && !filters.to && (
        <span className="text-[10px] text-muted-foreground italic">
          (janela automática: últimos 30 dias)
        </span>
      )}
    </div>
  );
}

function LoadingState() {
  return (
    <div className="space-y-5">
      <div className="surface flex items-center gap-4 p-5">
        <img src={logoQualiHub} alt="" className="h-11 w-11 animate-pulse" />
        <div className="min-w-0 flex-1">
          <div className="t-label">Sincronizando com a planilha mestre</div>
          <div className="scanline mt-3 max-w-md" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="skeleton-shimmer h-36 rounded-[var(--radius-xl)] border border-border" />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="skeleton-shimmer h-72 rounded-[var(--radius-xl)] border border-border lg:col-span-2" />
        <div className="skeleton-shimmer h-72 rounded-[var(--radius-xl)] border border-border" />
      </div>
    </div>
  );
}

function parseISODate(value: string): Date | undefined {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const [y, m, d] = value.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  return Number.isNaN(dt.getTime()) ? undefined : dt;
}

function toISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function DateField({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
}) {
  const [open, setOpen] = useState(false);
  const selected = parseISODate(value);
  const label = selected
    ? selected.toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" })
    : placeholder;
  const active = Boolean(value);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          data-active={active ? "true" : "false"}
          data-state={open ? "open" : "closed"}
          className="filter-control justify-between cursor-pointer"
          title={placeholder}
        >
          <span className="flex items-center gap-2 min-w-0">
            <CalendarDays className="h-3.5 w-3.5 opacity-70 shrink-0" />
            <span className={cn("truncate", !active && "text-muted-foreground")}>{label}</span>
          </span>
          {active ? (
            <X
              className="h-3.5 w-3.5 opacity-60 hover:opacity-100"
              onClick={(e) => {
                e.stopPropagation();
                onChange("");
              }}
            />
          ) : null}
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-auto p-0 rounded-xl border-border/70 bg-popover shadow-2xl animate-in fade-in-0 zoom-in-95"
      >
        <Suspense fallback={<div className="scanline m-6 w-56" />}>
        <CalendarioPtBR
          mode="single"
          selected={selected}
          onSelect={(d) => {
            if (d) onChange(toISODate(d));
            else onChange("");
            setOpen(false);
          }}
          initialFocus
          className="p-3 pointer-events-auto"
        />
        </Suspense>
      </PopoverContent>
    </Popover>
  );
}
