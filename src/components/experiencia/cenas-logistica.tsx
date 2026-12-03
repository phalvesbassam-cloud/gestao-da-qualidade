// Cenas de logística da Experiência (desenho vetorial, mesmo estilo das máquinas):
//  • Recebimento: empilhadeira descarrega o caminhão → uma caixa de cada SKU →
//    pallet no piso da longarina (aguardando inspeção) → inspetor leva ao laboratório
//  • Liberação: aprovados no piso da longarina "Aprovados" → endereços do CD
// As pessoas são figuras ilustradas (não representam ninguém em particular).
// Todos os grupos animados são desenhados na posição FINAL; a coreografia anima
// a partir de deslocamentos (assim nenhum elemento invade o espaço de outro).
import type { CSSProperties, ReactNode } from "react";
import { EXPERIENCIA, numeroDo } from "@/lib/experiencia/conteudo";

const T = { stroke: "#121316", strokeWidth: 3, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
export const CHAO = 900;
const PAPELAO = "#c99b62";
const MADEIRA = "#b0844f";
const AZUL_UNIF = "#2457a6";
const AMARELO = "#f2c230";

function L({ children, className, style }: { children: ReactNode; className?: string; style?: CSSProperties }) {
  return (
    <span className={`xp-linha ${className ?? ""}`} style={style}>
      <span>{children}</span>
    </span>
  );
}

/** Texto de placa que sempre cabe na largura dada. */
function TextoPlaca({ x, y, w, children, size = 18, cor = "#15171a", peso = 800 }: { x: number; y: number; w: number; children: string; size?: number; cor?: string; peso?: number }) {
  return (
    <text x={x} y={y} textAnchor="middle" fontSize={size} fontWeight={peso} fontFamily="Archivo, sans-serif" letterSpacing={1} fill={cor} textLength={w} lengthAdjust="spacingAndGlyphs">
      {children}
    </text>
  );
}

// ── Peças do cenário ───────────────────────────────────────────────────────
export function Caixa({ x, y, w = 74, h = 56, sku, cls }: { x: number; y: number; w?: number; h?: number; sku?: string; cls?: string }) {
  return (
    <g className={cls}>
      <g transform={`translate(${x} ${y})`}>
        <rect x={0} y={-h} width={w} height={h} rx={3} fill={PAPELAO} {...T} strokeWidth={2.4} />
        <rect x={w / 2 - 6} y={-h} width={12} height={h} fill="#d9b27e" />
        <line x1={0} y1={-h + 10} x2={w} y2={-h + 10} stroke="rgba(0,0,0,.18)" strokeWidth={2} />
        {sku && (
          <>
            <rect x={5} y={-h + 18} width={Math.min(44, w / 2 - 8)} height={17} rx={2} fill="#f4efe6" />
            <text x={7} y={-h + 30} fontSize={9.5} fontFamily="JetBrains Mono, monospace" fontWeight={700} fill="#1b1c1f" textLength={Math.min(40, w / 2 - 12)} lengthAdjust="spacingAndGlyphs">
              {sku}
            </text>
          </>
        )}
      </g>
    </g>
  );
}

export function Pallet({ x, y, w = 170 }: { x: number; y: number; w?: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={0} y={-22} width={w} height={8} fill={MADEIRA} {...T} strokeWidth={2} />
      {[0, w / 2 - 13, w - 26].map((bx) => (
        <rect key={bx} x={bx} y={-14} width={26} height={14} fill="#8d6638" {...T} strokeWidth={2} />
      ))}
    </g>
  );
}

/** Pallet com pilha de caixas (cols × linhas). */
export function PilhaCaixas({ x, y, cols = 2, linhas = 3, sku, w = 74, h = 56, semUltima = false }: { x: number; y: number; cols?: number; linhas?: number; sku?: string; w?: number; h?: number; semUltima?: boolean }) {
  const largura = cols * w + 10;
  const caixas: ReactNode[] = [];
  for (let l = 0; l < linhas; l++)
    for (let c = 0; c < cols; c++)
      if (!(semUltima && l === linhas - 1 && c === cols - 1))
        caixas.push(<Caixa key={`${l}-${c}`} x={5 + c * w} y={-22 - l * h} w={w} h={h} sku={l === linhas - 1 ? sku : undefined} />);
  return (
    <g transform={`translate(${x} ${y})`}>
      <Pallet x={0} y={0} w={largura} />
      {caixas}
    </g>
  );
}

/** Figura ilustrada em pé. Pernas e braços têm classes próprias para a caminhada. */
export function Pessoa({ x, y = CHAO, cor = AZUL_UNIF, pele = "#c8946d", cls, escala = 1.55, flip = false, bracos }: {
  x: number; y?: number; cor?: string; pele?: string; cls?: string; escala?: number; flip?: boolean;
  /** "frente": empurrando à frente · "tras": puxando atrás */
  bracos?: "frente" | "tras";
}) {
  return (
    <g className={`xl-pessoa ${cls ?? ""}`} data-bracos={bracos}>
      <g transform={`translate(${x} ${y})`}>
        <g className="xl-virar">
          <g transform={`scale(${flip ? -escala : escala} ${escala})`}>
            <g className="xl-perna-a">
              <rect x={-13} y={-84} width={12} height={78} rx={5} fill="#22252b" {...T} strokeWidth={2} />
              <rect x={-16} y={-8} width={20} height={9} rx={4} fill="#101114" />
            </g>
            <g className="xl-perna-b">
              <rect x={1} y={-84} width={12} height={78} rx={5} fill="#2c3037" {...T} strokeWidth={2} />
              <rect x={-2} y={-8} width={20} height={9} rx={4} fill="#101114" />
            </g>
            <g className="xl-braco-b">
              <rect x={-4} y={-142} width={11} height={60} rx={5} fill={cor} {...T} strokeWidth={2} />
              <circle cx={1.5} cy={-80} r={6} fill={pele} {...T} strokeWidth={1.6} />
            </g>
            <rect x={-22} y={-152} width={44} height={74} rx={12} fill={cor} {...T} strokeWidth={2.2} />
            <rect x={-22} y={-104} width={44} height={6} fill="#cfd4da" opacity={0.85} />
            <g className="xl-braco-a">
              <rect x={-6} y={-142} width={11} height={60} rx={5} fill={cor} {...T} strokeWidth={2} />
              <circle cx={-0.5} cy={-80} r={6} fill={pele} {...T} strokeWidth={1.6} />
            </g>
            <circle cx={0} cy={-172} r={17} fill={pele} {...T} strokeWidth={2.2} />
            <path d="M -17 -176 Q -15 -194 2 -194 Q 18 -193 18 -176 Z" fill="#26282d" />
          </g>
        </g>
      </g>
    </g>
  );
}

/** Paleteira manual (garfos para a esquerda, alça à direita). */
export function Paleteira({ x, y = CHAO, comp = 190 }: { x: number; y?: number; comp?: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={0} y={-12} width={comp} height={8} rx={3} fill="#d63a2b" {...T} strokeWidth={2} />
      <rect x={comp - 6} y={-40} width={22} height={36} rx={4} fill="#d63a2b" {...T} strokeWidth={2} />
      <line x1={comp + 6} y1={-40} x2={comp + 60} y2={-150} {...T} strokeWidth={6} />
      <line x1={comp + 52} y1={-150} x2={comp + 70} y2={-142} {...T} strokeWidth={6} />
      <circle cx={comp + 4} cy={-6} r={9} fill="#2a2c31" {...T} strokeWidth={2} />
      <circle cx={18} cy={-4} r={5} fill="#2a2c31" />
    </g>
  );
}

/** Carrinho plataforma do inspetor (alça à direita). */
export function Carrinho({ x, y = CHAO, children }: { x: number; y?: number; children?: ReactNode }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      {children}
      <rect x={0} y={-34} width={190} height={12} rx={3} fill="#5b6470" {...T} strokeWidth={2} />
      <line x1={186} y1={-30} x2={210} y2={-150} {...T} strokeWidth={6} />
      <line x1={196} y1={-150} x2={224} y2={-150} {...T} strokeWidth={6} />
      {[22, 168].map((cx) => (
        <circle key={cx} cx={cx} cy={-11} r={11} fill="#202227" {...T} strokeWidth={2} />
      ))}
    </g>
  );
}

