// Coreografia da Experiência.
//
// As mesmas cenas (cenas.tsx) recebem duas direções diferentes:
//  • "explorar": uma linha do tempo em unidades de rolagem, ligada ao scroll
//    (ScrollTrigger com scrub). Quem rola é quem move a câmera — parou de rolar,
//    a cena congela no quadro correspondente (inclusive o amortecedor).
//  • "tv": uma linha do tempo em segundos, com ritmo de filme: tempo de entrada,
//    permanência, ações contínuas (máquina acelerando e desacelerando), faixas de
//    cinema, deixas de trilha sonora e transições planejadas.

import gsap from "gsap";
import { EXPERIENCIA, CAPITULOS, type CapituloId } from "@/lib/experiencia/conteudo";
import { PAQUIMETRO, leituraMm, formatarLeitura } from "./cenas";
import { estadoInicial, type EstadoVeiculo } from "./veiculo";

export type Modo = "explorar" | "tv";
export type Marco = { id: CapituloId; inicio: number; duracao: number };

type Q = (sel: string) => Element[];
type Ctx = {
  q: Q;
  tl: gsap.core.Timeline;
  modo: Modo;
  leve: boolean;
  reduzido: boolean;
  trilha?: (nivel: number) => void;
};

/** Unidades de rolagem de cada cena no modo explorar. */
const UNIDADES: Record<CapituloId, number> = {
  abertura: 12,
  performance: 22,
  precisao: 18,
  inteligencia: 26,
  pessoas: 24,
};

const linhas = (q: Q, sel: string) => q(`${sel} .xp-linha > span`);

function entra(c: Ctx, alvo: Element[], t: number, dur: number, stagger = 0.12) {
  if (!alvo.length) return;
  c.tl.to(alvo, { yPercent: 0, rotate: 0, duration: dur, ease: "expo.out", stagger }, t);
}
function sai(c: Ctx, alvo: Element[], t: number, dur: number, stagger = 0.06) {
  if (!alvo.length) return;
  c.tl.to(alvo, { yPercent: -165, duration: dur, ease: "power3.in", stagger }, t);
}
function aparece(c: Ctx, alvo: Element[] | Element | undefined, t: number, dur: number, vars: gsap.TweenVars = {}) {
  if (!alvo || (Array.isArray(alvo) && !alvo.length)) return;
  c.tl.to(alvo, { opacity: 1, duration: dur, ease: "power2.out", ...vars }, t);
}
function camera(c: Ctx, alvo: Element | undefined, t: number, dur: number, vars: gsap.TweenVars) {
  if (!alvo) return;
  if (c.reduzido) {
    c.tl.set(alvo, { ...vars, ease: undefined }, t + dur);
    return;
  }
  c.tl.to(alvo, { duration: dur, ease: "power2.inOut", ...vars }, t);
}

// ── Amortecedor: posição do conjunto móvel + traços do osciloscópio ─────────
function rigAmortecedor(q: Q) {
  const movel = q(".x2-movel")[0];
  const indic = q(".x2-indic")[0];
  const t1 = q(".x2-traco1")[0];
  const t2 = q(".x2-traco2")[0];
  if (!movel) return () => {};
  const setY = gsap.quickSetter(movel, "y", "px");
  const setI = indic ? gsap.quickSetter(indic, "y", "px") : () => {};
  const N = 90;
  const W = 440;
  const janela = 2.2;
  return (fase: number, amp: number) => {
    const s = Math.sin(fase * Math.PI * 2) * amp;
    // compressão = corpo sobe sobre a haste
    setY(-54 * s);
    setI(-54 * s * 0.9);
    if (!t1 || !t2) return;
    let d1 = "";
    let d2 = "";
    for (let i = 0; i < N; i++) {
      const u = i / (N - 1);
      const p = fase - (1 - u) * janela;
      const a = p < 0 ? 0 : amp;
      const sn = Math.sin(p * Math.PI * 2) * a;
      const cs = Math.cos(p * Math.PI * 2) * a;
      // força assimétrica (tração ≠ compressão), apenas ilustrativa — sem escala
      const f = cs > 0 ? Math.pow(cs, 0.7) * 0.95 : -Math.pow(-cs, 0.7) * 0.6;
      const x = (30 + u * W).toFixed(1);
      d1 += `${i ? "L" : "M"} ${x} ${(90 - sn * 42).toFixed(1)} `;
      d2 += `${i ? "L" : "M"} ${x} ${(165 - f * 36).toFixed(1)} `;
    }
    t1.setAttribute("d", d1);
    t2.setAttribute("d", d2);
  };
}

