// Cenas da Experiência — só a parte visual (markup + SVG).
// A coreografia (quando e como cada elemento se move) fica em coreografia.ts,
// e os textos/mídias vêm de src/lib/experiencia/conteudo.ts.
// Todas as cenas são desenhadas num palco fixo de 1920×1080 que é escalado
// para caber na tela (16:9 preservado em Full HD e 4K).

import { useRef, type CSSProperties, type ReactNode } from "react";
import { Veiculo, estadoInicial, type EstadoVeiculo } from "./veiculo";
import { Laboratorio, estadoLabInicial, type EstadoLab } from "./laboratorio";
import { CenaRecebimento, CenaLiberacao } from "./cenas-logistica";
import { EXPERIENCIA, numeroDo, type Midia } from "@/lib/experiencia/conteudo";
import logoBranca from "@/assets/templates/logo-frasle-branca.png";
import buchaImg from "@/assets/experiencia/bucha.webp";

export type Integrante = { id: string; nome: string; cargo: string; foto: string };

const C = EXPERIENCIA.cenas;
/** Arredonda coordenadas (evita diferença de casas decimais entre servidor e navegador). */
const r2 = (n: number) => Math.round(n * 100) / 100;

function L({ children, className, style }: { children: ReactNode; className?: string; style?: CSSProperties }) {
  return (
    <span className={`xp-linha ${className ?? ""}`} style={style}>
      <span>{children}</span>
    </span>
  );
}

