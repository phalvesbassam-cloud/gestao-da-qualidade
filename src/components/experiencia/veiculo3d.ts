// Abertura 3D: o "carro invisível".
// Só as peças de suspensão e direção (linha Nakata) aparecem, montadas num eixo
// dianteiro: as rodas giram como se o carro andasse, a suspensão trabalha com as
// ondulações da pista e o amortecedor — a peça principal — fica em destaque.
// Este módulo é carregado sob demanda (import dinâmico) só na aba Experiência.

import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { EstadoVeiculo, PecaId } from "./veiculo";

type Opcoes = { leve: boolean; reduzido: boolean; rotulos: HTMLElement | null };

const UP = new THREE.Vector3(0, 1, 0);
const _d = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _x = new THREE.Vector3(1, 0, 0);
const tmpA = new THREE.Vector3();

/** Posiciona um objeto (construído ao longo de Y, centrado) entre os pontos a e b. */
function ligar(obj: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3, comprimentoBase = 1, giro = 0) {
  _d.subVectors(b, a);
  const len = _d.length();
  obj.position.copy(a).addScaledVector(_d, 0.5);
  obj.quaternion.setFromUnitVectors(UP, _d.normalize());
  if (giro) obj.quaternion.multiply(_q.setFromAxisAngle(UP, giro));
  obj.scale.set(1, len / comprimentoBase, 1);
}

class Helice extends THREE.Curve<THREE.Vector3> {
  constructor(
    private r: number,
    private voltas: number,
    private altura: number,
  ) {
    super();
  }
  getPoint(t: number, alvo = new THREE.Vector3()) {
    const a = t * this.voltas * Math.PI * 2;
    return alvo.set(this.r * Math.cos(a), (t - 0.5) * this.altura, this.r * Math.sin(a));
  }
}

function sanfona(r1: number, r2: number, comp: number, dobras: number, seg = 24) {
  const pts: THREE.Vector2[] = [];
  const n = dobras * 2;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const base = r1 + (r2 - r1) * t;
    pts.push(new THREE.Vector2(i % 2 ? base * 0.78 : base, (t - 0.5) * comp));
  }
  return new THREE.LatheGeometry(pts, seg);
}