// ─────────────────────────────────────────────────────────────────────────────
function cenaAbertura(c: Ctx, t0: number, d: number) {
  const { q, tl, modo } = c;
  const at = (f: number) => t0 + f * d;
  const cam = q(".x1-cam")[0];
  gsap.set(q(".x1-glow"), { opacity: modo === "explorar" ? 0.28 : 0, scale: 0.7 });
  gsap.set(q(".x1-flare"), { opacity: 0, scaleX: 0 });
  gsap.set(q(".x1-assina"), { opacity: 0, y: 16 });
  gsap.set(q(".x1-oco"), { color: "rgba(243,242,238,0)" });

  tl.to(q(".x1-flare"), { opacity: 1, scaleX: 1, duration: 0.07 * d, ease: "expo.out" }, at(0.0));
  tl.to(q(".x1-flare"), { opacity: 0, scaleY: 6, duration: 0.12 * d, ease: "power2.in" }, at(0.09));
  tl.to(q(".x1-glow"), { opacity: 1, scale: 1, duration: 0.3 * d, ease: "power2.inOut" }, at(0.03));
  // carro invisível: as peças se montam, a luz sobe, a câmera contorna o eixo
  const veic = (q(".x1-veiculo")[0] as unknown as { __veiculo?: EstadoVeiculo } | undefined)?.__veiculo;
  if (veic) {
    Object.assign(veic, estadoInicial());
    tl.to(veic, { luz: 1, duration: 0.3 * d, ease: "power2.inOut" }, at(0.04));
    tl.to(veic, { montagem: 1, duration: 0.5 * d, ease: "power1.inOut" }, at(0.08));
    tl.to(veic, { orbita: 0.34, altura: 0.38, distancia: 3.25, duration: 0.82 * d, ease: "sine.inOut" }, at(0.08));
    tl.to(veic, { destaque: 1, duration: 0.08 * d }, at(0.6));
    tl.to(veic, { orbita: 0.12, distancia: 2.1, altura: 0.18, deslocX: 0.08, duration: 0.12 * d, ease: "power2.in" }, at(0.9));
  }
  const rot = q(".x1-rot");
  gsap.set(rot, { opacity: 0 });
  tl.to(rot, { opacity: 1, duration: 0.05 * d, stagger: 0.025 * d }, at(0.55));
  tl.to(rot, { opacity: 0, duration: 0.04 * d }, at(0.88));
  camera(c, cam, at(0), d, { scale: 1.04, x: -20, ease: "none" });

  entra(c, linhas(q, ".x1-kicker"), at(0.1), 0.12 * d);
  entra(c, linhas(q, ".x1-b1"), at(0.15), 0.16 * d, 0.05 * d);
  sai(c, linhas(q, ".x1-b1"), at(0.4), 0.07 * d, 0.02 * d);
  entra(c, linhas(q, ".x1-b2"), at(0.46), 0.16 * d, 0.05 * d);
  tl.to(q(".x1-oco"), { color: "rgba(243,242,238,1)", duration: 0.12 * d, ease: "power1.inOut" }, at(0.58));
  entra(c, linhas(q, ".x1-sub"), at(0.62), 0.14 * d);
  aparece(c, q(".x1-assina"), at(0.7), 0.12 * d, { y: 0 });
  tl.fromTo(q(".x1-varre"), { x: 0 }, { x: 3400, duration: 0.4 * d, ease: "power1.inOut", immediateRender: false }, at(0.32));

  // saída: texto sobe, disco avança para a câmera
  sai(c, [...linhas(q, ".x1-kicker"), ...linhas(q, ".x1-b2"), ...linhas(q, ".x1-sub")], at(0.9), 0.07 * d, 0.01 * d);
  tl.to(q(".x1-assina"), { opacity: 0, duration: 0.05 * d }, at(0.9));
  camera(c, cam, at(0.9), 0.12 * d, { scale: 1.12, x: -60 });
  if (c.trilha) {
    tl.call(() => c.trilha!(0.3), undefined, at(0.0));
    tl.call(() => c.trilha!(0.5), undefined, at(0.45));
  }
}