/**
 * Empilhadeira (garfos para a esquerda). O operador vai sentado na cabine, sob o
 * protetor de teto, com as mãos no volante. O grupo `clsGarfo` (garfos + carga)
 * sobe e desce; `carga` é desenhada com a base em y = 0 sobre os garfos.
 */
export function Empilhadeira({ x, y = CHAO, cls, clsGarfo, carga }: { x: number; y?: number; cls?: string; clsGarfo?: string; carga?: ReactNode }) {
  return (
    <g className={cls}>
      <g transform={`translate(${x} ${y})`}>
        {/* torre (mastro) */}
        <rect x={248} y={-440} width={12} height={430} fill="#3a3d44" {...T} strokeWidth={2} />
        <rect x={262} y={-470} width={12} height={460} fill="#4a4e56" {...T} strokeWidth={2} />
        <line x1={254} y1={-430} x2={254} y2={-20} stroke="#1b1c20" strokeWidth={3} strokeDasharray="6 4" />
        {/* garfos + carga */}
        <g className={clsGarfo}>
          <g transform="translate(0 -14)">{carga}</g>
          <rect x={0} y={-14} width={240} height={9} rx={2} fill="#2a2c31" {...T} strokeWidth={2} />
          <rect x={228} y={-170} width={20} height={165} fill="#2f3238" {...T} strokeWidth={2} />
          {[-160, -130, -100, -70].map((yy) => (
            <line key={yy} x1={230} y1={yy} x2={246} y2={yy} stroke="#5a5e66" strokeWidth={2} />
          ))}
        </g>
        {/* protetor de teto */}
        <line x1={300} y1={-150} x2={312} y2={-372} {...T} strokeWidth={8} />
        <line x1={500} y1={-160} x2={486} y2={-372} {...T} strokeWidth={8} />
        <rect x={296} y={-384} width={204} height={16} rx={4} fill="#2a2c31" {...T} strokeWidth={2} />
        <circle cx={470} cy={-394} r={8} fill="#f59e0b" {...T} strokeWidth={2} />
        {/* chassi */}
        <path d="M 272 -40 L 272 -150 L 340 -150 L 360 -176 L 512 -176 L 520 -40 Z" fill={AMARELO} {...T} />
        <path d="M 500 -40 L 500 -205 Q 500 -222 516 -222 L 556 -222 Q 572 -222 572 -205 L 572 -40 Z" fill="#3b3e45" {...T} />
        <rect x={272} y={-60} width={300} height={20} fill="#2a2c31" />
        {/* banco e operador sentado */}
        <rect x={428} y={-206} width={50} height={30} rx={6} fill="#1d1f23" {...T} strokeWidth={2} />
        <rect x={466} y={-282} width={16} height={80} rx={6} fill="#1d1f23" {...T} strokeWidth={2} />
        <g>
          <rect x={372} y={-212} width={76} height={18} rx={8} fill="#22252b" {...T} strokeWidth={2} />
          <rect x={366} y={-206} width={16} height={56} rx={6} fill="#22252b" {...T} strokeWidth={2} />
          <rect x={358} y={-156} width={30} height={10} rx={4} fill="#101114" />
          <rect x={424} y={-292} width={40} height={92} rx={12} fill="#3a3f48" {...T} strokeWidth={2.2} />
          <rect x={424} y={-238} width={40} height={6} fill="#cfd4da" opacity={0.85} />
          <line x1={436} y1={-276} x2={396} y2={-238} stroke="#121316" strokeWidth={15} strokeLinecap="round" />
          <line x1={436} y1={-276} x2={396} y2={-238} stroke="#3a3f48" strokeWidth={10} strokeLinecap="round" />
          <circle cx={394} cy={-238} r={6} fill="#c8946d" {...T} strokeWidth={1.6} />
          <circle cx={444} cy={-314} r={17} fill="#c8946d" {...T} strokeWidth={2.2} />
          <path d="M 427 -318 Q 429 -336 446 -336 Q 462 -335 462 -318 Z" fill="#26282d" />
        </g>
        {/* coluna e volante */}
        <line x1={352} y1={-170} x2={386} y2={-234} {...T} strokeWidth={7} />
        <ellipse cx={388} cy={-238} rx={26} ry={7} transform="rotate(-62 388 -238)" fill="none" {...T} strokeWidth={5} />
        {/* rodas */}
        <circle cx={306} cy={-40} r={40} fill="#1b1c20" {...T} />
        <circle cx={306} cy={-40} r={14} fill="#8f959d" />
        <circle cx={528} cy={-32} r={32} fill="#1b1c20" {...T} />
        <circle cx={528} cy={-32} r={11} fill="#8f959d" />
      </g>
    </g>
  );
}

