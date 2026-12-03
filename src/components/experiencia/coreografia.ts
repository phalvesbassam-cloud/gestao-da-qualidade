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
import { estadoLabInicial, type EstadoLab } from "./laboratorio";
import { CHAO, ENDERECO, PALLET_CARRETA, RUA } from "./cenas-logistica";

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
  recebimento: 22,
  precisao: 18,
  performance: 26,
  liberacao: 14,
  inteligencia: 28,
  pessoas: 22,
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

// ── Amortecedor: estado 3D da Pronello + traços do osciloscópio ───────────
function rigAmortecedor(q: Q, lab: EstadoLab | undefined) {
  const t1 = q(".x2-traco1")[0];
  const t2 = q(".x2-traco2")[0];
  const N = 90;
  const W = 440;
  const janela = 2.2;
  return (fase: number, amp: number) => {
    if (lab) {
      lab.fase = fase;
      lab.amp = amp;
    }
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
    tl.to(veic, { orbita: 0.34, altura: 0.38, distancia: 3.4, duration: 0.82 * d, ease: "sine.inOut" }, at(0.08));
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
  const lab = (q(".x2-lab")[0] as unknown as { __lab?: EstadoLab } | undefined)?.__lab;
  if (lab) Object.assign(lab, estadoLabInicial());
  const pistao = rigAmortecedor(q, lab);
  const prox = { fase: 0, amp: 0 };
  const atualiza = () => pistao(prox.fase, prox.amp);
  pistao(0, 0);

  gsap.set(q(".x2-rot, .x2b-rot"), { opacity: 0 });
  gsap.set(q(".x2-scope"), { opacity: 0, x: -30 });
  gsap.set(q(".x2-leitura"), { opacity: 0, y: 30 });

  // ── Momento 1: Pronello — ensaio de performance ──────────────────────────
  // câmera 3D: chega na máquina inteira, contorna e aproxima do amortecedor
  if (lab) {
    tl.to(lab, { luz: 1, duration: 0.16 * d, ease: "power2.out" }, at(0));
    tl.to(lab, { orbita: 0.28, altura: 0.3, distancia: 4.9, duration: 0.24 * d, ease: "power2.out" }, at(0));
    tl.to(lab, { orbita: -0.32, altura: 0.02, distancia: 1.75, deslocX: 0.17, duration: 0.18 * d, ease: "power2.inOut" }, at(0.3));
  }

  entra(c, linhas(q, ".x2-kicker"), at(0.06), 0.08 * d);
  entra(c, linhas(q, ".x2-tit"), at(0.08), 0.1 * d, 0.03 * d);
  entra(c, linhas(q, ".x2-frase"), at(0.16), 0.08 * d);
  entra(c, linhas(q, ".x2-texto"), at(0.2), 0.08 * d);
  sai(c, [...linhas(q, ".x2-kicker"), ...linhas(q, ".x2-tit"), ...linhas(q, ".x2-frase"), ...linhas(q, ".x2-texto")], at(0.34), 0.05 * d, 0.006 * d);

  tl.to(q(".x2-rot"), { opacity: 1, duration: 0.04 * d, stagger: 0.02 * d }, at(0.2));
  tl.to(q(".x2-rot"), { opacity: 0, duration: 0.03 * d }, at(0.47));
  tl.to(q(".x2-scope"), { opacity: 1, x: 0, duration: 0.06 * d, ease: "power2.out" }, at(0.22));
  tl.to(q(".x2-scope"), { opacity: 0, duration: 0.04 * d }, at(0.5));

  // a máquina trabalha (antes de passar para a Starrett)
  if (modo === "explorar") {
    tl.to(prox, { amp: 1, duration: 0.08 * d, ease: "power1.in", onUpdate: atualiza }, at(0.06));
    tl.to(prox, { fase: 6, duration: 0.46 * d, ease: "none", onUpdate: atualiza }, at(0.06));
    tl.to(prox, { amp: 0, duration: 0.06 * d, ease: "power1.out", onUpdate: atualiza }, at(0.5));
  } else {
    const f = c.reduzido ? 0.5 : 1.15;
    const ini = at(0.06);
    const fim = at(0.52);
    tl.to(prox, { amp: 1, duration: 2.5, ease: "power2.inOut", onUpdate: atualiza }, ini);
    tl.to(prox, { fase: 2, duration: 3, ease: "power2.in", onUpdate: atualiza }, ini);
    const regime = Math.max(1, fim - ini - 3 - 2);
    tl.to(prox, { fase: 2 + f * regime, duration: regime, ease: "none", onUpdate: atualiza }, ini + 3);
    tl.to(prox, { fase: `+=${1.2}`, amp: 0, duration: 2, ease: "power2.out", onUpdate: atualiza }, ini + 3 + regime);
  }

  // ── Momento 2: Starrett — cargas F1 e F3 ─────────────────────────────────
  // a câmera atravessa o laboratório até a bancada da Starrett
  if (lab) {
    tl.to(lab, { foco: 1, orbita: -0.42, altura: 0.36, distancia: 3.0, deslocX: 0.19, duration: 0.12 * d, ease: "power2.inOut" }, at(0.5));
    tl.to(lab, { orbita: -0.14, distancia: 2.75, duration: 0.31 * d, ease: "sine.inOut" }, at(0.62));
    tl.to(lab, { calc: 1, duration: 0.2 * d, ease: "none" }, at(0.64));
    tl.to(lab, { luz: 0.25, duration: 0.06 * d, ease: "power1.in" }, at(0.94));
  }
  tl.to(q(".x2b-rot"), { opacity: 1, duration: 0.04 * d, stagger: 0.03 * d }, at(0.62));
  tl.to(q(".x2b-rot"), { opacity: 0, duration: 0.03 * d }, at(0.92));
  entra(c, linhas(q, ".x2b-kicker"), at(0.55), 0.06 * d);
  entra(c, linhas(q, ".x2b-tit"), at(0.56), 0.08 * d);
  entra(c, linhas(q, ".x2b-frase"), at(0.6), 0.06 * d);
  entra(c, linhas(q, ".x2b-texto"), at(0.62), 0.06 * d);
  tl.to(q(".x2-leitura"), { opacity: 1, y: 0, duration: 0.06 * d, ease: "power2.out" }, at(0.64));

  // o software "calcula": leitura oscilando até registrar (sem valor inventado no final)
  const vals = [q(".x2-valor-F1")[0], q(".x2-valor-F2")[0], q(".x2-valor-F3")[0]];
  const status = q(".x2-leitura-status")[0] as HTMLElement | undefined;
  const calc = { k: 0 };
  const mostra = () => {
    const k = calc.k;
    vals.forEach((el, i) => {
      if (!el) return;
      // cada carga registra no mesmo ponto em que aparece na curva da tela da Starrett
      if (k <= 0) el.textContent = "— — —";
      else if (k >= [0.3, 0.58, 0.85][i]) el.textContent = "✓ registrado";
      else el.textContent = `${String(100 + Math.floor(Math.abs(Math.sin(k * 97 + i * 13)) * 899))} N`;
    });
    if (status) {
      status.textContent = k >= 1 ? "● Cálculo concluído · F1, F2 e F3 registrados" : "● Calculando carga…";
      status.style.color = k >= 1 ? "#4ade80" : "#f0b44c";
    }
  };
  mostra();
  tl.to(calc, { k: 1, duration: 0.2 * d, ease: "none", onUpdate: mostra, onComplete: mostra, onReverseComplete: mostra }, at(0.64));

  sai(c, [...linhas(q, ".x2b-kicker"), ...linhas(q, ".x2b-tit"), ...linhas(q, ".x2b-frase"), ...linhas(q, ".x2b-texto")], at(0.93), 0.05 * d, 0.006 * d);
  tl.to(q(".x2-leitura"), { opacity: 0, duration: 0.05 * d }, at(0.94));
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
  // o 1º momento ganha mais tempo (abertura do capítulo + planilhas): os tempos
  // abaixo são escritos na grade antiga de 5 momentos iguais e remapeados aqui
  const ANTIGO = [0, 0.2, 0.4, 0.6, 0.8, 1];
  const NOVO = [0, 0.28, 0.46, 0.64, 0.82, 1];
  const remap = (f: number) => {
    const k = Math.min(4, Math.max(0, Math.floor(f / 0.2)));
    return NOVO[k] + ((f - ANTIGO[k]) / 0.2) * (NOVO[k + 1] - NOVO[k]);
  };
  const at = (f: number) => t0 + remap(f) * d;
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
  gsap.set(q(".x4-tela, .x4-excel"), { rotateY: -32, opacity: 0.4 });
  gsap.set(q(".x4-xl-linha"), { opacity: 0 });
  gsap.set(q(".x4-xl-barra"), { scaleY: 0 });
  gsap.set(q(".x4-xl-grafico"), { opacity: 0, y: 20 });
  gsap.set(q(".x4-xl-formula"), { clipPath: "inset(0 100% 0 0)" });
  gsap.set(q(".x4-gauge-arco"), { strokeDashoffset: 120 });

  // travelling lateral entre os cinco momentos
  const marcos = [0, 0.2, 0.4, 0.6, 0.8, 1];
  const N = marcos.length - 1;
  camera(c, cam, at(0), 0.2 * d, { scale: 1, ease: "power1.out" });
  for (let i = 1; i < N; i++) {
    const t = at(marcos[i] - 0.035);
    if (trilho) tl.to(trilho, { x: -1920 * i, duration: 0.07 * d, ease: "power3.inOut" }, t);
    if (bokeh) tl.to(bokeh, { x: -1920 * i * 1.45, duration: 0.07 * d, ease: "power3.inOut" }, t);
  }

  entra(c, linhas(q, ".x4-kicker"), at(0.02), 0.06 * d);
  entra(c, linhas(q, ".x4-tit"), at(0.03), 0.08 * d, 0.02 * d);
  // título sozinho primeiro; só depois entra a legenda do 1º momento
  sai(c, [...linhas(q, ".x4-kicker"), ...linhas(q, ".x4-tit")], at(0.078), 0.03 * d);
  for (let i = 0; i < N; i++) {
    const ini = marcos[i] + (i === 0 ? 0.1 : 0.03);
    const fim = marcos[i + 1] - 0.045;
    entra(c, linhas(q, `.x4-mom-${i}`), at(ini), 0.05 * d, 0.01 * d);
    if (i < N - 1) sai(c, linhas(q, `.x4-mom-${i}`), at(fim), 0.03 * d, 0.004 * d);
  }

  // 1 — Excel: linhas preenchidas, fórmula digitada, cursor andando, gráfico
  tl.to(q(".x4-excel"), { rotateY: -17, opacity: 1, duration: 0.08 * d, ease: "power2.out" }, at(0.01));
  tl.to(q(".x4-xl-linha"), { opacity: 1, duration: 0.01 * d, stagger: 0.005 * d }, at(0.04));
  tl.to(q(".x4-xl-formula"), { clipPath: "inset(0 0% 0 0)", duration: 0.05 * d, ease: "steps(24)" }, at(0.08));
  tl.to(q(".x4-xl-cursor"), { keyframes: { x: [0, 0, 100, 100, 220], y: [0, 48, 48, 120, 120] }, duration: 0.1 * d, ease: "none" }, at(0.06));
  tl.to(q(".x4-xl-grafico"), { opacity: 1, y: 0, duration: 0.03 * d }, at(0.12));
  tl.to(q(".x4-xl-barra"), { scaleY: 1, duration: 0.04 * d, stagger: 0.004 * d, ease: "power3.out" }, at(0.13));
  // 2 — QualiHub: o Command Center acende
  tl.to(q(".x4-tela"), { rotateY: -17, opacity: 1, duration: 0.08 * d, ease: "power2.out" }, at(0.2));
  tl.to(q(".x4-gauge-arco"), { strokeDashoffset: 0, duration: 0.08 * d, ease: "power2.out" }, at(0.24));
  tl.to(q(".x4-kpi"), { opacity: 1, y: 0, duration: 0.04 * d, stagger: 0.006 * d, ease: "power2.out" }, at(0.24));
  tl.to(q(".x4-barra"), { scaleY: 1, duration: 0.06 * d, stagger: 0.003 * d, ease: "power3.out" }, at(0.28));
  tl.to(q(".x4-linha"), { opacity: 1, x: 0, duration: 0.04 * d, stagger: 0.008 * d }, at(0.31));
  // 3 — tratativa de não conformidade
  tl.to(q(".x4-folha"), { opacity: 1, y: 0, duration: 0.05 * d, stagger: 0.012 * d, ease: "power3.out" }, at(0.41));
  tl.to(q(".x4-fluxo"), { strokeDashoffset: 0, duration: 0.12 * d, ease: "none" }, at(0.45));
  q(".x4-etapa-ok").forEach((el, i) => tl.to(el, { opacity: 1, duration: 0.01 * d }, at(0.45 + (0.12 * i) / 4)));
  tl.to(q(".x4-carimbo"), { opacity: 1, scale: 1, duration: 0.025 * d, ease: "back.out(2.4)" }, at(0.56));
  // 4 — e-mail com o fornecedor
  tl.to(q(".x4-celular"), { opacity: 1, y: 0, duration: 0.05 * d, ease: "power3.out" }, at(0.61));
  tl.to(q(".x4-msg"), { opacity: 1, y: 0, duration: 0.03 * d, stagger: 0.035 * d, ease: "power3.out" }, at(0.65));
  tl.to(q(".x4-enviado"), { opacity: 1, duration: 0.02 * d }, at(0.76));
  // 5 — gestão: as pessoas se conectam até a decisão
  tl.to(q(".x4-pessoa-mesa"), { opacity: 1, duration: 0.04 * d, stagger: 0.006 * d }, at(0.8));
  tl.to(q(".x4-conexao"), { strokeDashoffset: 0, duration: 0.06 * d, stagger: 0.006 * d, ease: "power2.inOut" }, at(0.84));
  tl.to(q(".x4-decisao"), { opacity: 1, scale: 1.25, transformOrigin: "50% 50%", duration: 0.05 * d, ease: "power2.out" }, at(0.91));
  camera(c, cam, at(0.88), 0.12 * d, { scale: 0.86 });
  sai(c, linhas(q, `.x4-mom-${N - 1}`), at(0.95), 0.03 * d);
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
  const retratos = q(".x5-retrato");
  gsap.set(cam, { scale: 1.08 });
  gsap.set(q(".x5-escuro"), { opacity: 1 });
  gsap.set(q(".x5-flash"), { opacity: 0 });
  gsap.set(q(".x5-glow, .x5-raios"), { opacity: 0 });
  gsap.set(q(".x5-assina"), { opacity: 0, y: 14 });
  gsap.set(q(".x5-contador"), { opacity: 0, scale: 0.55 });
  gsap.set(q(".x5-borda"), { opacity: 0 });
  // cada retrato começa espalhado no espaço (girado, longe, fora de foco)
  retratos.forEach((r, i) => {
    const a = Math.sin(i * 12.9898) * 43758.5453;
    const rnd = (k: number) => {
      const v = Math.sin(a + k * 78.233) * 10000;
      return v - Math.floor(v);
    };
    gsap.set(r, {
      opacity: 0,
      x: (rnd(1) - 0.5) * 1800,
      y: (rnd(2) - 0.5) * 1100,
      rotation: (rnd(3) - 0.5) * 50,
      rotationY: (rnd(4) - 0.5) * 140,
      scale: 0.35 + rnd(5) * 0.4,
      transformPerspective: 1100,
    });
  });

  // 1 — impacto: flash vermelho e a frase
  tl.fromTo(q(".x5-flash"), { opacity: 0 }, { opacity: 0.85, duration: 0.012 * d, ease: "power4.in", immediateRender: false }, at(0.0));
  tl.to(q(".x5-flash"), { opacity: 0, duration: 0.05 * d, ease: "power2.out" }, at(0.014));
  entra(c, linhas(q, ".x5-f1"), at(0.02), 0.07 * d, 0.025 * d);
  tl.fromTo(q(".x5-f1"), { scale: 1.12 }, { scale: 1, duration: 0.16 * d, ease: "power2.out", immediateRender: false }, at(0.02));
  sai(c, linhas(q, ".x5-f1"), at(0.16), 0.03 * d, 0.01 * d);

  // 2 — o contador: quantas pessoas fazem a qualidade
  const num = q(".x5-num")[0];
  const total = num ? Number(num.textContent) || 0 : 0;
  const cont = { n: 0 };
  const mostra = () => {
    if (num) num.textContent = String(Math.round(cont.n));
  };
  tl.to(q(".x5-contador"), { opacity: 1, scale: 1, duration: 0.04 * d, ease: "back.out(1.8)" }, at(0.18));
  tl.to(cont, { n: total, duration: 0.05 * d, ease: "power2.out", onUpdate: mostra, onComplete: mostra, onReverseComplete: mostra }, at(0.18));
  tl.to(q(".x5-contador"), { opacity: 0, scale: 2.4, duration: 0.035 * d, ease: "power2.in" }, at(0.255));

  // 3 — o time se monta: fotos coloridas voam até formar o mural
  tl.to(q(".x5-escuro"), { opacity: 0, duration: 0.06 * d, ease: "power1.inOut" }, at(0.26));
  tl.to(q(".x5-glow"), { opacity: 1, duration: 0.08 * d }, at(0.26));
  tl.to(q(".x5-raios"), { opacity: 1, rotation: 25, duration: 0.6 * d, ease: "none" }, at(0.26));
  if (temFoto) {
    tl.to(q(".x5-foto"), { opacity: 1, duration: 0.1 * d, ease: "power1.inOut" }, at(0.26));
  } else {
    tl.to(retratos, { opacity: 1, x: 0, y: 0, rotation: 0, rotationY: 0, scale: 1, duration: 0.09 * d, stagger: { each: 0.004 * d, from: "random" }, ease: "expo.out" }, at(0.27));
  }
  camera(c, cam, at(0.27), 0.5 * d, { scale: 1, ease: "power2.out" });
  tl.fromTo(q(".x5-varre"), { x: 0 }, { x: 3600, duration: 0.14 * d, ease: "power1.inOut", immediateRender: false }, at(0.38));

  // 4 — holofote passa por cada pessoa
  const bordas = q(".x5-borda");
  bordas.forEach((b, i) => {
    const t = at(0.42 + (0.26 * i) / Math.max(1, bordas.length));
    tl.to(b, { opacity: 1, duration: 0.012 * d, ease: "power2.out" }, t);
    tl.to(b.parentElement, { scale: 1.07, zIndex: 5, duration: 0.012 * d, ease: "power2.out" }, t);
    tl.to(b, { opacity: 0, duration: 0.02 * d }, t + 0.018 * d);
    tl.to(b.parentElement, { scale: 1, zIndex: 1, duration: 0.02 * d }, t + 0.018 * d);
  });

  entra(c, linhas(q, ".x5-f2"), at(0.44), 0.07 * d, 0.025 * d);
  const cred = q(".x5-creditos")[0];
  if (cred) {
    tl.to(cred, { opacity: 1, duration: 0.04 * d }, at(0.5));
    tl.fromTo(q(".x5-creditos-faixa"), { x: 1920, xPercent: 0 }, { x: 0, xPercent: -100, duration: 0.24 * d, ease: "none", immediateRender: false }, at(0.5));
    tl.to(cred, { opacity: 0, duration: 0.04 * d }, at(0.74));
  }
  sai(c, linhas(q, ".x5-f2"), at(0.72), 0.04 * d, 0.015 * d);

  // 5 — encerramento
  tl.to(q(".x5-escuro"), { opacity: 0.8, duration: 0.08 * d, ease: "power1.inOut" }, at(0.74));
  entra(c, linhas(q, ".x5-fim"), at(0.78), 0.08 * d, 0.03 * d);
  tl.to(q(".x5-assina"), { opacity: 1, y: 0, duration: 0.06 * d, ease: "power2.out" }, at(0.86));
  if (c.trilha) {
    tl.call(() => c.trilha!(0.25), undefined, at(0.0));
    tl.call(() => c.trilha!(1), undefined, at(0.22));
    tl.call(() => c.trilha!(0.85), undefined, at(0.76));
  }
}

// ── Logística: pessoas caminhando (pernas e braços acompanham o deslocamento) ──
function prepararPessoas(q: Q) {
  gsap.set(q(".xl-perna-a, .xl-perna-b, .xl-braco-a, .xl-braco-b"), { transformOrigin: "50% 0%", rotation: 0 });
  gsap.set(q('.xl-pessoa[data-bracos="frente"] .xl-braco-a, .xl-pessoa[data-bracos="frente"] .xl-braco-b'), { rotation: -68 });
  gsap.set(q('.xl-pessoa[data-bracos="tras"] .xl-braco-a, .xl-pessoa[data-bracos="tras"] .xl-braco-b'), { rotation: 58 });
}

function andar(c: Ctx, alvo: Element | undefined, t: number, dur: number, vars: gsap.TweenVars, passos = 6) {
  if (!alvo) return;
  const pessoas = alvo.classList.contains("xl-pessoa") ? [alvo] : Array.from(alvo.querySelectorAll(".xl-pessoa"));
  const partes = pessoas.map((p) => ({
    a: p.querySelector(".xl-perna-a"),
    b: p.querySelector(".xl-perna-b"),
    ba: p.getAttribute("data-bracos") ? null : p.querySelector(".xl-braco-a"),
    bb: p.getAttribute("data-bracos") ? null : p.querySelector(".xl-braco-b"),
  }));
  const prox = { p: 0 };
  const passo = () => {
    const ativo = prox.p > 0.001 && prox.p < 0.999;
    const ang = ativo ? Math.sin(prox.p * passos * Math.PI * 2) * 24 : 0;
    partes.forEach((pt) => {
      if (pt.a) gsap.set(pt.a, { rotation: ang });
      if (pt.b) gsap.set(pt.b, { rotation: -ang });
      if (pt.ba) gsap.set(pt.ba, { rotation: -ang * 0.7 });
      if (pt.bb) gsap.set(pt.bb, { rotation: ang * 0.7 });
    });
  };
  c.tl.to(alvo, { duration: dur, ease: "power1.inOut", ...vars }, t);
  c.tl.to(prox, { p: 1, duration: dur, ease: "none", onUpdate: passo, onComplete: passo, onReverseComplete: passo }, t);
}

function legendasEmSequencia(c: Ctx, prefixo: string, marcos: number[], t0: number, d: number, saiUltima: number) {
  const at = (f: number) => t0 + f * d;
  for (let i = 0; i < marcos.length - 1; i++) {
    const els = linhas(c.q, `.${prefixo}-${i}`);
    entra(c, els, at(marcos[i] + (i === 0 ? 0.06 : 0.04)), 0.05 * d, 0.01 * d);
    sai(c, els, at(i === marcos.length - 2 ? saiUltima : marcos[i + 1] - 0.035), 0.03 * d, 0.004 * d);
  }
}

function virar(c: Ctx, pessoa: Element | undefined, t: number, paraTras = true) {
  if (!pessoa) return;
  c.tl.set(pessoa.querySelector(".xl-virar"), { scaleX: -1, transformOrigin: "50% 50%" }, t);
  if (paraTras) c.tl.set(pessoa.querySelectorAll(".xl-braco-a, .xl-braco-b"), { rotation: 58 }, t);
}

function cenaRecebimento(c: Ctx, t0: number, d: number) {
  const { q, tl } = c;
  const at = (f: number) => t0 + f * d;
  const cam = q(".x6-cam")[0];
  const trilho = q(".x6-trilho")[0];
  prepararPessoas(q);
  const M = [0, 0.3, 0.52, 0.76, 1];

  gsap.set(cam, { scale: 1.04 });
  camera(c, cam, at(0), d, { scale: 1, ease: "none" });
  for (let i = 1; i < 4; i++) if (trilho) tl.to(trilho, { x: -1920 * i, duration: 0.05 * d, ease: "power3.inOut" }, at(M[i] - 0.025));

  entra(c, linhas(q, ".x6-kicker"), at(0.01), 0.05 * d);
  entra(c, linhas(q, ".x6-tit"), at(0.02), 0.07 * d, 0.02 * d);
  sai(c, [...linhas(q, ".x6-kicker"), ...linhas(q, ".x6-tit")], at(0.26), 0.03 * d);
  legendasEmSequencia(c, "x6-leg", M, t0, d, 0.95);

  // 1 — o caminhão encosta; a empilhadeira retira um pallet da carreta
  const emp = q(".x6-empilhadeira")[0];
  const garfo = q(".x6-garfo")[0];
  const subidaCarreta = PALLET_CARRETA.base - (CHAO - 14);
  gsap.set(q(".xl-caminhao"), { x: -1500 });
  gsap.set(emp, { x: 1300 });
  gsap.set(garfo, { y: subidaCarreta });
  gsap.set(q(".x6-carga"), { opacity: 0 });
  gsap.set(q(".xl-pallet-carreta"), { opacity: 1 });
  tl.to(q(".xl-caminhao"), { x: 0, duration: 0.07 * d, ease: "power2.out" }, at(0));
  tl.to(emp, { x: 0, duration: 0.05 * d, ease: "power2.out" }, at(0.07));
  tl.set(q(".x6-carga"), { opacity: 1 }, at(0.12));
  tl.set(q(".xl-pallet-carreta"), { opacity: 0 }, at(0.12));
  tl.to(garfo, { y: subidaCarreta - 18, duration: 0.02 * d, ease: "power1.inOut" }, at(0.12));
  tl.to(emp, { x: 420, duration: 0.06 * d, ease: "power2.inOut" }, at(0.145));
  tl.to(garfo, { y: 0, duration: 0.03 * d, ease: "power1.inOut" }, at(0.205));
  tl.to(emp, { x: 1500, duration: 0.05 * d, ease: "power2.in" }, at(0.24));

  // 2 — uma caixa de cada SKU vai para o pallet de inspeção
  q(".x6-amostra").forEach((caixa, k) => {
    const x0 = 300 + k * 330 + 5 + 86 * 2;
    const dx = 1425 + k * 86 - x0;
    const dy = 180;
    tl.to(caixa, { keyframes: { x: [0, dx * 0.5, dx], y: [0, -110, dy] }, duration: 0.05 * d, ease: "power1.inOut" }, at(0.33 + k * 0.045));
  });
  andar(c, q(".x6-sep-b")[0], at(0.32), 0.15 * d, { x: 340 }, 9);

  // 3 — o pallet é colocado no piso da longarina "aguardando inspeção";
  //     o operador sai e o inspetor vem buscar as peças com o carrinho
  const op = q(".x6-op-rua")[0];
  const insp = q(".x6-insp-rua")[0];
  gsap.set(q(".x6-pallet-rua"), { x: 1500 });
  gsap.set(op, { x: 1500 });
  gsap.set(insp, { x: 1500 });
  gsap.set(q(".x6-op-rua-pessoa .xl-virar"), { scaleX: 1 });
  tl.to(q(".x6-pallet-rua"), { x: 0, duration: 0.07 * d, ease: "power1.inOut" }, at(0.53));
  andar(c, op, at(0.53), 0.07 * d, { x: 0 }, 8);
  virar(c, q(".x6-op-rua-pessoa")[0], at(0.605));
  andar(c, op, at(0.61), 0.04 * d, { x: 1500 }, 6);
  andar(c, insp, at(0.645), 0.045 * d, { x: 0 }, 6);
  const alvos = [
    [RUA.carrinhoX + 8, CHAO - 34],
    [RUA.carrinhoX + 84, CHAO - 34],
    [RUA.carrinhoX + 46, CHAO - 90],
  ];
  q(".x6-caixa-rua").forEach((cx, k) => {
    const dx = alvos[k][0] - (RUA.palletX + 8 + k * 76);
    const dy = alvos[k][1] - (CHAO - 22);
    tl.to(cx, { keyframes: { x: [0, dx * 0.5, dx], y: [0, -80, dy] }, duration: 0.018 * d, ease: "power1.inOut" }, at(0.69 + k * 0.012));
  });
  andar(c, insp, at(0.725), 0.035 * d, { x: -1500 }, 5);
  tl.to(q(".x6-caixa-rua"), { x: "-=1500", duration: 0.035 * d, ease: "power1.inOut" }, at(0.725));

  // 4 — o inspetor leva o carrinho até o laboratório
  gsap.set(q(".x6-inspetor"), { x: 1240, opacity: 1 });
  gsap.set(q(".x6-porta-luz"), { opacity: 0 });
  andar(c, q(".x6-inspetor")[0], at(0.77), 0.15 * d, { x: 430 }, 9);
  tl.to(q(".x6-porta-luz"), { opacity: 1, duration: 0.05 * d }, at(0.86));
  tl.to(q(".x6-inspetor"), { opacity: 0, duration: 0.04 * d }, at(0.94));
}

function cenaLiberacao(c: Ctx, t0: number, d: number) {
  const { q, tl } = c;
  const at = (f: number) => t0 + f * d;
  const cam = q(".x7-cam")[0];
  const trilho = q(".x7-trilho")[0];
  prepararPessoas(q);
  const M = [0, 0.5, 1];

  gsap.set(cam, { scale: 1.04 });
  camera(c, cam, at(0), d, { scale: 1, ease: "none" });
  if (trilho) tl.to(trilho, { x: -1920, duration: 0.07 * d, ease: "power3.inOut" }, at(0.465));

  entra(c, linhas(q, ".x7-kicker"), at(0.01), 0.06 * d);
  entra(c, linhas(q, ".x7-tit"), at(0.02), 0.08 * d, 0.02 * d);
  sai(c, [...linhas(q, ".x7-kicker"), ...linhas(q, ".x7-tit")], at(0.42), 0.04 * d);
  legendasEmSequencia(c, "x7-leg", M, t0, d, 0.95);

  // 1 — o pallet aprovado vai para o piso da longarina dos aprovados
  const op = q(".x7-op")[0];
  gsap.set(q(".x7-pallet"), { x: 1300 });
  gsap.set(op, { x: 1300 });
  gsap.set(q(".x7-op-pessoa .xl-virar"), { scaleX: 1 });
  gsap.set(q(".x7-check"), { opacity: 0, scale: 0.4, transformOrigin: "50% 50%" });
  gsap.set(q(".x7-selo"), { opacity: 0, scale: 1.6, transformOrigin: "50% 50%" });
  tl.to(q(".x7-pallet"), { x: 0, duration: 0.16 * d, ease: "power1.inOut" }, at(0.04));
  andar(c, op, at(0.04), 0.16 * d, { x: 0 }, 9);
  tl.to(q(".x7-check"), { opacity: 1, scale: 1, duration: 0.03 * d, stagger: 0.015 * d, ease: "back.out(2.5)" }, at(0.21));
  tl.to(q(".x7-selo"), { opacity: 1, scale: 1, duration: 0.04 * d, ease: "back.out(2)" }, at(0.27));
  virar(c, q(".x7-op-pessoa")[0], at(0.3));
  andar(c, op, at(0.31), 0.1 * d, { x: 1300 }, 6);

  // 2 — a empilhadeira guarda o pallet no endereço do CD
  const emp = q(".x7-empilhadeira")[0];
  const garfo = q(".x7-garfo")[0];
  gsap.set(emp, { x: 1300 });
  gsap.set(garfo, { y: -24 });
  tl.to(emp, { x: 0, duration: 0.16 * d, ease: "power2.inOut" }, at(0.52));
  tl.to(garfo, { y: ENDERECO.subida, duration: 0.12 * d, ease: "power2.inOut" }, at(0.7));
  tl.fromTo(q(".xl-endereco-livre rect"), { fill: "#f2c230" }, { fill: "#4ade80", duration: 0.04 * d, immediateRender: false }, at(0.84));
}

const CENAS: Record<CapituloId, (c: Ctx, t0: number, d: number) => void> = {
  abertura: cenaAbertura,
  recebimento: cenaRecebimento,
  liberacao: cenaLiberacao,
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
      // (opacidade 0,002 e não 0: com 0 o navegador pula a pintura e o aquecimento não vale)
      tl.set(cena, { visibility: "visible", opacity: 0.002 }, Math.max(0, t - sobrepor * 0.5 - aquecer));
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