function cenaPerformance(c: Ctx, t0: number, d: number) {
  const { q, tl, modo } = c;
  const at = (f: number) => t0 + f * d;
  const cam = q(".x2-cam")[0];
  const pistao = rigAmortecedor(q);
  const prox = { fase: 0, amp: 0 };
  const atualiza = () => pistao(prox.fase, prox.amp);
  pistao(0, 0);

  gsap.set(cam, { scale: 1.55, y: 360 });
  gsap.set(q(".x2-mira, .x2-regua"), { opacity: 0 });
  gsap.set(q(".x2-cham-l"), { strokeDasharray: 1, strokeDashoffset: 1 });
  gsap.set(q(".x2-cham text, .x2-cham circle"), { opacity: 0 });
  gsap.set(q(".x2-scope"), { opacity: 0, x: -30 });

  const plano = q(".x2-plano")[0];
  if (plano) {
    tl.to(plano, { opacity: 1, duration: 0.04 * d }, at(0.0));
    tl.fromTo(q(".x2-foto"), { scale: 1.12 }, { scale: 1, duration: 0.18 * d, ease: "none", immediateRender: false }, at(0));
    tl.to(plano, { opacity: 0, duration: 0.05 * d }, at(0.15));
  }

  // câmera: desce do travessão, abre o plano, mergulha no amortecedor
  camera(c, cam, at(0.0), 0.3 * d, { scale: 1, y: 0 });
  camera(c, cam, at(0.56), 0.18 * d, { scale: 1.55, y: -10, x: -40 });
  camera(c, cam, at(0.8), 0.2 * d, { scale: 1.72, y: -30, x: -10, ease: "none" });

  entra(c, linhas(q, ".x2-kicker"), at(0.12), 0.1 * d);
  entra(c, linhas(q, ".x2-tit"), at(0.15), 0.14 * d, 0.04 * d);
  entra(c, linhas(q, ".x2-frase"), at(0.27), 0.1 * d);
  entra(c, linhas(q, ".x2-texto"), at(0.33), 0.1 * d);
  sai(c, [...linhas(q, ".x2-kicker"), ...linhas(q, ".x2-tit"), ...linhas(q, ".x2-frase"), ...linhas(q, ".x2-texto")], at(0.56), 0.06 * d, 0.008 * d);

  tl.to(q(".x2-cham-l"), { strokeDashoffset: 0, duration: 0.08 * d, stagger: 0.03 * d, ease: "power2.out" }, at(0.3));
  tl.to(q(".x2-cham text, .x2-cham circle"), { opacity: 1, duration: 0.05 * d, stagger: 0.01 * d }, at(0.34));
  tl.to(q(".x2-chamadas"), { opacity: 0, duration: 0.05 * d }, at(0.56));
  tl.to(q(".x2-mira, .x2-regua"), { opacity: 1, duration: 0.06 * d }, at(0.44));
  tl.to(q(".x2-scope"), { opacity: 1, x: 0, duration: 0.08 * d, ease: "power2.out" }, at(0.36));
  tl.to(q(".x2-scope"), { opacity: 0, duration: 0.05 * d }, at(0.92));

  // a máquina trabalha
  if (modo === "explorar") {
    tl.to(prox, { amp: 1, duration: 0.12 * d, ease: "power1.in", onUpdate: atualiza }, at(0.1));
    tl.to(prox, { fase: 8, duration: 0.88 * d, ease: "none", onUpdate: atualiza }, at(0.1));
  } else {
    const f = c.reduzido ? 0.5 : 1.15; // ciclos por segundo em regime
    tl.to(prox, { amp: 1, duration: 3, ease: "power2.inOut", onUpdate: atualiza }, at(0.08));
    tl.to(prox, { fase: 2, duration: 3.4, ease: "power2.in", onUpdate: atualiza }, at(0.08));
    const regime = d * 0.84 - 3.4 - 2.4;
    tl.to(prox, { fase: 2 + f * regime, duration: regime, ease: "none", onUpdate: atualiza }, at(0.08) + 3.4);
    tl.to(prox, { fase: `+=${1.3}`, amp: 0.15, duration: 2.4, ease: "power2.out", onUpdate: atualiza }, at(0.08) + 3.4 + regime);
  }
  if (c.trilha) {
    tl.call(() => c.trilha!(0.75), undefined, at(0.1));
    tl.call(() => c.trilha!(0.9), undefined, at(0.56));
  }
}