export function criarVeiculo(canvas: HTMLCanvasElement, estado: EstadoVeiculo, op: Opcoes) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !op.leve, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(1);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.setClearColor(0x000000, 0);

  const cena = new THREE.Scene();
  cena.fog = new THREE.Fog(0x050506, 3.2, 9);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  cena.environment = env;
  cena.environmentIntensity = 0.5;

  const camera = new THREE.PerspectiveCamera(30, 16 / 9, 0.05, 40);

  // Luzes: chave branca, contraluz vermelho e brilho vermelho no chão
  const chave = new THREE.DirectionalLight(0xffffff, 2.4);
  chave.position.set(2.2, 4, 3);
  cena.add(chave);
  const recorte = new THREE.SpotLight(0xff2a30, 60, 9, 0.7, 0.6, 1.4);
  recorte.position.set(-1.2, 1.8, -2.4);
  recorte.target.position.set(0.2, 0.4, 0);
  cena.add(recorte, recorte.target);
  const chaoVermelho = new THREE.PointLight(0xec1c24, 6, 3.2, 1.6);
  chaoVermelho.position.set(0.4, 0.12, 0.5);
  cena.add(chaoVermelho);
  const preenchimento = new THREE.HemisphereLight(0x9fb4ff, 0x120406, 0.35);
  cena.add(preenchimento);

  // Materiais
  const M = {
    cromo: new THREE.MeshStandardMaterial({ color: 0xe6e9ee, metalness: 1, roughness: 0.1 }),
    aco: new THREE.MeshStandardMaterial({ color: 0x9a9fa6, metalness: 1, roughness: 0.3 }),
    escuro: new THREE.MeshStandardMaterial({ color: 0x2b2d32, metalness: 0.75, roughness: 0.42 }),
    borracha: new THREE.MeshStandardMaterial({ color: 0x0f0f11, metalness: 0, roughness: 0.82 }),
    vermelho: new THREE.MeshPhysicalMaterial({ color: 0xc8141b, metalness: 0.3, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.2 }),
    disco: new THREE.MeshStandardMaterial({ color: 0xa3a8ae, metalness: 1, roughness: 0.36 }),
    fantasma: new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.06, wireframe: true, depthWrite: false }),
    contorno: new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.09, depthWrite: false }),
  };
  const corpoAmortecedor = new THREE.MeshPhysicalMaterial({ color: 0x0c0c0e, metalness: 0.35, roughness: 0.24, clearcoat: 1, clearcoatRoughness: 0.12, emissive: 0xec1c24, emissiveIntensity: 0 });
  const molaMat = new THREE.MeshPhysicalMaterial({ color: 0xc8141b, metalness: 0.4, roughness: 0.3, clearcoat: 1, emissive: 0xec1c24, emissiveIntensity: 0 });

  // Geometrias reutilizadas
  const seg = op.leve ? 14 : 28;
  const G = {
    cil: (r: number) => new THREE.CylinderGeometry(r, r, 1, seg),
    esfera: (r: number) => new THREE.SphereGeometry(r, seg, Math.round(seg / 2)),
  };

  const raiz = new THREE.Group();
  cena.add(raiz);

  type Cat = Exclude<PecaId, "mola" | "coxim" | "batente"> | "manga" | "barra";
  const containers = new Map<string, THREE.Group>();
  const OFFS: Record<Cat, (s: number) => THREE.Vector3> = {
    amortecedor: (s) => new THREE.Vector3(s * 0.18, 0.62, 0.05),
    bandeja: (s) => new THREE.Vector3(s * 0.28, -0.3, 0.16),
    pivo: (s) => new THREE.Vector3(s * 0.34, -0.42, 0.28),
    bieleta: (s) => new THREE.Vector3(s * 0.05, 0.45, 0.4),
    semieixo: () => new THREE.Vector3(0, -0.24, 0.62),
    cubo: (s) => new THREE.Vector3(s * 0.62, 0.02, 0.05),
    terminal: (s) => new THREE.Vector3(s * 0.22, 0.12, -0.45),
    caixa: () => new THREE.Vector3(0, 0.14, -0.7),
    manga: (s) => new THREE.Vector3(s * 0.36, 0.22, -0.05),
    barra: () => new THREE.Vector3(0, 0.36, 0.55),
  };
  const ORDEM: Cat[] = ["caixa", "barra", "bandeja", "pivo", "manga", "semieixo", "cubo", "terminal", "bieleta", "amortecedor"];
  function grupo(cat: Cat, s: number) {
    const k = `${cat}:${s}`;
    let g = containers.get(k);
    if (!g) {
      g = new THREE.Group();
      g.userData = { cat, s, off: OFFS[cat](s || 1) };
      raiz.add(g);
      containers.set(k, g);
    }
    return g;
  }
  const malha = (geo: THREE.BufferGeometry, mat: THREE.Material, pai: THREE.Object3D) => {
    const m = new THREE.Mesh(geo, mat);
    pai.add(m);
    return m;
  };

  // ── Caixa de direção (central) ───────────────────────────────────────────
  const gCaixa = grupo("caixa", 0);
  const RACK_Y = 0.4;
  const RACK_Z = -0.17;
  const tuboRack = malha(G.cil(0.032), M.escuro, gCaixa);
  ligar(tuboRack, new THREE.Vector3(-0.27, RACK_Y, RACK_Z), new THREE.Vector3(0.27, RACK_Y, RACK_Z));
  const pinhao = malha(G.cil(0.045), M.aco, gCaixa);
  ligar(pinhao, new THREE.Vector3(0.16, RACK_Y - 0.02, RACK_Z), new THREE.Vector3(0.12, RACK_Y + 0.16, RACK_Z + 0.06));
  const caixaCorpo = malha(new THREE.BoxGeometry(0.11, 0.08, 0.09), M.escuro, gCaixa);
  caixaCorpo.position.set(0.16, RACK_Y, RACK_Z);
  const coifasRack = [-1, 1].map((s) => {
    const c = malha(sanfona(0.034, 0.022, 0.13, 7), M.borracha, gCaixa);
    ligar(c, new THREE.Vector3(s * 0.27, RACK_Y, RACK_Z), new THREE.Vector3(s * 0.4, RACK_Y, RACK_Z), 0.13);
    return c;
  });
  void coifasRack;

  // ── Barra estabilizadora ─────────────────────────────────────────────────
  const gBarra = grupo("barra", 0);
  const E = (s: number) => new THREE.Vector3(s * 0.42, 0.5, 0.2);
  const curvaBarra = new THREE.CatmullRomCurve3([E(-1), new THREE.Vector3(-0.34, 0.46, 0.3), new THREE.Vector3(0, 0.45, 0.32), new THREE.Vector3(0.34, 0.46, 0.3), E(1)]);
  malha(new THREE.TubeGeometry(curvaBarra, 60, 0.012, 10), M.escuro, gBarra);

  // ── Transmissão (fantasma) ───────────────────────────────────────────────
  const transm = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.24, 0.3, 2, 2, 2), M.fantasma);
  transm.position.set(0, 0.32, 0.02);
  raiz.add(transm);

  // ── Lados ────────────────────────────────────────────────────────────────
  type Lado = ReturnType<typeof criarLado>;
  function criarLado(s: number) {
    const gB = grupo("bandeja", s);
    const gP = grupo("pivo", s);
    const gM = grupo("manga", s);
    const gC = grupo("cubo", s);
    const gS = grupo("semieixo", s);
    const gA = grupo("amortecedor", s);
    const gT = grupo("terminal", s);
    const gL = grupo("bieleta", s);

    // Bandeja (balança inferior em "A") — gira em torno do eixo interno
    const eixoBandeja = new THREE.Group();
    eixoBandeja.position.set(s * 0.26, 0.15, 0);
    gB.add(eixoBandeja);
    const p0 = new THREE.Vector3(0, 0, 0.16);
    const p1 = new THREE.Vector3(0, 0, -0.14);
    const pe = new THREE.Vector3(s * 0.36, 0, 0);
    for (const pi of [p0, p1]) {
      const viga = malha(new THREE.BoxGeometry(0.05, 1, 0.026), M.escuro, eixoBandeja);
      ligar(viga, pi, pe);
      const bucha = malha(G.cil(0.034), M.borracha, eixoBandeja);
      bucha.rotation.x = Math.PI / 2;
      bucha.scale.y = 0.06;
      bucha.position.copy(pi);
      const luva = malha(G.cil(0.014), M.aco, eixoBandeja);
      luva.rotation.x = Math.PI / 2;
      luva.scale.y = 0.075;
      luva.position.copy(pi);
    }
    const forma = new THREE.Shape([new THREE.Vector2(0.04, 0.12), new THREE.Vector2(0.3, 0.02), new THREE.Vector2(0.3, -0.02), new THREE.Vector2(0.04, -0.1)]);
    const chapa = malha(new THREE.ExtrudeGeometry(forma, { depth: 0.01, bevelEnabled: false }), M.escuro, eixoBandeja);
    chapa.rotation.x = Math.PI / 2;
    chapa.scale.x = s;
    chapa.position.y = 0.005;

    // Pivô
    const pivoEsfera = malha(G.esfera(0.032), M.aco, gP);
    const pivoCoifa = malha(new THREE.ConeGeometry(0.04, 0.05, seg), M.borracha, gP);
    const pivoPino = malha(G.cil(0.012), M.cromo, gP);

    // Manga de eixo + braço de direção
    const manga = malha(new THREE.BoxGeometry(0.07, 0.3, 0.09), M.escuro, gM);
    const braco = malha(new THREE.BoxGeometry(0.035, 1, 0.03), M.escuro, gM);

    // Cubo de roda + disco de freio + pneu fantasma (giram juntos)
    const roda = new THREE.Group();
    roda.rotation.order = "YXZ";
    gC.add(roda);
    const cubo = malha(new THREE.CylinderGeometry(0.068, 0.075, 0.08, seg), M.aco, roda);
    cubo.rotation.z = Math.PI / 2;
    const flange = malha(new THREE.CylinderGeometry(0.115, 0.115, 0.016, seg), M.aco, roda);
    flange.rotation.z = Math.PI / 2;
    flange.position.x = s * 0.045;
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const pino = malha(G.cil(0.008), M.cromo, roda);
      pino.rotation.z = Math.PI / 2;
      pino.scale.y = 0.06;
      pino.position.set(s * 0.07, Math.cos(a) * 0.072, Math.sin(a) * 0.072);
    }
    const tampa = malha(G.cil(0.032), M.cromo, roda);
    tampa.rotation.z = Math.PI / 2;
    tampa.scale.y = 0.03;
    tampa.position.x = s * 0.06;
    for (const dx of [0.022, -0.004]) {
      const d = malha(new THREE.CylinderGeometry(0.165, 0.165, 0.012, seg * 2), M.disco, roda);
      d.rotation.z = Math.PI / 2;
      d.position.x = s * dx;
    }
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      const v = malha(new THREE.BoxGeometry(0.014, 0.05, 0.008), M.escuro, roda);
      v.position.set(s * 0.009, Math.cos(a) * 0.13, Math.sin(a) * 0.13);
      v.rotation.x = -a;
    }
    const pneu = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.085, 10, 40), M.fantasma);
    pneu.rotation.y = Math.PI / 2;
    roda.add(pneu);
    const aro = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.008, 6, 40), M.fantasma);
    aro.rotation.y = Math.PI / 2;
    roda.add(aro);
    // pinça de freio (fixa na manga, não gira) — vermelha
    const pinca = malha(new THREE.BoxGeometry(0.06, 0.1, 0.07), M.vermelho, gC);

    // Semieixo: junta interna, eixo, coifas e junta externa
    const semi = new THREE.Group();
    gS.add(semi);
    const eixo = malha(G.cil(0.016), M.aco, semi);
    const juntaInt = malha(G.cil(0.05), M.escuro, semi);
    const juntaExt = malha(new THREE.CylinderGeometry(0.03, 0.05, 1, seg), M.aco, semi);
    const coifaInt = malha(sanfona(0.042, 0.02, 0.11, 5), M.borracha, semi);
    const coifaExt = malha(sanfona(0.02, 0.045, 0.11, 5), M.borracha, semi);

    // Amortecedor (peça principal): corpo, haste, molas, pratos, coxim
    const corpo = malha(G.cil(0.04), corpoAmortecedor, gA);
    const faixa = malha(G.cil(0.0415), M.vermelho, gA);
    const haste = malha(G.cil(0.011), M.cromo, gA);
    const suporte = malha(new THREE.BoxGeometry(0.07, 0.07, 0.06), M.escuro, gA);
    const pratoInf = malha(new THREE.CylinderGeometry(0.088, 0.075, 0.016, seg), M.escuro, gA);
    const pratoSup = malha(new THREE.CylinderGeometry(0.09, 0.09, 0.02, seg), M.escuro, gA);
    const coxim = malha(new THREE.CylinderGeometry(0.06, 0.07, 0.05, seg), M.borracha, gA);
    const ALT_MOLA = 0.3;
    const mola = malha(new THREE.TubeGeometry(new Helice(0.07, 5.5, ALT_MOLA), op.leve ? 220 : 420, 0.0095, 8), molaMat, gA);
    // batente + coifa: uma peça só (a coifa envolve o batente e protege a haste)
    const COIFA = 0.2;
    const coifa = malha(sanfona(0.034, 0.03, COIFA, 9), M.borracha, gA);

    // Terminal de direção + barra axial
    const barraAxial = malha(G.cil(0.011), M.cromo, gT);
    const terminal = malha(G.esfera(0.026), M.escuro, gT);
    const terminalCorpo = malha(G.cil(0.018), M.escuro, gT);

    // Bieleta
    const bieleta = malha(G.cil(0.009), M.aco, gL);
    const bieletaA = malha(G.esfera(0.021), M.escuro, gL);
    const bieletaB = malha(G.esfera(0.021), M.escuro, gL);

    const ancoras: Partial<Record<PecaId, THREE.Vector3>> = {};
    const v = () => new THREE.Vector3();
    const BJ = v(), K = v(), H = v(), B = v(), T = new THREE.Vector3(s * 0.55, 0.98, -0.06), dir = v(), topoCorpo = v();
    const D = new THREE.Vector3(s * 0.13, 0.3, 0.01);
    const molaMeio = v(), coifaMeio = v();
    const O = v(), P = v(), R = v(), W = v(), a1 = v(), a2 = v();

    function atualizar(y: number, giro: number, esterco: number) {
      const th = Math.asin(Math.max(-0.5, Math.min(0.5, y / 0.36)));
      eixoBandeja.rotation.z = s * th;
      BJ.set(s * (0.26 + 0.36 * Math.cos(th)), 0.15 + 0.36 * Math.sin(th), 0);
      K.set(BJ.x + s * 0.035, BJ.y + 0.17, 0);
      H.set(K.x + s * 0.075, K.y, 0);

      pivoEsfera.position.copy(BJ);
      pivoCoifa.position.set(BJ.x, BJ.y + 0.03, 0);
      pivoPino.position.set(BJ.x, BJ.y + 0.06, 0);
      pivoPino.scale.y = 0.06;

      manga.position.set(K.x - s * 0.005, K.y - 0.03, 0);
      manga.rotation.y = esterco;
      P.set(K.x - s * 0.015, K.y + 0.07, -0.155);
      ligar(braco, a1.set(K.x, K.y + 0.06, -0.02), P);

      roda.position.copy(H);
      roda.rotation.y = esterco;
      roda.rotation.x = giro * s;
      pinca.position.set(H.x - s * 0.005, H.y + 0.13, -0.06);

      // semieixo da transmissão até a manga, girando no próprio eixo
      O.set(K.x - s * 0.06, K.y, 0);
      _d.subVectors(O, D);
      const L = _d.length();
      const u = _d.clone().normalize();
      ligar(eixo, a1.copy(D).addScaledVector(u, 0.06), a2.copy(O).addScaledVector(u, -0.05), 1, giro);
      ligar(juntaInt, a1.copy(D).addScaledVector(u, -0.03), a2.copy(D).addScaledVector(u, 0.06), 1, giro);
      ligar(juntaExt, a1.copy(O).addScaledVector(u, -0.07), a2.copy(O).addScaledVector(u, 0.01), 1, giro);
      ligar(coifaInt, a1.copy(D).addScaledVector(u, 0.05), a2.copy(D).addScaledVector(u, 0.16), 0.11, giro);
      ligar(coifaExt, a1.copy(O).addScaledVector(u, -0.18), a2.copy(O).addScaledVector(u, -0.07), 0.11, giro);
      void L;

      // amortecedor: corpo preso na manga, haste presa no coxim (comprime com y)
      B.set(K.x - s * 0.035, K.y + 0.1, -0.03);
      dir.subVectors(T, B).normalize();
      topoCorpo.copy(B).addScaledVector(dir, 0.34);
      ligar(corpo, B, topoCorpo);
      ligar(faixa, a1.copy(B).addScaledVector(dir, 0.2), a2.copy(B).addScaledVector(dir, 0.212));
      ligar(haste, topoCorpo, T);
      suporte.position.copy(B);
      suporte.quaternion.setFromUnitVectors(UP, dir);
      const seat = a1.copy(B).addScaledVector(dir, 0.235);
      pratoInf.position.copy(seat);
      pratoInf.quaternion.setFromUnitVectors(UP, dir);
      const topo = a2.copy(T).addScaledVector(dir, -0.045);
      pratoSup.position.copy(topo);
      pratoSup.quaternion.setFromUnitVectors(UP, dir);
      coxim.position.copy(T);
      coxim.quaternion.setFromUnitVectors(UP, dir);
      ligar(mola, seat, topo, ALT_MOLA);
      const fimCoifa = tmpA.copy(topo).addScaledVector(dir, -0.03);
      ligar(coifa, topoCorpo, fimCoifa, COIFA);
      molaMeio.copy(seat).lerp(topo, 0.62);
      coifaMeio.copy(topoCorpo).lerp(fimCoifa, 0.35);

      // terminal e barra axial até a caixa
      R.set(s * 0.4 - esterco * 0.05, RACK_Y, RACK_Z);
      _d.subVectors(P, R).normalize();
      ligar(barraAxial, R, a1.copy(P).addScaledVector(_d, -0.06));
      terminal.position.copy(P);
      ligar(terminalCorpo, a1.copy(P).addScaledVector(_d, -0.07), P);

      // bieleta: da barra estabilizadora ao suporte no amortecedor
      W.copy(B).addScaledVector(dir, 0.14);
      W.z += 0.05;
      const e = E(s);
      ligar(bieleta, e, W);
      bieletaA.position.copy(e);
      bieletaB.position.copy(W);

      if (s < 0) ancoras.amortecedor = (ancoras.amortecedor ?? v()).copy(B).addScaledVector(dir, 0.1);
      if (s > 0) {
        ancoras.mola = (ancoras.mola ?? v()).copy(molaMeio).addScaledVector(_x, -0.07);
        ancoras.coxim = (ancoras.coxim ?? v()).copy(T).addScaledVector(dir, 0.02);
        ancoras.batente = (ancoras.batente ?? v()).copy(coifaMeio);
        ancoras.bandeja = (ancoras.bandeja ?? v()).set(s * 0.42, 0.15 + 0.16 * Math.sin(th), 0.08);
        ancoras.pivo = (ancoras.pivo ?? v()).copy(BJ);
        ancoras.bieleta = (ancoras.bieleta ?? v()).copy(e).lerp(W, 0.5);
        ancoras.semieixo = (ancoras.semieixo ?? v()).copy(D).lerp(O, 0.5);
        ancoras.cubo = (ancoras.cubo ?? v()).set(H.x + s * 0.06, H.y, H.z);
        ancoras.terminal = (ancoras.terminal ?? v()).copy(P);
        ancoras.caixa = (ancoras.caixa ?? v()).set(0.16, RACK_Y + 0.05, RACK_Z);
      }
    }
    return { atualizar, ancoras };
  }
  const lados: Lado[] = [criarLado(1), criarLado(-1)];

  // ── Carro invisível: contorno da carroceria e rodas traseiras fantasmas ──
  const contorno = new THREE.Group();
  raiz.add(contorno);
  const perfil = (x: number) =>
    new THREE.CatmullRomCurve3(
      [
        [0.95, 0.32], [0.98, 0.58], [0.6, 0.76], [0.15, 0.84], [-0.45, 1.24], [-1.3, 1.36], [-2.3, 1.3], [-2.85, 1.0], [-2.95, 0.5], [-2.9, 0.32],
      ].map(([z, y]) => new THREE.Vector3(x, y, z)),
    );
  for (const x of [-0.82, 0.82]) {
    contorno.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(perfil(x).getPoints(80)), M.contorno));
    for (const zc of [0]) {
      const arco: THREE.Vector3[] = [];
      for (let i = 0; i <= 30; i++) {
        const a = Math.PI * (i / 30);
        arco.push(new THREE.Vector3(x, 0.32 + Math.sin(a) * 0.38, zc + Math.cos(a) * 0.38));
      }
      contorno.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(arco), M.contorno));
    }
  }
  for (const [z, y] of [[0.95, 0.45], [0.6, 0.76], [-0.45, 1.24], [-1.3, 1.36], [-2.3, 1.3], [-2.9, 0.6]]) {
    contorno.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-0.82, y, z), new THREE.Vector3(0.82, y, z)]), M.contorno));
  }


  // ── Chão: piso escuro, grade em movimento, sombra de contato ─────────────
  const piso = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ color: 0x08080a, metalness: 0.5, roughness: 0.5 }));
  piso.rotation.x = -Math.PI / 2;
  cena.add(piso);
  const grade = new THREE.GridHelper(24, 48, 0x3a1013, 0x1a1b1f);
  (grade.material as THREE.Material).transparent = true;
  (grade.material as THREE.Material).opacity = 0.5;
  grade.position.y = 0.002;
  cena.add(grade);
  const sombraCv = document.createElement("canvas");
  sombraCv.width = sombraCv.height = 128;
  const sg = sombraCv.getContext("2d")!;
  const gr = sg.createRadialGradient(64, 64, 4, 64, 64, 64);
  gr.addColorStop(0, "rgba(0,0,0,0.75)");
  gr.addColorStop(1, "rgba(0,0,0,0)");
  sg.fillStyle = gr;
  sg.fillRect(0, 0, 128, 128);
  const sombra = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.4), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sombraCv), transparent: true, depthWrite: false }));
  sombra.rotation.x = -Math.PI / 2;
  sombra.position.y = 0.004;
  cena.add(sombra);
  // faixas da pista passando por baixo do carro
  const NF = 16;
  const faixas = new THREE.InstancedMesh(new THREE.BoxGeometry(0.05, 0.002, 0.5), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.25 }), NF * 2);
  cena.add(faixas);
  const _m = new THREE.Matrix4();

  // ── Laço de renderização ─────────────────────────────────────────────────
  const rotulos = op.rotulos ? Array.from(op.rotulos.querySelectorAll<HTMLElement>("[data-peca]")) : [];
  const cenaEl = canvas.closest(".xp-cena") as HTMLElement | null;
  const alvo = new THREE.Vector3(0.05, 0.52, 0.02);
  const proj = new THREE.Vector3();
  const tmp = new THREE.Vector3();
  let t = 0;
  let giro = 0;
  let ultimo = performance.now();
  let raf = 0;
  let larg = 0;
  let alt = 0;
  const vel = op.reduzido ? 0.7 : 1.7; // m/s da "pista"

  let proximaMedida = 0;
  function ajustarTamanho(agora: number) {
    if (agora < proximaMedida && larg) return; // mede no máximo 2x por segundo
    proximaMedida = agora + 500;
    const r = canvas.getBoundingClientRect();
    const cw = canvas.offsetWidth || r.width;
    // escala do palco (sem o zoom animado da câmera): largura na tela ÷ largura de layout,
    // arredondada para evitar realocar o buffer a cada pequena variação
    const escalaPalco = cw ? Math.round((r.width / cw) * 4) / 4 : 1;
    const dpr = Math.min(window.devicePixelRatio || 1, op.leve ? 1 : 1.25);
    let w = cw * Math.max(0.25, escalaPalco) * dpr;
    let h = (canvas.offsetHeight || r.height) * Math.max(0.25, escalaPalco) * dpr;
    const teto = op.leve ? 1600 : 2400; // limite de largura do buffer (TV 4K incluída)
    if (w > teto) {
      h *= teto / w;
      w = teto;
    }
    w = Math.max(2, Math.round(w));
    h = Math.max(2, Math.round(h));
    if (Math.abs(w - larg) > 8 || Math.abs(h - alt) > 8) {
      larg = w;
      alt = h;
      renderer.setSize(w, h, false);
    }
  }

  function quadro(agora: number) {
    raf = requestAnimationFrame(quadro);
    const visivel = (!cenaEl || cenaEl.style.visibility !== "hidden") && !document.hidden;
    const dt = Math.min(0.05, (agora - ultimo) / 1000);
    ultimo = agora;
    if (!visivel) return;
    ajustarTamanho(agora);
    t += dt;
    const vida = Math.min(1, Math.max(0, (estado.montagem - 0.6) / 0.4));
    const amp = op.reduzido ? 0.4 : 1;
    giro += (dt * vel * (0.15 + 0.85 * vida)) / 0.32;

    // montagem: peças chegam de posições "explodidas"
    containers.forEach((g) => {
      const i = ORDEM.indexOf(g.userData.cat as Cat);
      const k = Math.min(1, Math.max(0, (estado.montagem * 1.55 - i * 0.055) / 0.55));
      const e = 1 - Math.pow(1 - k, 3);
      g.position.copy(g.userData.off as THREE.Vector3).multiplyScalar(1 - e);
    });

    const ester = 0.07 * Math.sin(t * 0.55) * vida * amp;
    lados.forEach((l, i) => {
      const s = i === 0 ? 1 : -1;
      const y =
        vida * amp * (0.03 * Math.sin(t * 2.3 + s) + 0.018 * Math.sin(t * 5.1 + 2 * s) + 0.008 * Math.sin(t * 9.7 + s * 0.5));
      l.atualizar(y, giro, ester);
    });

    const ciclo = 12;
    for (let k = 0; k < NF * 2; k++) {
      const x = k < NF ? -1.3 : 1.3;
      const z = (((k % NF) * (ciclo / NF) + t * vel * vida) % ciclo) - ciclo / 2;
      _m.makeTranslation(x, 0.003, z);
      faixas.setMatrixAt(k, _m);
    }
    faixas.instanceMatrix.needsUpdate = true;
    grade.position.z = (t * vel * vida) % 0.5;

    // destaque do amortecedor
    const pulso = estado.destaque * (0.55 + 0.45 * Math.sin(t * 3));
    corpoAmortecedor.emissiveIntensity = pulso * 0.35;
    molaMat.emissiveIntensity = pulso * 0.5;

    // câmera em órbita
    const d = estado.distancia;
    camera.position.set(alvo.x + d * Math.sin(estado.orbita), alvo.y + estado.altura, alvo.z + d * Math.cos(estado.orbita));
    camera.lookAt(alvo);
    const cw = canvas.clientWidth || 1;
    const ch = canvas.clientHeight || 1;
    camera.aspect = cw / ch;
    camera.setViewOffset(cw, ch, -estado.deslocX * cw, 0, cw, ch);
    camera.updateProjectionMatrix();
    renderer.toneMappingExposure = 0.15 + estado.luz * 1.05;
    recorte.intensity = 60 * estado.luz;
    chaoVermelho.intensity = 6 * estado.luz;

    renderer.render(cena, camera);

    // rótulos das peças (lado direito)
    if (rotulos.length) {
      const W = op.rotulos!.offsetWidth;
      const Hh = op.rotulos!.offsetHeight;
      for (const el of rotulos) {
        const id = el.dataset.peca as PecaId;
        const ladoIdx = id === "amortecedor" ? 1 : 0;
        const a = lados[ladoIdx].ancoras[id];
        if (!a) continue;
        const cat = id === "mola" || id === "coxim" || id === "batente" ? "amortecedor" : id;
        const g = containers.get(`${cat}:${id === "caixa" ? 0 : ladoIdx ? -1 : 1}`);
        tmp.copy(a);
        if (g) tmp.add(g.position);
        proj.copy(tmp).project(camera);
        const px = ((proj.x + 1) / 2) * W;
        el.style.transform = `translate(${px}px, ${((1 - proj.y) / 2) * Hh}px)`;
        const esq = el.dataset.forca === "esq" || (el.dataset.forca !== "dir" && px > W * 0.7) ? "1" : "0";
        if (el.dataset.esq !== esq) el.dataset.esq = esq;
      }
    }
  }
  raf = requestAnimationFrame(quadro);

  return {
    dispose() {
      cancelAnimationFrame(raf);
      cena.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose?.();
      });
      Object.values(M).forEach((m) => m.dispose());
      corpoAmortecedor.dispose();
      molaMat.dispose();
      env.dispose();
      pmrem.dispose();
      renderer.dispose();
    },
  };
}