type Vaga = { vao: number; rotulo: string; cor: string; corTexto?: string };

/** Estante porta-pallet. No nível do piso não há longarina: os pallets ficam no chão. */
export function Rack({ x, y = CHAO, vaos = 3, niveis = 3, largura = 300, altura = 640, enderecos = false, vagas = [], cls }: {
  x: number; y?: number; vaos?: number; niveis?: number; largura?: number; altura?: number; enderecos?: boolean; vagas?: Vaga[]; cls?: string;
}) {
  const nivelH = altura / niveis;
  const itens: ReactNode[] = [];
  for (let v = 0; v < vaos; v++)
    for (let n = 0; n < niveis; n++) {
      const bx = v * largura + 18;
      const by = n === 0 ? 0 : -n * nivelH - 2;
      const vagaPiso = n === 0 && vagas.some((g) => g.vao === v);
      const livre = enderecos && v === 1 && n === 1;
      if (!livre && !vagaPiso) itens.push(<PilhaCaixas key={`p${v}${n}`} x={bx} y={by} cols={3} linhas={2} w={82} h={52} />);
      if (enderecos && n > 0)
        itens.push(
          <g key={`e${v}${n}`} className={livre ? "xl-endereco-livre" : undefined}>
            <rect x={bx + 70} y={by + 8} width={124} height={22} rx={3} fill={livre ? AMARELO : "#e9ecef"} {...T} strokeWidth={1.6} />
            <TextoPlaca x={bx + 132} y={by + 24} w={92} size={12}>
              {`R07-${String(v + 1).padStart(2, "0")}-${n + 1}`}
            </TextoPlaca>
          </g>,
        );
    }
  return (
    <g className={cls} transform={`translate(${x} ${y})`}>
      {vagas.map((g) => (
        <g key={`m${g.vao}`}>
          <rect x={g.vao * largura + 10} y={-6} width={largura - 20} height={12} fill={g.cor} opacity={0.35} />
          <path d={`M ${g.vao * largura + 12} -40 V -4 H ${g.vao * largura + 52} M ${g.vao * largura + largura - 52} -4 H ${g.vao * largura + largura - 12} V -40`} fill="none" stroke={g.cor} strokeWidth={5} />
        </g>
      ))}
      {itens}
      {Array.from({ length: niveis }, (_, n) =>
        n === 0 ? null : <rect key={`l${n}`} x={0} y={-n * nivelH} width={vaos * largura} height={14} fill="#e8742a" {...T} strokeWidth={2} />,
      )}
      {Array.from({ length: vaos + 1 }, (_, v) => (
        <g key={`c${v}`}>
          <rect x={v * largura - 7} y={-altura - 40} width={14} height={altura + 40} fill="#2a5fb0" {...T} strokeWidth={2} />
          {Array.from({ length: 12 }, (_, k) => (
            <circle key={k} cx={v * largura} cy={-altura - 20 + k * 55} r={2} fill="#9db8e6" />
          ))}
        </g>
      ))}
      {vagas.map((g) => (
        <g key={`pl${g.vao}`} className={`xl-placa xl-placa-${g.vao}`}>
          <rect x={g.vao * largura + 24} y={-nivelH + 18} width={largura - 48} height={34} rx={5} fill={g.cor} {...T} strokeWidth={2} />
          <TextoPlaca x={g.vao * largura + largura / 2} y={-nivelH + 41} w={largura - 80} size={15} cor={g.corTexto ?? "#15171a"}>
            {g.rotulo}
          </TextoPlaca>
        </g>
      ))}
    </g>
  );
}