function cenaPrecisao(c: Ctx, t0: number, d: number) {
  const { q, tl } = c;
  const at = (f: number) => t0 + f * d;
  const cam = q(".x3-cam")[0];
  gsap.set(cam, { scale: 2.3, x: -180, y: 300 });
  gsap.set(q(".x3-cursor"), { x: PAQUIMETRO.aberto });
  gsap.set(q(".x3-traco"), { strokeDasharray: 1, strokeDashoffset: 1 });
  gsap.set(q(".x3-desenho"), { opacity: 0 });

  const plano = q(".x3-plano")[0];
  if (plano) {
    tl.to(plano, { opacity: 1, duration: 0.04 * d }, at(0.0));
    tl.fromTo(q(".x3-foto"), { scale: 1.1 }, { scale: 1, duration: 0.16 * d, ease: "none", immediateRender: false }, at(0));
    tl.to(plano, { opacity: 0, duration: 0.05 * d }, at(0.13));
  }

  // macro na escala gravada → abre o plano → mergulha no ponto de contato
  camera(c, cam, at(0.0), 0.12 * d, { x: 20, ease: "none" });
  camera(c, cam, at(0.12), 0.18 * d, { scale: 1, x: 0, y: 0 });
  // o visor acompanha o cursor e termina na medida real da peça
  const lcd = q(".x3-lcd")[0];
  const cursor = q(".x3-cursor")[0];
  const atualizaLcd = () => {
    if (lcd && cursor) lcd.textContent = formatarLeitura(leituraMm(Number(gsap.getProperty(cursor, "x"))));
  };
  atualizaLcd();
  tl.to(q(".x3-cursor"), { x: PAQUIMETRO.fechado, duration: 0.3 * d, ease: "power2.inOut", onUpdate: atualizaLcd, onComplete: atualizaLcd, onReverseComplete: atualizaLcd }, at(0.3));
  camera(c, cam, at(0.44), 0.18 * d, { scale: 1.6, x: 600, y: -200 });
  tl.to(q(".x3-brilho"), { opacity: 1, duration: 0.025 * d, ease: "power4.out" }, at(0.6));
  tl.to(q(".x3-brilho"), { opacity: 0.25, duration: 0.08 * d, ease: "power2.out" }, at(0.625));
  camera(c, cam, at(0.74), 0.16 * d, { scale: 1, x: 0, y: 0 });

  tl.to(q(".x3-desenho"), { opacity: 1, duration: 0.04 * d }, at(0.3));
  tl.to(q(".x3-traco"), { strokeDashoffset: 0, duration: 0.2 * d, stagger: 0.008 * d, ease: "power2.inOut" }, at(0.32));
  tl.to(q(".x3-seta, .x3-rotulo, .x3-legenda"), { opacity: 1, duration: 0.04 * d, stagger: 0.01 * d }, at(0.62));

  entra(c, linhas(q, ".x3-kicker"), at(0.2), 0.1 * d);
  entra(c, linhas(q, ".x3-tit"), at(0.22), 0.14 * d, 0.05 * d);
  sai(c, [...linhas(q, ".x3-kicker"), ...linhas(q, ".x3-tit")], at(0.46), 0.06 * d);
  entra(c, linhas(q, ".x3-frase"), at(0.64), 0.1 * d);
  entra(c, linhas(q, ".x3-texto"), at(0.8), 0.1 * d);
  sai(c, [...linhas(q, ".x3-frase"), ...linhas(q, ".x3-texto")], at(0.93), 0.05 * d);
  if (c.trilha) {
    tl.call(() => c.trilha!(0.55), undefined, at(0.0));
    tl.call(() => c.trilha!(0.7), undefined, at(0.58));
  }
}