function Foto({ m, className, style }: { m: Midia; className?: string; style?: CSSProperties }) {
  return (
    <img
      src={m.src}
      alt={m.alt}
      className={className}
      style={{ objectPosition: m.foco ?? "50% 50%", ...style }}
      decoding="async"
      draggable={false}
      onError={(e) => ((e.currentTarget as HTMLImageElement).style.display = "none")}
    />
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// CENA 01 — ABERTURA: disco de freio incandescente, luz vermelha, título gigante
// ─────────────────────────────────────────────────────────────────────────────
export function FurosDisco() {
  const furos: ReactNode[] = [];
  const aneis = [
    { r: 29.5, n: 20, off: 0 },
    { r: 35, n: 20, off: 6 },
    { r: 40.5, n: 20, off: 12 },
  ];
  for (const a of aneis) {
    for (let i = 0; i < a.n; i++) {
      const ang = ((i * 360) / a.n + a.off) * (Math.PI / 180);
      const x = r2(50 + a.r * Math.cos(ang));
      const y = r2(50 + a.r * Math.sin(ang));
      furos.push(
        <g key={`${a.r}-${i}`}>
          <circle cx={x} cy={y} r={1.25} fill="#020203" />
          <circle cx={r2(x - 0.18)} cy={r2(y - 0.2)} r={1.25} fill="none" stroke="rgba(255,255,255,.18)" strokeWidth={0.18} />
        </g>,
      );
    }
  }
  // Ranhuras curvas na pista de atrito
  const ranhuras: ReactNode[] = [];
  for (let i = 0; i < 6; i++) {
    const a0 = (i * 60 + 22) * (Math.PI / 180);
    const a1 = a0 + 0.55;
    const r0 = 26.5;
    const r1 = 46.5;
    ranhuras.push(
      <path
        key={`ra-${i}`}
        d={`M ${r2(50 + r0 * Math.cos(a0))} ${r2(50 + r0 * Math.sin(a0))} Q ${r2(50 + 37 * Math.cos(a0 + 0.36))} ${r2(50 + 37 * Math.sin(a0 + 0.36))} ${r2(50 + r1 * Math.cos(a1))} ${r2(50 + r1 * Math.sin(a1))}`}
        stroke="rgba(0,0,0,.55)"
        strokeWidth={0.55}
        fill="none"
        strokeLinecap="round"
      />,
    );
  }
  const parafusos: ReactNode[] = [];
  for (let i = 0; i < 5; i++) {
    const ang = (i * 72 - 90) * (Math.PI / 180);
    parafusos.push(
      <g key={`p-${i}`}>
        <circle cx={r2(50 + 11.5 * Math.cos(ang))} cy={r2(50 + 11.5 * Math.sin(ang))} r={1.7} fill="#030304" />
        <circle cx={r2(50 + 11.5 * Math.cos(ang))} cy={r2(50 + 11.5 * Math.sin(ang))} r={1.7} fill="none" stroke="rgba(255,255,255,.22)" strokeWidth={0.2} />
      </g>,
    );
  }
  return (
    <svg viewBox="0 0 100 100" className="xp-svg">
      <circle cx={50} cy={50} r={49.6} fill="none" stroke="rgba(255,255,255,.25)" strokeWidth={0.25} />
      <circle cx={50} cy={50} r={48.6} fill="none" stroke="rgba(0,0,0,.6)" strokeWidth={0.7} />
      <circle cx={50} cy={50} r={24.6} fill="none" stroke="rgba(0,0,0,.7)" strokeWidth={0.9} />
      {ranhuras}
      {furos}
      {parafusos}
    </svg>
  );
}

export function CenaAbertura() {
  const c = C.abertura;
  const estado = useRef<EstadoVeiculo>(estadoInicial());
  return (
    <section className="xp-cena" data-cena="abertura">
      <div className="xp-sangria" style={{ background: "#030304" }} />
      <div className="xp-cam x1-cam" style={{ transformOrigin: "1500px 540px" }}>
        {c.foto && <Foto m={c.foto} className="xp-foto x1-foto" style={{ opacity: 0.55 }} />}
        <div
          className="xp-brilho x1-glow"
          style={{
            left: 560,
            top: -560,
            width: 2000,
            height: 2000,
            borderRadius: "50%",
            background:
              "radial-gradient(circle, rgba(236,28,36,.62) 0%, rgba(160,14,20,.32) 28%, rgba(60,4,8,.12) 48%, transparent 66%)",
          }}
        />
        {/* Carro invisível: peças Nakata montadas e rodando (3D) */}
        <div className="xp-abs x1-veiculo" ref={(el) => { if (el) (el as unknown as { __veiculo?: EstadoVeiculo }).__veiculo = estado.current; }} style={{ inset: 0 }}>
          <Veiculo estado={estado.current} rotulos />
        </div>
        <div className="xp-varredura x1-varre" style={{ left: -700 }} />
      </div>
      <div className="xp-abs" style={{ inset: 0, background: "linear-gradient(90deg, rgba(3,3,4,.9) 0%, rgba(3,3,4,.55) 30%, transparent 50%)", pointerEvents: "none" }} />
      <div className="xp-flare x1-flare" style={{ top: 548, opacity: 0 }} />

      <div className="xp-abs x1-kicker" style={{ left: 150, top: 214 }}>
        <L className="xp-kicker">{EXPERIENCIA.marca.empresa} · {EXPERIENCIA.marca.area}</L>
      </div>
      <h1 className="xp-abs xp-h x1-b1" style={{ left: 146, top: 318 }}>
        <L style={{ fontSize: 100 }}>{c.linha1[0]}</L>
        <L className="xp-serif" style={{ fontSize: 84, marginTop: 10, marginLeft: 4 }}>
          {c.linha1[1]}
        </L>
      </h1>
      <h1 className="xp-abs xp-h x1-b2" style={{ left: 146, top: 318 }}>
        <L style={{ fontSize: 100 }}>
          <span className="x1-oco xp-oco" style={{ display: "inline-block" }}>{c.linha2[0]}</span>
        </L>
        <L className="xp-serif xp-red" style={{ fontSize: 84, marginTop: 10, marginLeft: 4 }}>
          {c.linha2[1]}
        </L>
      </h1>
      <div className="xp-abs x1-sub" style={{ left: 152, top: 560, width: 640 }}>
        <L className="xp-p" style={{ fontSize: 26 }}>{c.subtitulo}</L>
      </div>
      <div className="xp-abs x1-assina" style={{ left: 152, top: 900, display: "flex", alignItems: "center", gap: 28 }}>
        <img src={logoBranca} alt="Fras-le Mobility" style={{ height: 38, width: "auto", opacity: 0.92 }} />
        <span style={{ width: 1, height: 34, background: "rgba(255,255,255,.3)" }} />
        <span className="xp-mono" style={{ fontSize: 13, color: "var(--xp-dim)" }}>
          {EXPERIENCIA.marca.area}
        </span>
      </div>
    </section>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// CENA 02 — PERFORMANCE: máquina servo-hidráulica de ensaio com amortecedor
// ─────────────────────────────────────────────────────────────────────────────
/** Leitura ampliada do software (o que aparece na tela da Starrett). */
function LeituraCarga() {
  return (
    <div className="xp-abs x2-leitura" style={{ left: 152, top: 640, width: 560 }}>
      <div style={{ border: "1px solid rgba(243,242,238,.18)", borderRadius: 14, background: "rgba(8,8,10,.7)", padding: "22px 26px" }}>
        <div className="xp-mono" style={{ fontSize: 12, color: "rgba(243,242,238,.6)" }}>Software Starrett · leitura de carga</div>
        {["F1", "F2", "F3"].map((f) => (
          <div key={f} style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", marginTop: 12, borderTop: "1px solid rgba(243,242,238,.1)", paddingTop: 10 }}>
            <span className="xp-h" style={{ fontSize: 40 }}>{f}</span>
            <span className={`xp-mono x2-valor x2-valor-${f}`} style={{ fontSize: 30, letterSpacing: ".08em", color: "#f3f2ee" }}>
              — — —
            </span>
          </div>
        ))}
        <div className="xp-mono x2-leitura-status" style={{ marginTop: 18, fontSize: 12, color: "#f0b44c" }}>
          ● Calculando carga…
        </div>
      </div>
    </div>
  );
}

function Osciloscopio() {
  return (
    <div className="xp-abs x2-scope" style={{ left: 150, top: 742, width: 560, height: 230 }}>
      <svg viewBox="0 0 560 230" width={560} height={230} style={{ overflow: "visible" }}>
        <rect x={0.5} y={0.5} width={559} height={229} fill="rgba(5,5,6,.55)" stroke="rgba(243,242,238,.18)" />
        {Array.from({ length: 9 }, (_, i) => (
          <line key={`v${i}`} x1={30 + i * 55} y1={40} x2={30 + i * 55} y2={210} stroke="rgba(243,242,238,.06)" />
        ))}
        {Array.from({ length: 4 }, (_, i) => (
          <line key={`h${i}`} x1={30} y1={r2(40 + i * 56.6)} x2={470} y2={r2(40 + i * 56.6)} stroke="rgba(243,242,238,.06)" />
        ))}
        <line x1={30} y1={90} x2={470} y2={90} stroke="rgba(243,242,238,.14)" strokeDasharray="3 5" />
        <line x1={30} y1={165} x2={470} y2={165} stroke="rgba(243,242,238,.14)" strokeDasharray="3 5" />
        <path className="x2-traco1" d="M 30 90 L 470 90" stroke="#f3f2ee" strokeWidth={2} fill="none" />
        <path className="x2-traco2" d="M 30 165 L 470 165" stroke="#ec1c24" strokeWidth={2} fill="none" />
        <g fontFamily="JetBrains Mono, monospace" fontSize={11} letterSpacing={3}>
          <text x={16} y={26} fill="rgba(243,242,238,.75)">SINAL</text>
          <text x={486} y={94} fill="rgba(243,242,238,.75)">CURSO</text>
          <text x={486} y={169} fill="#ff6b70">FORÇA</text>
          <circle cx={402} cy={22} r={4} fill="#ec1c24" className="x2-led" />
          <text x={412} y={26} fill="rgba(243,242,238,.75)">EM EXECUÇÃO</text>
        </g>
      </svg>
    </div>
  );
}

export function CenaPerformance() {
  const c = C.performance;
  const estado = useRef<EstadoLab>(estadoLabInicial());
  return (
    <section className="xp-cena" data-cena="performance">
      <div className="xp-sangria" style={{ background: "radial-gradient(ellipse 70% 80% at 68% 45%, #121318 0%, #070708 60%, #040405 100%)" }} />
      {/* Laboratório 3D: Pronello (ensaio de performance) e Starrett (cargas F1/F2/F3) */}
      <div className="xp-abs x2-lab" ref={(el) => { if (el) (el as unknown as { __lab?: EstadoLab }).__lab = estado.current; }} style={{ inset: 0 }}>
        <Laboratorio estado={estado.current} />
      </div>
      <div
        className="xp-abs"
        style={{ inset: 0, background: "linear-gradient(90deg, rgba(3,3,4,.92) 0%, rgba(3,3,4,.55) 32%, transparent 52%)", pointerEvents: "none" }}
      />
      {/* Momento 1 — Pronello */}
      <div className="xp-abs x2-kicker" style={{ left: 150, top: 168 }}>
        <L className="xp-kicker">{numeroDo("performance")} — {c.rotulo}</L>
      </div>
      <h2 className="xp-abs xp-h x2-tit" style={{ left: 144, top: 244 }}>
        <L style={{ fontSize: 112 }}>{c.titulo.split(" ")[0]}</L>
        <L className="xp-serif" style={{ fontSize: 124, marginTop: 4 }}>
          {c.titulo.split(" ").slice(1).join(" ").toLowerCase()}
        </L>
      </h2>
      <div className="xp-abs x2-frase" style={{ left: 152, top: 500, width: 720 }}>
        <L className="xp-h2" style={{ fontSize: 30, lineHeight: 1.18 }}>{c.frase}</L>
      </div>
      <div className="xp-abs x2-texto" style={{ left: 152, top: 618, width: 620 }}>
        <L className="xp-p" style={{ fontSize: 24 }}>{c.texto}</L>
      </div>
      <Osciloscopio />
      {/* Momento 2 — Starrett: cargas F1, F2 e F3 */}
      <div className="xp-abs x2b-kicker" style={{ left: 150, top: 168 }}>
        <L className="xp-kicker">{c.carga.rotulo}</L>
      </div>
      <h2 className="xp-abs xp-h x2b-tit" style={{ left: 144, top: 240 }}>
        <L style={{ fontSize: 116 }}>{c.carga.titulo}</L>
      </h2>
      <div className="xp-abs x2b-frase" style={{ left: 152, top: 430, width: 760 }}>
        <L className="xp-h2" style={{ fontSize: 30, lineHeight: 1.18 }}>{c.carga.frase}</L>
      </div>
      <div className="xp-abs x2b-texto" style={{ left: 152, top: 540, width: 620 }}>
        <L className="xp-p" style={{ fontSize: 22 }}>{c.carga.texto}</L>
      </div>
      <LeituraCarga />
    </section>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// CENA 03 — PRECISÃO: paquímetro medindo uma peça usinada + desenho técnico
// ─────────────────────────────────────────────────────────────────────────────
/** Paquímetro digital (300 mm) desenhado em vetor — nítido em qualquer tela.
 *  A escala é coerente com o visor: com as bocas encostadas na bucha, lê 70,07 mm. */
const PQ_K = 2;
const PQ_X = 112;
const PQ_Y = 248;
export const MEDIDA_FINAL_MM = 70.07;
const BUCHA_L = 130; // comprimento da bucha em px do desenho
const PX_MM = BUCHA_L / MEDIDA_FINAL_MM;
const GAP_ZERO = 58; // abertura das bocas com o cursor na posição 0 do desenho
const st = (ox: number, oy: number) => [r2(PQ_X + ox * PQ_K), r2(PQ_Y + oy * PQ_K)] as const;
const FACE_FIXA = st(60, 0)[0];
const BUCHA_W = BUCHA_L * PQ_K;
const BUCHA_H = r2((BUCHA_W * 570) / 716);
const CENTRO_Y = st(0, 242)[1];
/** Deslocamento do cursor (px do desenho): aberto → encostado na peça. */
export const PAQUIMETRO = { aberto: BUCHA_L - GAP_ZERO + 70, fechado: BUCHA_L - GAP_ZERO };
/** Leitura do visor (mm) para um deslocamento do cursor. */
export const leituraMm = (x: number) => (GAP_ZERO + x) / PX_MM;
export const formatarLeitura = (mm: number) => mm.toFixed(2).replace(".", ",");

const PQ_TRACO = { stroke: "#121214", strokeWidth: 1.3, strokeLinejoin: "round" as const };
const AMARELO = "#ecdd8c";
const FONTE = "Arial, sans-serif";

function PaquimetroFixo() {
  const marcas: ReactNode[] = [];
  // a marca 0 da escala coincide com a face da boca fixa (x = 60 no desenho)
  for (let mm = 0; mm <= 300; mm += 10) {
    const x = r2(60 + mm * PX_MM);
    marcas.push(
      <text key={`m${mm}`} x={x} y={141} fontSize={mm >= 100 ? 5.6 : 6.4} fontWeight={700} fontStyle="italic" textAnchor="middle" fill={AMARELO} fontFamily={FONTE}>
        {mm}
      </text>,
      <rect key={`t${mm}`} x={r2(x - 0.6)} y={143} width={1.4} height={7} fill={AMARELO} />,
    );
    if (mm < 300)
      for (let k = 1; k < 10; k += 1) {
        const xm = r2(x + k * PX_MM);
        marcas.push(<rect key={`mm${mm}-${k}`} x={r2(xm - 0.3)} y={k === 5 ? 145.5 : 147.5} width={0.6} height={k === 5 ? 4.5 : 2.5} fill={AMARELO} opacity={0.75} />);
      }
  }
  for (let n = 0; n <= 11; n++) {
    const x = r2(60 + n * 25.4 * PX_MM);
    marcas.push(
      <rect key={`i${n}`} x={x} y={150} width={2.2} height={7.5} fill="#151517" />,
      <text key={`in${n}`} x={r2(x - 1.5)} y={158} fontSize={6.2} fontWeight={700} fontStyle="italic" textAnchor="end" fill="#151517" fontFamily={FONTE}>
        {n}
      </text>,
    );
  }
  return (
    <g>
      <path d="M 726 134 H 778 Q 785 136 784 140 Q 783 144 777 142 H 726 Z" fill="url(#pq-aco)" {...PQ_TRACO} />
      <path d="M 37 50 L 45 53 L 49 66 L 60 101 L 37 101 Z" fill="url(#pq-bico)" {...PQ_TRACO} />
      <path d="M 37 66 L 47 66 L 52 95 L 37 95 Z" fill="#8b8d90" opacity={0.55} />
      <path d="M 14 160 L 60 160 L 60 297 L 48 292 L 37 278 L 14 182 Z" fill="url(#pq-bico)" {...PQ_TRACO} />
      <path d="M 44 262 L 60 262 L 60 289 L 48 285 Z" fill="#7b7d80" opacity={0.6} />
      <rect x={14} y={101} width={716} height={66} rx={2} fill="url(#pq-aco)" {...PQ_TRACO} />
      <rect x={15} y={120} width={698} height={40} fill="#1b1c1e" />
      <path d="M 15 150 H 600 C 618 150 630 128 645 121 L 649 121 L 649 123.5 C 634 131 622 160 604 160 H 15 Z" fill={AMARELO} />
      {marcas}
      <text x={626} y={140} fontSize={6.4} fontWeight={700} fontStyle="italic" fill={AMARELO} fontFamily={FONTE}>mm</text>
      <text x={588} y={158} fontSize={6.2} fontWeight={700} fontStyle="italic" fill="#151517" fontFamily={FONTE}>in</text>
      <text x={646} y={140} fontSize={10} fontWeight={700} fill={AMARELO} fontFamily={FONTE} letterSpacing={-0.2}>ABSOLUTE AOS</text>
      <rect x={646} y={142.5} width={62} height={0.8} fill={AMARELO} />
      <text x={646} y={152.5} fontSize={7} fontWeight={700} fill={AMARELO} fontFamily={FONTE} letterSpacing={0.9}>DIGIMATIC</text>
      <rect x={713} y={120} width={17} height={40} fill="url(#pq-aco)" {...PQ_TRACO} />
      <circle cx={721.5} cy={128} r={3} fill="#9fa1a4" {...PQ_TRACO} strokeWidth={0.9} />
      <circle cx={721.5} cy={152} r={3} fill="#9fa1a4" {...PQ_TRACO} strokeWidth={0.9} />
    </g>
  );
}

function PaquimetroCursor() {
  return (
    <g>
      <path d="M 93 50 L 99 52 L 102 101 L 118 101 L 118 117 L 75 117 L 75 90 Z" fill="url(#pq-bico)" {...PQ_TRACO} />
      <path d="M 118 178 L 163 178 L 136 278 L 124 297 L 118 297 Z" fill="url(#pq-bico)" {...PQ_TRACO} />
      <path d="M 118 262 L 133 262 L 128 285 L 118 291 Z" fill="#7b7d80" opacity={0.6} />
      <circle cx={328} cy={178} r={17} fill="url(#pq-roda)" {...PQ_TRACO} />
      <path d="M 316 167 L 340 189" stroke="rgba(255,255,255,.55)" strokeWidth={2} />
      <rect x={208} y={77} width={24} height={16} rx={4} fill="#2a2b2e" {...PQ_TRACO} />
      {Array.from({ length: 7 }, (_, i) => (
        <rect key={i} x={r2(211 + i * 2.9)} y={79} width={1.2} height={11} fill="#4a4c50" />
      ))}
      {Array.from({ length: 9 }, (_, i) => (
        <rect key={`r${i}`} x={256 + i * 5} y={88.5} width={3.2} height={5} rx={1} fill="#2a2b2e" {...PQ_TRACO} strokeWidth={0.8} />
      ))}
      <path d="M 256 196 Q 278 214 300 196" stroke="#141416" strokeWidth={7} strokeDasharray="2.2 1.6" fill="none" />
      <rect x={118} y={92} width={187} height={95} rx={8} fill="url(#pq-visor)" {...PQ_TRACO} />
      <rect x={121} y={95} width={181} height={3} rx={1.5} fill="rgba(255,255,255,.12)" />
      <rect x={127} y={108} width={121} height={57} rx={4} fill="#101113" />
      <rect x={136} y={117} width={102} height={37} rx={2.5} fill="url(#pq-lcd)" {...PQ_TRACO} strokeWidth={0.8} />
      <text className="x3-lcd" x={226} y={146} fontSize={25} fontWeight={700} fontStyle="italic" textAnchor="end" fill="#262a24" fontFamily="'JetBrains Mono', ui-monospace, monospace" letterSpacing={-0.5}>
        {formatarLeitura(leituraMm(PAQUIMETRO.aberto))}
      </text>
      <text x={229} y={146} fontSize={6.5} fontWeight={700} fill="#262a24" fontFamily={FONTE}>mm</text>
      <rect x={160} y={99} width={13} height={6} rx={3} fill="#dcdcdc" {...PQ_TRACO} strokeWidth={0.8} />
      <rect x={203} y={99} width={15} height={6} rx={3} fill="#3a3b3e" {...PQ_TRACO} strokeWidth={0.8} />
      <rect x={157} y={168} width={17} height={7} rx={3.5} fill="#3fb39a" {...PQ_TRACO} strokeWidth={0.8} />
      <rect x={202} y={168} width={17} height={7} rx={3.5} fill="#f0e08a" {...PQ_TRACO} strokeWidth={0.8} />
      <text x={277} y={122} fontSize={10.5} fontWeight={700} textAnchor="middle" fill="#ececec" fontFamily={FONTE}>Mitutoyo</text>
      <rect x={252} y={133} width={50} height={66} rx={7} fill="url(#pq-visor)" {...PQ_TRACO} />
      <rect x={255} y={136} width={44} height={2} rx={1} fill="rgba(255,255,255,.12)" />
    </g>
  );
}

function Paquimetro() {
  return (
    <svg className="xp-svg" viewBox="0 0 1920 1080">
      <defs>
        <radialGradient id="x3-contato" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#fff" />
          <stop offset="0.25" stopColor="rgba(255,120,120,.9)" />
          <stop offset="1" stopColor="rgba(236,28,36,0)" />
        </radialGradient>
        <linearGradient id="pq-aco" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ececec" />
          <stop offset="0.45" stopColor="#c4c4c4" />
          <stop offset="1" stopColor="#8f9093" />
        </linearGradient>
        <linearGradient id="pq-bico" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#d9d9d9" />
          <stop offset="0.55" stopColor="#b4b5b7" />
          <stop offset="1" stopColor="#929396" />
        </linearGradient>
        <linearGradient id="pq-visor" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#38393d" />
          <stop offset="1" stopColor="#1c1d20" />
        </linearGradient>
        <linearGradient id="pq-lcd" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#d3d7c9" />
          <stop offset="1" stopColor="#b6bbac" />
        </linearGradient>
        <linearGradient id="pq-roda" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f0f0f0" />
          <stop offset="0.5" stopColor="#b9babc" />
          <stop offset="1" stopColor="#8a8b8e" />
        </linearGradient>
      </defs>
      <g transform="translate(0 20) rotate(-4 980 556)">
        <ellipse cx={980} cy={880} rx={860} ry={34} fill="rgba(0,0,0,.6)" />
        <image className="x3-peca" href={buchaImg} x={FACE_FIXA} y={r2(CENTRO_Y - BUCHA_H / 2)} width={BUCHA_W} height={BUCHA_H} />
        <g transform={`translate(${PQ_X} ${PQ_Y}) scale(${PQ_K})`}>
          <PaquimetroFixo />
          <g className="x3-cursor">
            <PaquimetroCursor />
          </g>
        </g>
        <circle className="x3-brilho" cx={FACE_FIXA} cy={CENTRO_Y} r={40} fill="url(#x3-contato)" opacity={0} />
        <circle className="x3-brilho" cx={r2(FACE_FIXA + BUCHA_W)} cy={CENTRO_Y} r={40} fill="url(#x3-contato)" opacity={0} />
      </g>
    </svg>
  );
}

function DesenhoTecnico() {
  const s = { stroke: "rgba(243,242,238,.8)", strokeWidth: 1.6, fill: "none" } as const;
  return (
    <div className="xp-abs x3-desenho" style={{ left: 1290, top: 620, width: 540, height: 360 }}>
      <svg viewBox="0 0 540 360" width={540} height={360} style={{ overflow: "visible" }}>
        <path className="x3-traco" pathLength={1} d="M 0.5 0.5 H 539.5 V 359.5 H 0.5 Z" stroke="rgba(243,242,238,.25)" fill="none" />
        <path className="x3-traco" pathLength={1} d="M 340 359.5 V 312 H 539.5 M 340 336 H 539.5" stroke="rgba(243,242,238,.25)" fill="none" />
        {/* Vista da peça */}
        <path className="x3-traco" pathLength={1} d="M 90 132 H 112 V 268 H 90 Z M 278 132 H 300 V 268 H 278 Z" {...s} />
        <path className="x3-traco" pathLength={1} d="M 112 150 L 278 160 L 278 240 L 112 250 Z" {...s} />
        <path className="x3-traco" pathLength={1} d="M 90 186 H 300 M 90 214 H 300" stroke="rgba(243,242,238,.45)" strokeWidth={1} strokeDasharray="6 4" fill="none" />
        <path className="x3-traco" pathLength={1} d="M 60 200 H 330" stroke="rgba(236,28,36,.8)" strokeWidth={1.2} strokeDasharray="18 5 3 5" fill="none" />
        {/* Hachura do corte parcial */}
        {Array.from({ length: 7 }, (_, i) => (
          <path key={i} className="x3-traco" pathLength={1} d={`M ${92 + i * 3} 268 L ${100 + i * 1.6} 258`} stroke="rgba(243,242,238,.4)" strokeWidth={1} fill="none" />
        ))}
        {/* Cota (sem valor numérico) */}
        <g className="x3-cota">
          <path className="x3-traco" pathLength={1} d="M 90 140 V 92 M 300 150 V 92" stroke="rgba(243,242,238,.5)" strokeWidth={1} fill="none" />
          <path className="x3-traco" pathLength={1} d="M 92 104 H 298" stroke="#ec1c24" strokeWidth={1.6} fill="none" />
          <path d="M 92 104 l 12 -5 v 10 z M 298 104 l -12 -5 v 10 z" fill="#ec1c24" className="x3-seta" opacity={0} />
          <g className="x3-rotulo" opacity={0}>
            <rect x={172} y={74} width={44} height={22} fill="#050506" stroke="#ec1c24" />
            <text x={194} y={90} textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize={13} fill="#f3f2ee">A</text>
          </g>
        </g>
        <g fontFamily="JetBrains Mono, monospace" fontSize={10} letterSpacing={2.5} fill="rgba(243,242,238,.55)" className="x3-legenda" opacity={0}>
          <text x={352} y={329}>DESENHO TÉCNICO</text>
          <text x={352} y={352}>ILUSTRATIVO</text>
          <text x={14} y={24}>VISTA LATERAL</text>
        </g>
      </svg>
    </div>
  );
}

export function CenaPrecisao() {
  const c = C.precisao;
  return (
    <section className="xp-cena" data-cena="precisao">
      <div
        className="xp-sangria"
        style={{
          background:
            "radial-gradient(ellipse 45% 40% at 50% 55%, rgba(255,236,220,.13), transparent 70%), repeating-linear-gradient(90deg, rgba(255,255,255,.018) 0 2px, transparent 2px 5px), linear-gradient(180deg, #0a0a0c, #121316 55%, #070708)",
        }}
      />
      <div className="xp-cam x3-cam" style={{ transformOrigin: "360px 740px" }}>
        <Paquimetro />
        <DesenhoTecnico />
      </div>
      {c.fotos[0] && (
        <div className="xp-abs x3-plano" style={{ inset: 0, opacity: 0 }}>
          <Foto m={c.fotos[0]} className="xp-foto x3-foto" />
          <div className="xp-abs" style={{ inset: 0, background: "linear-gradient(0deg, rgba(0,0,0,.85), rgba(0,0,0,.1) 55%)" }} />
        </div>
      )}
      <div className="xp-abs" style={{ inset: 0, background: "linear-gradient(180deg, rgba(3,3,4,.9) 0%, rgba(3,3,4,.4) 24%, transparent 36%)" }} />
      <div className="xp-abs x3-kicker" style={{ left: 150, top: 96 }}>
        <L className="xp-kicker">{numeroDo("precisao")} — {c.rotulo}</L>
      </div>
      <h2 className="xp-abs xp-h x3-tit" style={{ left: 144, top: 150, whiteSpace: "nowrap" }}>
        <L style={{ fontSize: 66 }}>{c.titulo[0]}</L>
        <L className="xp-serif xp-red" style={{ fontSize: 96 }}>{c.titulo[1].toLowerCase()}</L>
      </h2>
      <div className="xp-abs x3-frase" style={{ left: 560, top: 872 }}>
        <L className="xp-h2" style={{ fontSize: 40 }}>{c.frase}</L>
      </div>
      <div className="xp-abs x3-texto" style={{ left: 560, top: 930, width: 700 }}>
        <L className="xp-p" style={{ fontSize: 24 }}>{c.texto}</L>
      </div>
    </section>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// CENA 04 — INTELIGÊNCIA: travelling lateral por quatro momentos do trabalho
// ─────────────────────────────────────────────────────────────────────────────
/** Planilha (Excel) sendo trabalhada pelos analistas — valores desfocados, sem dados inventados. */
function MonitorExcel() {
  const cols = ["Data", "Fornecedor", "SKU", "Qtd.", "Inspetor", "Status", "Obs."];
  return (
    <div className="xp-abs" style={{ inset: 0, background: "#f3f3f3", fontFamily: "Segoe UI, Arial, sans-serif", color: "#1f1f1f" }}>
      <div style={{ height: 34, background: "#1f6e43", color: "#fff", display: "flex", alignItems: "center", gap: 14, padding: "0 14px", fontSize: 13 }}>
        <b style={{ background: "#fff", color: "#1f6e43", borderRadius: 4, padding: "1px 6px", fontSize: 12 }}>X</b>
        <span>Controle de Inspeções — Qualidade.xlsx</span>
      </div>
      <div style={{ display: "flex", gap: 18, padding: "6px 14px", fontSize: 12, background: "#fff", borderBottom: "1px solid #ddd" }}>
        {["Arquivo", "Página Inicial", "Inserir", "Fórmulas", "Dados", "Revisão"].map((a, i) => (
          <span key={a} style={{ color: i === 3 ? "#1f6e43" : "#444", fontWeight: i === 3 ? 700 : 400, borderBottom: i === 3 ? "2px solid #1f6e43" : undefined }}>{a}</span>
        ))}
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "6px 10px", background: "#fff", borderBottom: "1px solid #ddd", fontSize: 13 }}>
        <span style={{ border: "1px solid #ccc", padding: "1px 10px", fontSize: 12 }}>G3</span>
        <i style={{ color: "#777", fontStyle: "normal" }}>fx</i>
        <span className="x4-xl-formula" style={{ fontFamily: "Consolas, monospace", whiteSpace: "nowrap", overflow: "hidden", display: "inline-block", maxWidth: 520 }}>
          =CONT.SES(F:F;&quot;Aprovado&quot;;B:B;B3)
        </span>
      </div>
      <div style={{ position: "relative", display: "grid", gridTemplateColumns: `34px repeat(${cols.length}, 1fr) 210px`, fontSize: 12 }}>
        <div style={{ background: "#e9e9e9", borderRight: "1px solid #d4d4d4", borderBottom: "1px solid #d4d4d4", height: 22 }} />
        {[...cols, ""].map((_, i) => (
          <div key={i} style={{ background: "#e9e9e9", borderRight: "1px solid #d4d4d4", borderBottom: "1px solid #d4d4d4", textAlign: "center", color: "#555", height: 22, lineHeight: "22px" }}>
            {String.fromCharCode(65 + i)}
          </div>
        ))}
        {Array.from({ length: 15 }, (_, r) => (
          <div key={r} className={r === 0 ? undefined : "x4-xl-linha"} style={{ display: "contents" }}>
            <div style={{ background: "#e9e9e9", borderRight: "1px solid #d4d4d4", borderBottom: "1px solid #e2e2e2", textAlign: "center", color: "#555", height: 24, lineHeight: "24px" }}>{r + 1}</div>
            {cols.map((col, ci) => (
              <div key={col} style={{ background: r === 0 ? "#dbe9df" : "#fff", borderRight: "1px solid #e2e2e2", borderBottom: "1px solid #e2e2e2", height: 24, padding: "0 6px", display: "flex", alignItems: "center", fontWeight: r === 0 ? 700 : 400 }}>
                {r === 0 ? (
                  col
                ) : col === "Status" ? (
                  <span style={{ width: 46, height: 10, borderRadius: 3, background: r % 7 === 3 ? "#e8a3a3" : r % 5 === 2 ? "#f1d38c" : "#a9d8b6" }} />
                ) : (
                  <span style={{ width: `${40 + ((r * 7 + ci * 13) % 45)}%`, height: 7, borderRadius: 2, background: "#c9c9c9", filter: "blur(.6px)" }} />
                )}
              </div>
            ))}
            <div style={{ background: "#fff", borderBottom: "1px solid #f0f0f0" }} />
          </div>
        ))}
        <div className="x4-xl-cursor" style={{ position: "absolute", left: 34, top: 22 + 24 * 2, width: `calc((100% - 244px) / ${cols.length})`, height: 24, border: "2px solid #1f6e43", boxShadow: "0 0 0 1px #fff inset", pointerEvents: "none" }} />
        <div className="x4-xl-grafico" style={{ position: "absolute", right: 12, top: 40, width: 186, height: 200, background: "#fff", border: "1px solid #ccc", boxShadow: "0 6px 16px rgba(0,0,0,.12)", padding: 10 }}>
          <div style={{ fontSize: 10, fontWeight: 700, color: "#333" }}>Aprovados × Reprovados</div>
          <div style={{ display: "flex", alignItems: "flex-end", gap: 8, height: 150, marginTop: 10, borderBottom: "1px solid #bbb" }}>
            {[70, 22, 82, 14, 64, 26].map((h, i) => (
              <span key={i} className="x4-xl-barra" style={{ flex: 1, height: `${h}%`, background: i % 2 ? "#d9534f" : "#1f6e43", transformOrigin: "bottom" }} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

const KPIS_UI = [
  { r: "IDF GLOBAL", c: "#22c55e" },
  { r: "PPM", c: "#a78bfa" },
  { r: "INSPEÇÕES", c: "#e5e7eb" },
  { r: "APROVADOS", c: "#22c55e" },
  { r: "CONDICIONAIS", c: "#f59e0b" },
  { r: "REPROVADOS", c: "#ef4444" },
];

function MonitorCommandCenter() {
  const oficiais = EXPERIENCIA.indicadores;
  return (
    <div className="xp-ui">
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div>
          <span className="xp-ui-chip">QUALIHUB · QUALITY INTELLIGENCE PLATFORM</span>
          <div className="xp-ui-tit">QUALITY COMMAND CENTER</div>
        </div>
        <svg viewBox="0 0 80 80" width={76} height={76} className="x4-gauge">
          <circle cx={40} cy={40} r={30} fill="none" stroke="rgba(255,255,255,.1)" strokeWidth={7} strokeDasharray="126 189" transform="rotate(150 40 40)" strokeLinecap="round" />
          <circle className="x4-gauge-arco" cx={40} cy={40} r={30} fill="none" stroke="#22c55e" strokeWidth={7} strokeDasharray="120 189" transform="rotate(150 40 40)" strokeLinecap="round" />
        </svg>
      </div>
      <div style={{ fontSize: 12, color: "rgba(255,255,255,.55)", marginTop: 2 }}>Central de Inteligência da Qualidade</div>
      <div className="xp-ui-kpis">
        {KPIS_UI.map((k, i) => {
          const of = oficiais.find((o) => o.rotulo.toUpperCase() === k.r);
          return (
            <div key={k.r} className="xp-ui-kpi x4-kpi" style={{ "--c": k.c } as CSSProperties}>
              <small>{k.r}</small>
              {of ? <b>{of.valor}</b> : <i style={{ width: `${56 + ((i * 17) % 30)}%` }} />}
            </div>
          );
        })}
      </div>
      <div className="xp-ui-grafico">
        {[62, 48, 74, 80, 36, 70, 58, 44, 40, 28, 52, 66].map((h, i) => (
          <span key={i} className="x4-barra" style={{ height: `${h}%` }} />
        ))}
      </div>
      <div className="xp-ui-linhas">
        {[46, 38, 52].map((w, i) => (
          <div key={i} className="x4-linha" style={{ "--w": `${w}%` } as CSSProperties} />
        ))}
      </div>
    </div>
  );
}

function Silhueta({ x, y, escala = 1, espelho = false, cls }: { x: number; y: number; escala?: number; espelho?: boolean; cls?: string }) {
  return (
    <g className={cls} transform={`translate(${x} ${y}) scale(${espelho ? -escala : escala} ${escala})`}>
      <path
        d="M 0 0 C 54 0, 92 40, 92 102 C 92 148, 74 178, 60 196 C 140 214, 228 250, 262 330 L 290 520 L -290 520 L -262 330 C -228 250, -140 214, -60 196 C -74 178, -92 148, -92 102 C -92 40, -54 0, 0 0 Z"
        fill="#030304"
      />
      <path
        d="M 0 0 C 54 0, 92 40, 92 102 C 92 148, 74 178, 60 196 C 140 214, 228 250, 262 330 L 290 520"
        fill="none"
        stroke="rgba(170,195,255,.55)"
        strokeWidth={3}
      />
    </g>
  );
}

function Legenda({ n, rotulo, titulo, texto, left, top, width = 620 }: { n: string; rotulo: string; titulo: string; texto: string; left: number; top: number; width?: number }) {
  return (
    <div className="xp-abs x4-legenda" style={{ left, top, width }}>
      <L className="xp-mono" style={{ fontSize: 13, color: "var(--xp-red)" }}>
        {n} · {rotulo}
      </L>
      <L className="xp-h2" style={{ fontSize: 46, marginTop: 18, lineHeight: 1.08, fontWeight: 400 }}>
        {titulo}
      </L>
      <L className="xp-p" style={{ fontSize: 22, marginTop: 18 }}>{texto}</L>
    </div>
  );
}

const ETAPAS = ["Registro", "Contenção", "Causa raiz", "Ação corretiva", "Eficácia"];

export function CenaInteligencia() {
  const c = C.inteligencia;
  const m = c.momentos;
  return (
    <section className="xp-cena" data-cena="inteligencia">
      <div className="xp-sangria" style={{ background: "radial-gradient(ellipse 60% 50% at 60% 40%, #10131a, #050506 70%)" }} />
      <div className="xp-cam x4-cam" style={{ transformOrigin: "960px 540px" }}>
        <div className="xp-abs x4-trilho" style={{ left: 0, top: 0, width: 9600, height: 1080 }}>
          {/* Momento 1 — Planilhas (Excel) */}
          <div className="xp-abs" style={{ left: 0, top: 0, width: 1920, height: 1080, perspective: 1800 }}>
            <div className="xp-abs" style={{ left: 640, top: 820, width: 1400, height: 400, background: "radial-gradient(ellipse at 50% 0%, rgba(80,200,120,.12), transparent 70%)" }} />
            <div className="xp-tela x4-excel" style={{ left: 860, top: 150, width: 960, height: 600, transform: "rotateY(-17deg) rotateX(3deg)", transformOrigin: "100% 50%" }}>
              <MonitorExcel />
            </div>
            <div className="xp-abs" style={{ left: 1290, top: 760, width: 110, height: 90, background: "linear-gradient(90deg,#0c0d0f,#2a2b2f,#0c0d0f)" }} />
            <div className="xp-abs" style={{ left: 1170, top: 840, width: 360, height: 16, borderRadius: 4, background: "#16171a" }} />
            <div className="xp-abs" style={{ left: 980, top: 930, width: 620, height: 40, borderRadius: 8, background: "#0b0b0d", boxShadow: "0 -2px 0 rgba(120,220,150,.2)" }} />
            <svg className="xp-svg" viewBox="0 0 1920 1080">
              <Silhueta x={830} y={590} escala={0.95} />
            </svg>
          </div>
          {/* Momento 2 — Gestão da Qualidade (QualiHub) */}
          <div className="xp-abs" style={{ left: 1920, top: 0, width: 1920, height: 1080, perspective: 1800 }}>
            <div className="xp-abs" style={{ left: 640, top: 820, width: 1400, height: 400, background: "radial-gradient(ellipse at 50% 0%, rgba(120,150,255,.12), transparent 70%)" }} />
            <div className="xp-tela x4-tela" style={{ left: 860, top: 150, width: 960, height: 600, transform: "rotateY(-17deg) rotateX(3deg)", transformOrigin: "100% 50%" }}>
              <MonitorCommandCenter />
            </div>
            <div className="xp-abs" style={{ left: 1290, top: 760, width: 110, height: 90, background: "linear-gradient(90deg,#0c0d0f,#2a2b2f,#0c0d0f)" }} />
            <div className="xp-abs" style={{ left: 1170, top: 840, width: 360, height: 16, borderRadius: 4, background: "#16171a" }} />
            <div className="xp-abs" style={{ left: 980, top: 930, width: 620, height: 40, borderRadius: 8, background: "#0b0b0d", boxShadow: "0 -2px 0 rgba(160,185,255,.18)" }} />
            <svg className="xp-svg" viewBox="0 0 1920 1080">
              <Silhueta x={830} y={590} escala={0.95} cls="x4-pessoa" />
            </svg>
          </div>
          {/* Momento 2 — Não conformidades */}
          <div className="xp-abs" style={{ left: 3840, top: 0, width: 1920, height: 1080 }}>
            <div className="xp-abs" style={{ left: 640, top: 0, width: 1300, height: 1000, background: "radial-gradient(ellipse 50% 50% at 50% 50%, rgba(255,226,190,.16), transparent 70%)" }} />
            {[
              { l: 960, t: 150, r: -9, o: 0.5 },
              { l: 1110, t: 130, r: 5, o: 0.7 },
              { l: 1040, t: 170, r: -2, o: 1 },
            ].map((f, i) => (
              <div
                key={i}
                className="xp-abs x4-folha"
                style={{
                  left: f.l,
                  top: f.t,
                  width: 470,
                  height: 620,
                  transform: `rotate(${f.r}deg)`,
                  background: `linear-gradient(160deg, rgba(236,232,224,${0.95 * f.o}), rgba(196,190,180,${0.9 * f.o}))`,
                  boxShadow: "0 40px 80px rgba(0,0,0,.6)",
                  padding: 36,
                }}
              >
                {i === 2 && (
                  <>
                    <div style={{ fontFamily: "var(--xp-mono)", fontSize: 11, letterSpacing: "0.22em", color: "#1b1b1d", fontWeight: 600 }}>
                      RELATÓRIO DE NÃO CONFORMIDADE
                    </div>
                    <div style={{ height: 3, width: 70, background: "#ec1c24", marginTop: 12 }} />
                    {[86, 64, 92, 40, 78, 88, 52, 70, 60, 84, 46].map((w, k) => (
                      <div key={k} style={{ height: 8, width: `${w}%`, background: "rgba(20,20,22,.22)", borderRadius: 2, marginTop: k % 4 === 0 ? 30 : 14, filter: "blur(.6px)" }} />
                    ))}
                    <div className="x4-carimbo" style={{ position: "absolute", right: 36, bottom: 40, border: "3px solid #c8141b", color: "#c8141b", fontFamily: "var(--xp-mono)", fontWeight: 700, fontSize: 14, letterSpacing: "0.2em", padding: "8px 14px", transform: "rotate(-8deg)" }}>
                      EM TRATATIVA
                    </div>
                  </>
                )}
              </div>
            ))}
            <div className="xp-abs" style={{ left: 150, top: 880, width: 1320 }}>
              <svg viewBox="0 0 1320 120" width={1320} height={120} style={{ overflow: "visible" }}>
                <line x1={40} y1={40} x2={1280} y2={40} stroke="rgba(243,242,238,.18)" strokeWidth={2} />
                <line className="x4-fluxo" x1={40} y1={40} x2={1280} y2={40} stroke="#ec1c24" strokeWidth={3} pathLength={1} strokeDasharray="1" strokeDashoffset="1" />
                {ETAPAS.map((e, i) => (
                  <g key={e} transform={`translate(${40 + i * 310} 40)`} className="x4-etapa">
                    <circle r={12} fill="#050506" stroke="rgba(243,242,238,.5)" strokeWidth={2} />
                    <circle r={6} fill="#ec1c24" className="x4-etapa-ok" opacity={0} />
                    <text y={46} textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize={13} letterSpacing={3} fill="rgba(243,242,238,.75)">
                      {e.toUpperCase()}
                    </text>
                  </g>
                ))}
              </svg>
            </div>
          </div>
          {/* Momento 3 — Fornecedores */}
          <div className="xp-abs" style={{ left: 5760, top: 0, width: 1920, height: 1080, perspective: 1600 }}>
            <div className="xp-tela" style={{ left: 1060, top: 150, width: 780, height: 500, transform: "rotateY(-12deg)", transformOrigin: "100% 50%" }}>
              <div className="xp-abs" style={{ inset: 0, background: "#0b0c0f", padding: 34 }}>
                <div className="xp-mono" style={{ fontSize: 11, color: "rgba(255,255,255,.55)" }}>ESPECIFICAÇÃO TÉCNICA</div>
                <svg viewBox="0 0 820 440" width="100%" height="90%" style={{ marginTop: 14 }}>
                  <rect x={1} y={1} width={818} height={438} fill="none" stroke="rgba(255,255,255,.18)" />
                  <circle cx={260} cy={220} r={150} fill="none" stroke="rgba(255,255,255,.7)" strokeWidth={1.5} />
                  <circle cx={260} cy={220} r={70} fill="none" stroke="rgba(255,255,255,.7)" strokeWidth={1.5} />
                  {[0, 60, 120, 180, 240, 300].map((a) => (
                    <circle key={a} cx={r2(260 + 110 * Math.cos((a * Math.PI) / 180))} cy={r2(220 + 110 * Math.sin((a * Math.PI) / 180))} r={12} fill="none" stroke="rgba(255,255,255,.6)" />
                  ))}
                  <path d="M 90 220 H 430 M 260 50 V 390" stroke="rgba(236,28,36,.8)" strokeDasharray="14 5 3 5" />
                  <rect x={520} y={60} width={250} height={320} fill="none" stroke="rgba(255,255,255,.15)" />
                  {[0, 1, 2, 3, 4, 5, 6].map((k) => (
                    <rect key={k} x={540} y={84 + k * 40} width={150 + ((k * 37) % 60)} height={8} fill="rgba(255,255,255,.2)" />
                  ))}
                </svg>
              </div>
            </div>
            <div className="xp-abs x4-celular" style={{ left: 700, top: 210, width: 600, height: 640, borderRadius: 18, background: "linear-gradient(180deg, #15161a, #0d0d10)", boxShadow: "0 0 0 1px rgba(255,255,255,.08), 0 50px 120px rgba(0,0,0,.85)", transform: "rotate(-3deg)", overflow: "hidden" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "16px 22px", borderBottom: "1px solid rgba(255,255,255,.07)" }}>
                {["#ff5f57", "#febc2e", "#28c840"].map((c) => (
                  <span key={c} style={{ width: 10, height: 10, borderRadius: "50%", background: c, opacity: 0.55 }} />
                ))}
                <span className="xp-mono" style={{ marginLeft: 14, fontSize: 10, color: "rgba(255,255,255,.5)" }}>E-MAIL CORPORATIVO</span>
              </div>
              <div style={{ padding: "22px 26px 0" }}>
                <div className="xp-mono" style={{ fontSize: 9.5, color: "#ff5a5f" }}>FORNECEDOR · ESPECIFICAÇÃO TÉCNICA</div>
                <div style={{ fontFamily: "var(--xp-display)", fontWeight: 700, fontSize: 24, marginTop: 10, letterSpacing: "0.01em" }}>RE: Revisão de especificação</div>
              </div>
              <div style={{ padding: "18px 26px", display: "grid", gap: 14 }}>
                {[
                  { de: "Qualidade · Fras-le Mobility", lado: "q", linhas: [92, 78, 64] },
                  { de: "Fornecedor", lado: "f", linhas: [86, 70] },
                  { de: "Qualidade · Fras-le Mobility", lado: "q", linhas: [80, 58], anexo: true },
                ].map((m, k) => (
                  <div key={k} className="x4-msg" style={{ borderRadius: 12, padding: "14px 16px", background: m.lado === "q" ? "rgba(236,28,36,.08)" : "rgba(255,255,255,.04)", border: `1px solid ${m.lado === "q" ? "rgba(236,28,36,.28)" : "rgba(255,255,255,.08)"}`, marginLeft: m.lado === "f" ? 34 : 0, marginRight: m.lado === "q" ? 34 : 0 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <span style={{ width: 22, height: 22, borderRadius: "50%", background: m.lado === "q" ? "#ec1c24" : "#3a3c42" }} />
                      <span style={{ fontSize: 12, fontWeight: 600, color: "rgba(255,255,255,.85)" }}>{m.de}</span>
                    </div>
                    {m.linhas.map((w, n) => (
                      <div key={n} style={{ height: 7, width: `${w}%`, marginTop: n ? 8 : 12, borderRadius: 3, background: "rgba(255,255,255,.2)", filter: "blur(.6px)" }} />
                    ))}
                    {m.anexo && (
                      <div style={{ display: "inline-flex", alignItems: "center", gap: 10, marginTop: 14, padding: "8px 12px", borderRadius: 8, border: "1px solid rgba(255,255,255,.12)", background: "rgba(0,0,0,.3)" }}>
                        <span style={{ fontFamily: "var(--xp-mono)", fontSize: 9, fontWeight: 700, color: "#fff", background: "#ec1c24", borderRadius: 3, padding: "3px 5px" }}>PDF</span>
                        <span className="xp-mono" style={{ fontSize: 9.5, color: "rgba(255,255,255,.7)" }}>DESENHO-TECNICO.PDF</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
              <div className="x4-enviado xp-mono" style={{ position: "absolute", right: 24, bottom: 20, fontSize: 10, color: "rgba(255,255,255,.6)", display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ width: 8, height: 8, borderRadius: "50%", background: "#22c55e" }} /> ENVIADO
              </div>
            </div>
          </div>
          {/* Momento 4 — Gestão */}
          <div className="xp-abs" style={{ left: 7680, top: 0, width: 1920, height: 1080 }}>
            <svg className="xp-svg" viewBox="0 0 1920 1080">
              <defs>
                <radialGradient id="x4-mesa" cx="0.5" cy="0.4" r="0.6">
                  <stop offset="0" stopColor="#1e2026" />
                  <stop offset="1" stopColor="#0b0b0d" />
                </radialGradient>
                <radialGradient id="x4-cab" cx="0.4" cy="0.35" r="0.7">
                  <stop offset="0" stopColor="#2b2d33" />
                  <stop offset="1" stopColor="#050506" />
                </radialGradient>
                <radialGradient id="x4-no" cx="0.5" cy="0.5" r="0.5">
                  <stop offset="0" stopColor="rgba(236,28,36,.9)" />
                  <stop offset="1" stopColor="rgba(236,28,36,0)" />
                </radialGradient>
              </defs>
              <ellipse cx={1330} cy={540} rx={420} ry={250} fill="url(#x4-mesa)" stroke="rgba(255,255,255,.08)" strokeWidth={2} />
              {Array.from({ length: 8 }, (_, i) => {
                const a = (i / 8) * Math.PI * 2 + 0.2;
                const x = r2(1330 + 510 * Math.cos(a));
                const y = r2(540 + 330 * Math.sin(a));
                return (
                  <g key={i} className="x4-pessoa-mesa">
                    <line className="x4-conexao" x1={x} y1={y} x2={1330} y2={540} stroke="rgba(243,242,238,.35)" strokeWidth={1.2} pathLength={1} strokeDasharray="1" strokeDashoffset="1" />
                    <ellipse cx={x} cy={y} rx={66} ry={58} fill="url(#x4-cab)" stroke="rgba(170,195,255,.25)" />
                  </g>
                );
              })}
              <circle className="x4-decisao" cx={1330} cy={540} r={130} fill="url(#x4-no)" opacity={0} />
              <circle cx={1330} cy={540} r={9} fill="#f3f2ee" />
            </svg>
          </div>
        </div>
        {/* Bokeh em primeiro plano (paralaxe) */}
        <div className="xp-abs x4-bokeh" style={{ left: 0, top: 0, width: 14000, height: 1080, pointerEvents: "none" }}>
          {Array.from({ length: 26 }, (_, i) => {
            const s = 80 + ((i * 53) % 160);
            return (
              <span
                key={i}
                style={{
                  position: "absolute",
                  left: (i * 539) % 14000,
                  top: (i * 211) % 1000,
                  width: s,
                  height: s,
                  borderRadius: "50%",
                  background: `radial-gradient(circle, ${i % 5 === 0 ? "rgba(236,28,36,.22)" : "rgba(200,215,255,.09)"}, transparent 68%)`,
                }}
              />
            );
          })}
        </div>
      </div>
      <div className="xp-abs" style={{ inset: 0, background: "linear-gradient(90deg, rgba(3,3,4,.88), rgba(3,3,4,.2) 42%, transparent 60%)" }} />
      <div className="xp-abs x4-kicker" style={{ left: 150, top: 150 }}>
        <L className="xp-kicker">{numeroDo("inteligencia")} — {c.rotulo}</L>
      </div>
      <h2 className="xp-abs xp-h x4-tit" style={{ left: 144, top: 250, width: 760 }}>
        <L style={{ fontSize: 70, lineHeight: 0.95 }}>{c.titulo[0]}</L>
        <L className="xp-serif" style={{ fontSize: 100, marginTop: 10 }}>{c.titulo[1]}</L>
      </h2>
      {m.map((mo, i) => (
        <div key={mo.rotulo} className={`x4-mom x4-mom-${i}`}>
          <Legenda n={`0${i + 1}`} rotulo={mo.rotulo} titulo={mo.titulo} texto={mo.texto} left={150} top={300} width={600} />
        </div>
      ))}
    </section>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// CENA 05 — AS PESSOAS: a revelação do time
// ─────────────────────────────────────────────────────────────────────────────
export function CenaPessoas({ time }: { time: Integrante[] }) {
  const c = C.pessoas;
  const foto = c.fotoTime;
  const lista = time.slice(0, 16);
  const cols = Math.min(8, Math.max(4, Math.ceil(lista.length / 2)));
  const linhas = Math.ceil(lista.length / cols);
  const gap = 16;
  const w = Math.min(230, (1680 - gap * (cols - 1)) / cols);
  const h = w * 1.3;
  const larg = cols * w + (cols - 1) * gap;
  const alt = linhas * h + (linhas - 1) * gap;
  const x0 = (1920 - larg) / 2;
  const y0 = (1080 - alt) / 2 - 30;
  return (
    <section className="xp-cena" data-cena="pessoas">
      <div className="xp-sangria" style={{ background: "radial-gradient(ellipse 60% 55% at 50% 45%, #2a0507 0%, #0d0203 55%, #040101 100%)" }} />
      <div className="xp-abs x5-glow" style={{ left: 260, top: 40, width: 1400, height: 1000, borderRadius: "50%", background: "radial-gradient(circle, rgba(236,28,36,.45), rgba(236,28,36,.08) 45%, transparent 70%)", opacity: 0 }} />
      <div className="xp-abs x5-raios" style={{ inset: -200, background: "repeating-conic-gradient(from 0deg at 50% 50%, rgba(255,255,255,.045) 0deg 3deg, transparent 3deg 14deg)", opacity: 0 }} />
      <div className="xp-cam x5-cam" style={{ transformOrigin: "960px 540px", perspective: 1100 }}>
        {foto ? (
          <div className="xp-abs x5-foto" style={{ inset: 0, opacity: 0 }}>
            <Foto m={foto} className="xp-foto-fundo" />
            <Foto m={foto} className="xp-foto" style={{ objectFit: "contain" }} />
          </div>
        ) : (
          <div className="xp-abs x5-mosaico" style={{ inset: 0 }}>
            {lista.map((p, i) => {
              const col = i % cols;
              const lin = Math.floor(i / cols);
              return (
                <div key={p.id} className="xp-retrato x5-retrato" style={{ left: x0 + col * (w + gap), top: y0 + 30 + lin * (h + gap), width: w, height: h, opacity: 0 }}>
                  {p.foto ? (
                    <>
                      <img src={p.foto} alt={p.nome} decoding="async" draggable={false} />
                      <img src={p.foto} alt="" aria-hidden decoding="async" draggable={false} className="xp-cor x5-cor" style={{ position: "absolute", inset: 0, opacity: 0 }} />
                    </>
                  ) : (
                    <div className="xp-iniciais">{p.nome.split(/\s+/).map((s) => s[0]).slice(0, 2).join("")}</div>
                  )}
                  <span className="xp-abs x5-borda" style={{ inset: 0, border: "3px solid #ec1c24", boxShadow: "0 0 40px rgba(236,28,36,.75), inset 0 0 30px rgba(236,28,36,.35)", opacity: 0, zIndex: 2 }} />
                  <span className="xp-abs" style={{ left: 0, bottom: 0, height: 4, width: "100%", background: "#ec1c24", zIndex: 3 }} />
                  <div className="xp-abs" style={{ inset: "auto 0 0 0", padding: "40px 14px 16px", background: "linear-gradient(0deg, rgba(0,0,0,.92), transparent)" }}>
                    <div style={{ fontFamily: "var(--xp-display)", fontWeight: 700, fontSize: 17, letterSpacing: "0.04em", textTransform: "uppercase" }}>{p.nome}</div>
                    <div className="xp-mono" style={{ fontSize: 8.5, marginTop: 6, letterSpacing: "0.14em", color: "rgba(243,242,238,.6)", lineHeight: 1.5 }}>{p.cargo}</div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
        <div className="xp-varredura x5-varre" style={{ left: -700, width: 600 }} />
      </div>
      <div className="xp-abs" style={{ inset: 0, background: "linear-gradient(0deg, rgba(0,0,0,.88) 0%, rgba(0,0,0,.2) 34%, transparent 50%)" }} />
      <div className="xp-abs x5-escuro" style={{ inset: -400, background: "radial-gradient(ellipse 50% 45% at 50% 50%, #6b0a10 0%, #250406 48%, #070102 100%)" }} />
      <div className="xp-abs x5-flash" style={{ inset: -400, background: "#ec1c24", opacity: 0 }} />
      <div className="xp-abs x5-contador" style={{ left: 0, right: 0, top: 250, textAlign: "center", opacity: 0 }}>
        <div className="xp-h x5-num" style={{ fontSize: 340, lineHeight: 0.85, color: "#f3f2ee", textShadow: "0 0 80px rgba(236,28,36,.8)" }}>
          {time.length}
        </div>
        <div className="xp-mono" style={{ fontSize: 26, letterSpacing: ".5em", marginTop: 26, color: "#ff8c90" }}>
          PESSOAS · UM TIME
        </div>
      </div>

      <h2 className="xp-abs xp-h x5-f1" style={{ left: 0, right: 0, top: 380, textAlign: "center" }}>
        <L style={{ fontSize: 96 }}>{c.frase1.split(" ").slice(0, 3).join(" ")}</L>
        <L className="xp-serif" style={{ fontSize: 132, marginTop: 10 }}>
          {c.frase1.split(" ").slice(3).join(" ")}
        </L>
      </h2>
      <h2 className="xp-abs xp-h x5-f2" style={{ left: 150, top: 864 }}>
        <L style={{ fontSize: 62 }}>{c.frase2[0]}</L>
        <L className="xp-serif xp-red" style={{ fontSize: 84, marginTop: 4 }}>{c.frase2[1]}</L>
      </h2>
      {foto && c.mostrarIntegrantes && time.length > 0 && (
        <div className="xp-abs x5-creditos" style={{ left: 0, right: 0, top: 1010, overflow: "hidden", opacity: 0 }}>
          <div className="x5-creditos-faixa" style={{ display: "flex", gap: 70, whiteSpace: "nowrap", width: "max-content" }}>
            {time.map((p) => (
              <span key={p.id} style={{ display: "inline-flex", gap: 14, alignItems: "baseline" }}>
                <b style={{ fontFamily: "var(--xp-display)", fontSize: 20, letterSpacing: "0.06em", textTransform: "uppercase" }}>{p.nome}</b>
                <span className="xp-mono" style={{ fontSize: 10, color: "rgba(243,242,238,.55)" }}>{p.cargo}</span>
              </span>
            ))}
          </div>
        </div>
      )}
      <div className="xp-abs x5-fim" style={{ inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center" }}>
        <h2 className="xp-h">
          <L style={{ fontSize: 58 }}>{c.encerramento[0]}</L>
          <L className="xp-serif xp-red" style={{ fontSize: 112, marginTop: 10 }}>{c.encerramento[1]}</L>
        </h2>
        <div className="x5-assina" style={{ marginTop: 90, display: "flex", flexDirection: "column", alignItems: "center", gap: 22, opacity: 0 }}>
          <img src={logoBranca} alt="Fras-le Mobility" style={{ height: 46, width: "auto" }} />
          <span className="xp-mono" style={{ fontSize: 12, color: "rgba(243,242,238,.55)" }}>{EXPERIENCIA.marca.assinatura}</span>
        </div>
      </div>
    </section>
  );
}

export function Cenas({ time }: { time: Integrante[] }) {
  return (
    <>
      <CenaAbertura />
      <CenaRecebimento />
      <CenaPrecisao />
      <CenaPerformance />
      <CenaLiberacao />
      <CenaInteligencia />
      <CenaPessoas time={time} />
    </>
  );
}