/** Corredor (rua) da qualidade: faixa de piso entre as longarinas. */
function FaixaRua() {
  return (
    <g>
      <defs>
        <pattern id="xl-hachura" width="22" height="22" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="10" height="22" fill="rgba(242,194,48,.18)" />
        </pattern>
      </defs>
      <rect x={-20} y={CHAO + 8} width={1960} height={50} fill="url(#xl-hachura)" />
      <line x1={-20} y1={CHAO + 8} x2={1940} y2={CHAO + 8} stroke={AMARELO} strokeWidth={4} />
      <line x1={-20} y1={CHAO + 58} x2={1940} y2={CHAO + 58} stroke={AMARELO} strokeWidth={4} />
      <rect x={760} y={CHAO + 74} width={420} height={40} rx={6} fill="#14151a" stroke={AMARELO} strokeWidth={3} />
      <TextoPlaca x={970} y={CHAO + 101} w={360} size={20} cor={AMARELO}>
        RUA DA QUALIDADE
      </TextoPlaca>
    </g>
  );
}

function Galpao() {
  return (
    <>
      <rect x={0} y={-400} width={1920} height={CHAO + 400} fill="#101115" />
      {Array.from({ length: 4 }, (_, i) => (
        <g key={i}>
          <polygon points={`${240 + i * 480},40 ${300 + i * 480},40 ${430 + i * 480},${CHAO} ${110 + i * 480},${CHAO}`} fill="rgba(255,236,200,.035)" />
          <rect x={230 + i * 480} y={28} width={80} height={12} rx={6} fill="#fff6dc" opacity={0.85} />
        </g>
      ))}
      <rect x={0} y={CHAO} width={1920} height={400} fill="#25272d" />
      <line x1={0} y1={CHAO} x2={1920} y2={CHAO} stroke="#3a3d44" strokeWidth={3} />
    </>
  );
}