function cenaInteligencia(c: Ctx, t0: number, d: number) {
  const { q, tl } = c;
  const at = (f: number) => t0 + f * d;
  const cam = q(".x4-cam")[0];
  const trilho = q(".x4-trilho")[0];
  const bokeh = q(".x4-bokeh")[0];
  gsap.set(cam, { scale: 1.12 });
  gsap.set(q(".x4-kpi"), { opacity: 0, y: 18 });
  gsap.set(q(".x4-barra"), { scaleY: 0 });
  gsap.set(q(".x4-linha"), { opacity: 0, x: -20 });
  gsap.set(q(".x4-folha"), { opacity: 0, y: 80 });
  gsap.set(q(".x4-carimbo"), { opacity: 0, scale: 1.8 });
  gsap.set(q(".x4-celular"), { opacity: 0, y: 60 });
  gsap.set(q(".x4-msg"), { opacity: 0, y: 24 });
  gsap.set(q(".x4-enviado"), { opacity: 0 });
  gsap.set(q(".x4-pessoa-mesa"), { opacity: 0 });
  gsap.set(q(".x4-tela"), { rotateY: -32, opacity: 0.4 });

  // travelling lateral entre os quatro momentos
  const marcos = [0, 0.27, 0.52, 0.76, 1];
  camera(c, cam, at(0), 0.25 * d, { scale: 1, ease: "power1.out" });
  for (let i = 1; i < 4; i++) {
    const t = at(marcos[i] - 0.045);
    if (trilho) tl.to(trilho, { x: -1920 * i, duration: 0.09 * d, ease: "power3.inOut" }, t);
    if (bokeh) tl.to(bokeh, { x: -1920 * i * 1.45, duration: 0.09 * d, ease: "power3.inOut" }, t);
  }

  entra(c, linhas(q, ".x4-kicker"), at(0.03), 0.08 * d);
  entra(c, linhas(q, ".x4-tit"), at(0.05), 0.1 * d, 0.03 * d);
  sai(c, [...linhas(q, ".x4-kicker"), ...linhas(q, ".x4-tit")], at(0.225), 0.04 * d);
  for (let i = 0; i < 4; i++) {
    const ini = marcos[i] + (i === 0 ? 0.1 : 0.04);
    const fim = marcos[i + 1] - 0.055;
    entra(c, linhas(q, `.x4-mom-${i}`), at(ini), 0.07 * d, 0.012 * d);
    if (i < 3) sai(c, linhas(q, `.x4-mom-${i}`), at(fim), 0.035 * d, 0.005 * d);
  }

  // 1 — o monitor acende o Command Center
  tl.to(q(".x4-tela"), { rotateY: -17, opacity: 1, duration: 0.12 * d, ease: "power2.out" }, at(0.02));
  tl.to(q(".x4-kpi"), { opacity: 1, y: 0, duration: 0.05 * d, stagger: 0.008 * d, ease: "power2.out" }, at(0.08));
  tl.to(q(".x4-barra"), { scaleY: 1, duration: 0.08 * d, stagger: 0.004 * d, ease: "power3.out" }, at(0.12));
  tl.to(q(".x4-linha"), { opacity: 1, x: 0, duration: 0.05 * d, stagger: 0.01 * d }, at(0.16));
  // 2 — tratativa de não conformidade
  tl.to(q(".x4-folha"), { opacity: 1, y: 0, duration: 0.07 * d, stagger: 0.015 * d, ease: "power3.out" }, at(0.25));
  tl.to(q(".x4-fluxo"), { strokeDashoffset: 0, duration: 0.16 * d, ease: "none" }, at(0.3));
  q(".x4-etapa-ok").forEach((el, i) => tl.to(el, { opacity: 1, duration: 0.01 * d }, at(0.3 + (0.16 * i) / 4)));
  tl.to(q(".x4-carimbo"), { opacity: 1, scale: 1, duration: 0.03 * d, ease: "back.out(2.4)" }, at(0.43));
  // 3 — ligação com o fornecedor
  tl.to(q(".x4-celular"), { opacity: 1, y: 0, duration: 0.07 * d, ease: "power3.out" }, at(0.5));
  tl.to(q(".x4-msg"), { opacity: 1, y: 0, duration: 0.04 * d, stagger: 0.045 * d, ease: "power3.out" }, at(0.55));
  tl.to(q(".x4-enviado"), { opacity: 1, duration: 0.02 * d }, at(0.7));
  // 4 — gestão: as pessoas se conectam até a decisão
  tl.to(q(".x4-pessoa-mesa"), { opacity: 1, duration: 0.05 * d, stagger: 0.008 * d }, at(0.75));
  tl.to(q(".x4-conexao"), { strokeDashoffset: 0, duration: 0.08 * d, stagger: 0.008 * d, ease: "power2.inOut" }, at(0.8));
  tl.to(q(".x4-decisao"), { opacity: 1, scale: 1.25, transformOrigin: "50% 50%", duration: 0.06 * d, ease: "power2.out" }, at(0.9));
  camera(c, cam, at(0.86), 0.14 * d, { scale: 0.86 });
  sai(c, linhas(q, ".x4-mom-3"), at(0.95), 0.04 * d);
  if (c.trilha) {
    tl.call(() => c.trilha!(0.6), undefined, at(0.0));
    tl.call(() => c.trilha!(0.45), undefined, at(0.85));
  }
}

function cenaPessoas(c: Ctx, t0: number, d: number) {
  const { q, tl } = c;
  const at = (f: number) => t0 + f * d;
  const cam = q(".x5-cam")[0];
  const temFoto = q(".x5-foto").length > 0;
  gsap.set(cam, { scale: 1.2 });
  gsap.set(q(".x5-escuro"), { opacity: 1 });
  gsap.set(q(".x5-retrato"), { opacity: 0, y: 50 });
  gsap.set(q(".x5-assina"), { opacity: 0, y: 14 });

  entra(c, linhas(q, ".x5-f1"), at(0.03), 0.1 * d, 0.04 * d);
  sai(c, linhas(q, ".x5-f1"), at(0.19), 0.05 * d, 0.02 * d);

  tl.to(q(".x5-escuro"), { opacity: 0, duration: 0.16 * d, ease: "power1.inOut" }, at(0.24));
  if (temFoto) {
    tl.to(q(".x5-foto"), { opacity: 1, duration: 0.14 * d, ease: "power1.inOut" }, at(0.22));
  } else {
    tl.to(q(".x5-retrato"), { opacity: 1, y: 0, duration: 0.1 * d, stagger: { each: 0.006 * d, from: "center" }, ease: "power3.out" }, at(0.24));
    tl.to(q(".x5-cor"), { opacity: 1, duration: 0.1 * d, stagger: { each: 0.008 * d, from: "random" }, ease: "power1.inOut" }, at(0.4));
  }
  camera(c, cam, at(0.22), 0.55 * d, { scale: 1, ease: "power2.out" });
  tl.fromTo(q(".x5-varre"), { x: 0 }, { x: 3600, duration: 0.24 * d, ease: "power1.inOut", immediateRender: false }, at(0.36));

  entra(c, linhas(q, ".x5-f2"), at(0.46), 0.1 * d, 0.03 * d);
  const cred = q(".x5-creditos")[0];
  if (cred) {
    tl.to(cred, { opacity: 1, duration: 0.04 * d }, at(0.52));
    tl.fromTo(q(".x5-creditos-faixa"), { x: 1920, xPercent: 0 }, { x: 0, xPercent: -100, duration: 0.24 * d, ease: "none", immediateRender: false }, at(0.52));
    tl.to(cred, { opacity: 0, duration: 0.04 * d }, at(0.74));
  }
  sai(c, linhas(q, ".x5-f2"), at(0.72), 0.05 * d, 0.02 * d);

  tl.to(q(".x5-escuro"), { opacity: 0.82, duration: 0.1 * d, ease: "power1.inOut" }, at(0.74));
  entra(c, linhas(q, ".x5-fim"), at(0.78), 0.1 * d, 0.04 * d);
  tl.to(q(".x5-assina"), { opacity: 1, y: 0, duration: 0.08 * d, ease: "power2.out" }, at(0.88));
  if (c.trilha) {
    tl.call(() => c.trilha!(0.25), undefined, at(0.0));
    tl.call(() => c.trilha!(1), undefined, at(0.22));
    tl.call(() => c.trilha!(0.85), undefined, at(0.76));
  }
}