function Estacao({ i, children }: { i: number; children: ReactNode }) {
  return (
    <svg className="xp-abs" viewBox="0 0 1920 1080" width={1920} height={1080} style={{ left: i * 1920, top: 0, overflow: "visible" }}>
      <Galpao />
      {children}
    </svg>
  );
}

/** Caminhão sider (cortina aberta): pallets à mostra. Escala 0,85 com rodas no chão. */
const CAM = { tx: 240, ty: 181, k: 0.85 };
function Caminhao() {
  return (
    <g className="xl-caminhao">
      <g transform={`translate(${CAM.tx} ${CAM.ty}) scale(${CAM.k})`}>
        <path d="M -330 790 L -330 560 Q -330 520 -290 520 L -170 520 L -120 600 L -120 790 Z" fill="#d7dbe0" {...T} />
        <rect x={-300} y={545} width={110} height={70} rx={6} fill="#8fb4d6" {...T} strokeWidth={2.4} />
        <rect x={-330} y={700} width={210} height={14} fill="#ec1c24" />
        <rect x={-110} y={330} width={1060} height={22} rx={4} fill="#d7dbe0" {...T} />
        <rect x={-110} y={760} width={1060} height={30} rx={4} fill="#9aa1aa" {...T} />
        {[-110, 230, 590, 928].map((cx) => (
          <rect key={cx} x={cx} y={352} width={22} height={408} fill="#c4c9cf" {...T} strokeWidth={2} />
        ))}
        <path d="M 950 352 Q 990 420 960 520 Q 990 620 950 760" fill="none" stroke="#5c7fa6" strokeWidth={10} opacity={0.8} />
        <PilhaCaixas x={-70} y={760} cols={3} linhas={4} sku="SKU" w={86} h={60} />
        <PilhaCaixas x={260} y={760} cols={3} linhas={4} sku="SKU" w={86} h={60} />
        <g className="xl-pallet-carreta">
          <PilhaCaixas x={620} y={760} cols={3} linhas={4} sku="SKU" w={86} h={60} />
        </g>
        {[-260, 120, 220, 760, 860].map((cx) => (
          <g key={cx}>
            <circle cx={cx} cy={800} r={46} fill="#1b1c20" {...T} />
            <circle cx={cx} cy={800} r={18} fill="#8f959d" />
          </g>
        ))}
      </g>
    </g>
  );
}
/** Posição (no palco) do pallet da carreta que a empilhadeira retira. */
export const PALLET_CARRETA = { x: CAM.tx + 620 * CAM.k, base: CAM.ty + 760 * CAM.k };

// ─────────────────────────────────────────────────────────────────────────────
const SKUS = ["SKU 01", "SKU 02", "SKU 03"];
/** Rua da qualidade: vaga de piso "aguardando" (rack esquerdo, vão 2) e "aprovados" (rack direito, vão 0). */
export const RUA = {
  palletX: -120 + 2 * 300 + 25,
  aprovX: 1160 + 25,
  carrinhoX: 840,
};
const VAGA_AGUARDANDO: Vaga = { vao: 2, rotulo: "AGUARDANDO INSPEÇÃO", cor: "#f0a020" };
const VAGA_APROVADOS: Vaga = { vao: 0, rotulo: "APROVADOS", cor: "#2f9e5a", corTexto: "#f2fff7" };

export function CenaRecebimento() {
  const c = EXPERIENCIA.cenas.recebimento;
  return (
    <section className="xp-cena" data-cena="recebimento">
      <div className="xp-sangria" style={{ background: "#0c0d10" }} />
      <div className="xp-cam x6-cam" style={{ transformOrigin: "960px 700px" }}>
        <div className="xp-abs x6-trilho" style={{ left: 0, top: 0, width: 7680, height: 1080 }}>
          {/* 1 — Doca: a empilhadeira descarrega o caminhão */}
          <Estacao i={0}>
            <rect x={1330} y={330} width={520} height={570} fill="#17181c" {...T} />
            <rect x={1350} y={350} width={480} height={60} fill="#2a2c31" />
            {Array.from({ length: 6 }, (_, k) => (
              <line key={k} x1={1350} y1={350 + k * 10} x2={1830} y2={350 + k * 10} stroke="#3a3c41" strokeWidth={2} />
            ))}
            <rect x={1420} y={282} width={340} height={36} rx={5} fill="#14151a" stroke={AMARELO} strokeWidth={3} />
            <TextoPlaca x={1590} y={307} w={300} size={18} cor={AMARELO}>
              DOCA 03 · RECEBIMENTO
            </TextoPlaca>
            <Caminhao />
            <Empilhadeira
              x={PALLET_CARRETA.x}
              cls="x6-empilhadeira"
              clsGarfo="x6-garfo"
              carga={
                <g className="x6-carga" transform={`scale(${CAM.k})`}>
                  <PilhaCaixas x={0} y={0} cols={3} linhas={4} sku="SKU" w={86} h={60} />
                </g>
              }
            />
          </Estacao>

          {/* 2 — Amostragem: uma caixa de cada SKU */}
          <Estacao i={1}>
            {SKUS.map((sku, k) => (
              <PilhaCaixas key={sku} x={300 + k * 330} y={CHAO} cols={3} linhas={4} sku={sku} w={86} h={60} semUltima />
            ))}
            <Pallet x={1420} y={CHAO} w={270} />
            <rect x={1395} y={CHAO + 24} width={320} height={32} rx={5} fill="#14151a" stroke={AMARELO} strokeWidth={2} />
            <TextoPlaca x={1555} y={CHAO + 46} w={280} size={15} cor={AMARELO}>
              PALLET DE INSPEÇÃO
            </TextoPlaca>
            {SKUS.map((sku, k) => (
              <Caixa key={sku} cls={`x6-amostra x6-amostra-${k}`} x={300 + k * 330 + 5 + 86 * 2} y={CHAO - 22 - 3 * 60} w={86} h={60} sku={sku} />
            ))}
            <Pessoa x={1260} cls="x6-sep-a" />
            <Pessoa x={760} cls="x6-sep-b" cor="#1f4d93" pele="#a8754f" flip />
          </Estacao>

          {/* 3 — Rua da qualidade: pallet no piso da longarina; o inspetor busca */}
          <Estacao i={2}>
            <Rack x={-120} vaos={3} vagas={[VAGA_AGUARDANDO]} />
            <Rack x={1160} vaos={3} vagas={[VAGA_APROVADOS]} />
            <FaixaRua />
            <g className="x6-pallet-rua">
              <Pallet x={RUA.palletX} y={CHAO} w={240} />
              {SKUS.map((sku, k) => (
                <Caixa key={sku} cls={`x6-caixa-rua x6-caixa-rua-${k}`} x={RUA.palletX + 8 + k * 76} y={CHAO - 22} w={74} h={56} sku={sku} />
              ))}
            </g>
            <g className="x6-op-rua">
              <Paleteira x={RUA.palletX - 10} y={CHAO} comp={260} />
              <Pessoa x={RUA.palletX - 10 + 260 + 58} cls="x6-op-rua-pessoa" bracos="frente" flip cor="#3a3f48" />
            </g>
            <g className="x6-insp-rua">
              <Carrinho x={RUA.carrinhoX} />
              <Pessoa x={RUA.carrinhoX + 262} bracos="frente" flip cor="#ec1c24" />
            </g>
          </Estacao>

          {/* 4 — Laboratório */}
          <Estacao i={3}>
            <rect x={240} y={300} width={520} height={600} fill="#191b20" {...T} />
            <rect x={270} y={340} width={460} height={560} fill="#0b0c0e" />
            <defs>
              <linearGradient id="x6-luz" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0" stopColor="rgba(255,250,240,.9)" />
                <stop offset="1" stopColor="rgba(255,240,220,.35)" />
              </linearGradient>
            </defs>
            <rect className="x6-porta-luz" x={270} y={340} width={460} height={560} fill="url(#x6-luz)" opacity={0} />
            <rect x={300} y={262} width={400} height={50} rx={6} fill="#e9ecef" {...T} strokeWidth={2} />
            <TextoPlaca x={500} y={295} w={350} size={20}>
              LABORATÓRIO DA QUALIDADE
            </TextoPlaca>
            <g className="x6-inspetor">
              <Carrinho x={0}>
                {SKUS.map((sku, k) => (
                  <Caixa key={sku} x={6 + k * 60} y={-34} w={58} h={46} sku={sku.replace("SKU ", "")} />
                ))}
              </Carrinho>
              <Pessoa x={262} cls="x6-insp" bracos="frente" flip cor="#ec1c24" />
            </g>
          </Estacao>
        </div>
      </div>
      <div className="xp-abs" style={{ inset: 0, background: "radial-gradient(ellipse 52% 46% at 18% 24%, rgba(5,5,6,.88), rgba(5,5,6,.55) 55%, transparent 100%), linear-gradient(180deg, rgba(5,5,6,.7) 0%, transparent 34%)", pointerEvents: "none" }} />
      <div className="xp-abs x6-kicker" style={{ left: 150, top: 86 }}>
        <L className="xp-kicker">
          {numeroDo("recebimento")} — {c.rotulo}
        </L>
      </div>
      <h2 className="xp-abs xp-h x6-tit" style={{ left: 144, top: 132, display: "flex", gap: 24, alignItems: "baseline", whiteSpace: "nowrap" }}>
        <L style={{ fontSize: 78 }}>{c.titulo[0]}</L>
        <L className="xp-serif xp-red" style={{ fontSize: 86 }}>
          {c.titulo[1]}
        </L>
      </h2>
      {c.etapas.map((e, i) => (
        <div key={e.rotulo} className={`xp-abs x6-leg x6-leg-${i}`} style={{ left: 150, top: 240, width: 720 }}>
          <L className="xp-mono" style={{ fontSize: 13, color: "var(--xp-red)" }}>
            {String(i + 1).padStart(2, "0")} · {e.rotulo}
          </L>
          <L className="xp-h2" style={{ fontSize: 36, marginTop: 12, lineHeight: 1.1, fontWeight: 500 }}>
            {e.titulo}
          </L>
          <L className="xp-p" style={{ fontSize: 20, marginTop: 10 }}>
            {e.texto}
          </L>
        </div>
      ))}
    </section>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
/** Vaga livre do endereço R07-02-2 (vão 1, nível 1) no rack de armazenagem. */
export const ENDERECO = { garfoX: 200 + 300 + 18, subida: -(660 / 3) + 12 };

export function CenaLiberacao() {
  const c = EXPERIENCIA.cenas.liberacao;
  const skus = ["01", "02", "03"];
  return (
    <section className="xp-cena" data-cena="liberacao">
      <div className="xp-sangria" style={{ background: "#0c0d10" }} />
      <div className="xp-cam x7-cam" style={{ transformOrigin: "960px 700px" }}>
        <div className="xp-abs x7-trilho" style={{ left: 0, top: 0, width: 3840, height: 1080 }}>
          {/* 1 — aprovados: pallet no piso da longarina dos aprovados */}
          <Estacao i={0}>
            <Rack x={-120} vaos={3} vagas={[VAGA_AGUARDANDO]} />
            <Rack x={1160} vaos={3} vagas={[VAGA_APROVADOS]} />
            <FaixaRua />
            <g className="x7-pallet">
              <Pallet x={RUA.aprovX} y={CHAO} w={240} />
              {skus.map((s, k) => (
                <g key={s}>
                  <Caixa x={RUA.aprovX + 8 + k * 76} y={CHAO - 22} w={74} h={56} sku={`SKU ${s}`} />
                  <g className="x7-check" transform={`translate(${RUA.aprovX + 45 + k * 76} ${CHAO - 100})`}>
                    <circle r={15} fill="#2f9e5a" {...T} strokeWidth={2} />
                    <path d="M -7 0 L -2 6 L 8 -6" fill="none" stroke="#fff" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" />
                  </g>
                </g>
              ))}
            </g>
            <g className="x7-op">
              <Paleteira x={RUA.aprovX - 10} y={CHAO} comp={260} />
              <Pessoa x={RUA.aprovX - 10 + 260 + 58} cls="x7-op-pessoa" bracos="frente" flip cor="#ec1c24" />
            </g>
            <g className="x7-selo" transform="translate(980 560) rotate(-8)">
              <rect x={-170} y={-46} width={340} height={92} rx={10} fill="rgba(10,10,12,.6)" stroke="#2f9e5a" strokeWidth={7} />
              <TextoPlaca x={0} y={18} w={290} size={50} cor="#4ade80" peso={900}>
                APROVADO
              </TextoPlaca>
            </g>
          </Estacao>
          {/* 2 — endereços do CD */}
          <Estacao i={1}>
            <Rack x={200} vaos={4} niveis={3} enderecos altura={660} />
            <Empilhadeira
              x={ENDERECO.garfoX}
              cls="x7-empilhadeira"
              clsGarfo="x7-garfo"
              carga={<PilhaCaixas x={0} y={0} cols={3} linhas={2} w={82} h={52} sku="OK" />}
            />
          </Estacao>
        </div>
      </div>
      <div className="xp-abs" style={{ inset: 0, background: "radial-gradient(ellipse 52% 46% at 18% 24%, rgba(5,5,6,.88), rgba(5,5,6,.55) 55%, transparent 100%), linear-gradient(180deg, rgba(5,5,6,.7) 0%, transparent 34%)", pointerEvents: "none" }} />
      <div className="xp-abs x7-kicker" style={{ left: 150, top: 86 }}>
        <L className="xp-kicker">
          {numeroDo("liberacao")} — {c.rotulo}
        </L>
      </div>
      <h2 className="xp-abs xp-h x7-tit" style={{ left: 144, top: 132, display: "flex", gap: 24, alignItems: "baseline", whiteSpace: "nowrap" }}>
        <L style={{ fontSize: 78 }}>{c.titulo[0]}</L>
        <L className="xp-serif" style={{ fontSize: 86, color: "#4ade80" }}>
          {c.titulo[1]}
        </L>
      </h2>
      {c.etapas.map((e, i) => (
        <div key={e.rotulo} className={`xp-abs x7-leg x7-leg-${i}`} style={{ left: 150, top: 240, width: 720 }}>
          <L className="xp-mono" style={{ fontSize: 13, color: "#4ade80" }}>
            {String(i + 1).padStart(2, "0")} · {e.rotulo}
          </L>
          <L className="xp-h2" style={{ fontSize: 36, marginTop: 12, lineHeight: 1.1, fontWeight: 500 }}>
            {e.titulo}
          </L>
          <L className="xp-p" style={{ fontSize: 20, marginTop: 10 }}>
            {e.texto}
          </L>
        </div>
      ))}
    </section>
  );
}