const CENAS: Record<CapituloId, (c: Ctx, t0: number, d: number) => void> = {
  abertura: cenaAbertura,
  performance: cenaPerformance,
  precisao: cenaPrecisao,
  inteligencia: cenaInteligencia,
  pessoas: cenaPessoas,
};

/**
 * Monta a linha do tempo completa sobre `raiz` (o elemento que contém o palco).
 * No modo explorar a duração é em "unidades de rolagem"; no modo TV, em segundos.
 */
export function construirLinhaDoTempo(
  raiz: HTMLElement,
  modo: Modo,
  opcoes: { leve: boolean; reduzido: boolean; trilha?: (nivel: number) => void },
) {
  const q = gsap.utils.selector(raiz) as Q;
  const tl = gsap.timeline({ paused: true, defaults: { overwrite: false } });
  const c: Ctx = { q, tl, modo, leve: opcoes.leve, reduzido: opcoes.reduzido, trilha: opcoes.trilha };
  const dur = modo === "tv" ? EXPERIENCIA.apresentacao.duracoes : UNIDADES;
  const sobrepor = modo === "tv" ? 1.4 : 1.1;

  gsap.set(q(".xp-cena"), { autoAlpha: 0 });
  gsap.set(q(".xp-linha > span"), { yPercent: 150, rotate: 2.5, transformOrigin: "0% 0%" });

  const marcos: Marco[] = [];
  let t = 0;
  CAPITULOS.forEach((cap, i) => {
    const d = dur[cap.id];
    const cena = q(`.xp-cena[data-cena="${cap.id}"]`)[0];
    marcos.push({ id: cap.id, inicio: t, duracao: d });
    tl.addLabel(cap.id, t);
    if (i === 0) {
      gsap.set(cena, { autoAlpha: 1 });
    } else {
      // "aquece" a cena (fica visível com opacidade 0) antes de entrar: o navegador
      // pinta o conteúdo com antecedência e a transição não engasga
      const aquecer = modo === "tv" ? 1.5 : 1;
      tl.set(cena, { visibility: "visible" }, Math.max(0, t - sobrepor * 0.5 - aquecer));
      tl.to(cena, { opacity: 1, duration: sobrepor, ease: "power1.inOut" }, t - sobrepor * 0.5);
    }
    if (i < CAPITULOS.length - 1) {
      tl.to(cena, { opacity: 0, duration: sobrepor, ease: "power1.inOut" }, t + d - sobrepor * 0.5);
      tl.set(cena, { visibility: "hidden" }, t + d + sobrepor * 0.5 + 0.05);
    }
    CENAS[cap.id](c, t, d);
    t += d;
  });

  // Transições especiais entre cenas
  const flash = q(".xp-flash")[0];
  if (flash) {
    const t23 = marcos[2].inicio;
    tl.to(flash, { opacity: 0.85, duration: sobrepor * 0.45, ease: "power2.in" }, t23 - sobrepor * 0.5);
    tl.to(flash, { opacity: 0, duration: sobrepor * 0.9, ease: "power2.out" }, t23);
  }
  if (false) {
    const t34 = marcos[3].inicio;
    tl.fromTo(q(".x3-cam"), { filter: "blur(0px)" }, { filter: "blur(14px)", duration: sobrepor * 0.6, ease: "power1.in", immediateRender: false }, t34 - sobrepor * 0.6);
    tl.fromTo(q(".x4-cam"), { filter: "blur(14px)" }, { filter: "blur(0px)", duration: sobrepor * 0.9, ease: "power1.out", immediateRender: false }, t34 - sobrepor * 0.2);
  }

  // Modo TV: faixas de cinema na abertura
  if (modo === "tv") {
    const faixas = q(".xp-faixa");
    if (faixas.length) {
      gsap.set(faixas, { scaleY: 7.2 });
      tl.to(faixas, { scaleY: 1, duration: 3.2, ease: "power3.inOut" }, 0.6);
      tl.to(faixas, { scaleY: 0, duration: 1.6, ease: "power2.inOut" }, marcos[1].inicio + 1);
    }
    tl.to({}, { duration: EXPERIENCIA.apresentacao.esperaFinal }, t);
  }

  return { tl, marcos, total: tl.duration() };
}
