// Abertura 3D: o "carro invisível".
// Só as peças de suspensão e direção (linha Nakata) aparecem, montadas num eixo
// dianteiro: as rodas giram como se o carro andasse, a suspensão trabalha com as
// ondulações da pista e o amortecedor — a peça principal — fica em destaque.
// Este módulo é carregado sob demanda (import dinâmico) só na aba Experiência.

import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { EstadoVeiculo, PecaId } from "./veiculo";
import { etiquetaCurva } from "./etiqueta3d";
import { criarAjusteQualidade } from "./desempenho3d";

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

const _z = new THREE.Vector3(0, 0, 1);
/** Abraçadeira/anel em volta de um eixo (centro c, direção u). */
function orientarAnel(obj: THREE.Object3D, c: THREE.Vector3, u: THREE.Vector3) {
  obj.position.copy(c);
  obj.quaternion.setFromUnitVectors(_z, u);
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
  cena.fog = new THREE.Fog(0x06070a, 9, 62);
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
    aluminio: new THREE.MeshStandardMaterial({ color: 0xc6cad0, metalness: 0.7, roughness: 0.38 }),
    pretoFosco: new THREE.MeshStandardMaterial({ color: 0x16171a, metalness: 0.45, roughness: 0.5 }),
    couro: new THREE.MeshStandardMaterial({ color: 0x1b1b1e, metalness: 0.05, roughness: 0.72 }),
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

  // ── Caixa de direção hidráulica (central) + coluna até o volante ───────
  const gCaixa = grupo("caixa", 0);
  const RACK_Y = 0.4;
  const RACK_Z = -0.17;
  const RV = (x: number, dy = 0, dz = 0) => new THREE.Vector3(x, RACK_Y + dy, RACK_Z + dz);
  // carcaça de alumínio: tubo da cremalheira + cilindro de assistência
  ligar(malha(G.cil(0.025), M.aluminio, gCaixa), RV(-0.275), RV(0.275));
  ligar(malha(G.cil(0.034), M.aluminio, gCaixa), RV(-0.21), RV(0.03));
  for (const x of [-0.21, 0.03]) {
    const aba = malha(new THREE.CylinderGeometry(0.039, 0.039, 0.014, seg), M.aluminio, gCaixa);
    aba.rotation.z = Math.PI / 2;
    aba.position.copy(RV(x));
  }
  // corpo da válvula / pinhão
  const valvula = malha(new THREE.BoxGeometry(0.085, 0.075, 0.08), M.aluminio, gCaixa);
  valvula.position.copy(RV(0.15, 0.005, 0.005));
  ligar(malha(G.cil(0.032), M.aluminio, gCaixa), RV(0.15, 0.02, 0.01), RV(0.14, 0.1, 0.035));
  ligar(malha(G.cil(0.013), M.aco, gCaixa), RV(0.14, 0.1, 0.035), new THREE.Vector3(0.13, 0.565, -0.125));
  // fixações na carroceria: bucha de borracha + abraçadeira com orelhas
  for (const x of [-0.235, 0.075]) {
    const bucha = malha(new THREE.CylinderGeometry(0.036, 0.036, 0.04, seg), M.borracha, gCaixa);
    bucha.rotation.z = Math.PI / 2;
    bucha.position.copy(RV(x));
    const abr = malha(new THREE.BoxGeometry(0.046, 0.012, 0.12), M.aco, gCaixa);
    abr.position.copy(RV(x, 0.036));
  }
  // tubos de pressão (aço) da válvula até o cilindro, e mangueiras para a bomba
  const tubo = (pts: number[][], r: number, mat: THREE.Material) =>
    malha(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z))), 48, r, 6), mat, gCaixa);
  tubo([[0.13, RACK_Y + 0.04, RACK_Z + 0.03], [0.06, RACK_Y + 0.045, RACK_Z + 0.04], [-0.1, RACK_Y + 0.042, RACK_Z + 0.038], [-0.19, RACK_Y + 0.03, RACK_Z + 0.03]], 0.0045, M.aco);
  tubo([[0.13, RACK_Y + 0.03, RACK_Z + 0.045], [0.08, RACK_Y + 0.035, RACK_Z + 0.05], [0.02, RACK_Y + 0.03, RACK_Z + 0.04]], 0.0045, M.aco);
  tubo([[0.18, RACK_Y + 0.03, RACK_Z - 0.02], [0.26, RACK_Y + 0.12, RACK_Z - 0.12], [0.36, RACK_Y + 0.22, RACK_Z - 0.3]], 0.008, M.borracha);
  tubo([[0.18, RACK_Y + 0.01, RACK_Z - 0.03], [0.28, RACK_Y + 0.08, RACK_Z - 0.16], [0.4, RACK_Y + 0.16, RACK_Z - 0.32]], 0.008, M.borracha);
  // coifas sanfonadas nas pontas (protegem a cremalheira)
  for (const s of [-1, 1]) {
    const c = malha(sanfona(0.034, 0.015, 0.15, 10), M.borracha, gCaixa);
    ligar(c, RV(s * 0.275), RV(s * 0.425), 0.15);
    for (const [x, r] of [
      [0.282, 0.035],
      [0.418, 0.016],
    ]) {
      const anel = malha(new THREE.TorusGeometry(r, 0.0035, 6, 24), M.aco, gCaixa);
      orientarAnel(anel, RV(s * x), _x);
    }
  }
  // coluna de direção: eixo intermediário com duas cruzetas, coluna e volante
  const J1 = new THREE.Vector3(0.13, 0.57, -0.125);
  const J2 = new THREE.Vector3(0.25, 0.8, -0.56);
  const C1 = new THREE.Vector3(0.35, 0.99, -0.93);
  const cruzeta = (c: THREE.Vector3) => {
    malha(G.esfera(0.016), M.aco, gCaixa).position.copy(c);
    const a = malha(new THREE.BoxGeometry(0.044, 0.009, 0.009), M.aco, gCaixa);
    a.position.copy(c);
    const b = malha(new THREE.BoxGeometry(0.009, 0.009, 0.044), M.aco, gCaixa);
    b.position.copy(c);
  };
  cruzeta(J1);
  cruzeta(J2);
  const meioEixo = J1.clone().lerp(J2, 0.5);
  ligar(malha(G.cil(0.0105), M.aco, gCaixa), J1, meioEixo.clone().lerp(J2, 0.2));
  ligar(malha(G.cil(0.015), M.pretoFosco, gCaixa), meioEixo, J2);
  const dirCol = C1.clone().sub(J2).normalize();
  ligar(malha(G.cil(0.013), M.aco, gCaixa), J2, J2.clone().addScaledVector(dirCol, 0.05));
  ligar(malha(G.cil(0.029), M.pretoFosco, gCaixa), J2.clone().addScaledVector(dirCol, 0.05), C1);
  const suporteCol = malha(new THREE.BoxGeometry(0.1, 0.09, 0.07), M.escuro, gCaixa);
  suporteCol.position.copy(J2).lerp(C1, 0.55);
  suporteCol.quaternion.setFromUnitVectors(UP, dirCol);
  const alavanca = malha(G.cil(0.006), M.pretoFosco, gCaixa);
  const baseAlav = C1.clone().addScaledVector(dirCol, -0.06);
  ligar(alavanca, baseAlav, baseAlav.clone().add(new THREE.Vector3(-0.11, -0.01, 0.01)));
  const volanteBase = new THREE.Group();
  volanteBase.position.copy(C1).addScaledVector(dirCol, 0.03);
  volanteBase.quaternion.setFromUnitVectors(UP, dirCol);
  gCaixa.add(volanteBase);
  const volante = new THREE.Group();
  volanteBase.add(volante);
  const aro = malha(new THREE.TorusGeometry(0.185, 0.017, 10, 48), M.couro, volante);
  aro.rotation.x = Math.PI / 2;
  aro.position.y = 0.04;
  const miolo = malha(new THREE.CylinderGeometry(0.07, 0.078, 0.05, seg), M.pretoFosco, volante);
  miolo.position.y = 0.045;
  for (const a of [0, Math.PI, -Math.PI / 2]) {
    const raio = malha(new THREE.BoxGeometry(0.13, 0.014, 0.04), M.pretoFosco, volante);
    raio.position.set(Math.cos(a) * 0.125, 0.038, Math.sin(a) * 0.125);
    raio.rotation.y = -a;
  }

  // ── Barra estabilizadora (presa na carroceria; as pontas recebem as bieletas)
  const gBarra = grupo("barra", 0);
  const E = (s: number) => new THREE.Vector3(s * 0.585, 0.29, 0.1);
  // Trecho central (fica preso nas buchas) + dois braços que giram em torno do
  // eixo da barra (torção): a ponta sobe e desce junto com a roda, e a bieleta,
  // que é rígida, só acompanha — nunca muda de comprimento.
  const curvaCentro = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.31, 0.25, 0.28),
    new THREE.Vector3(0, 0.25, 0.3),
    new THREE.Vector3(0.31, 0.25, 0.28),
  ]);
  malha(new THREE.TubeGeometry(curvaCentro, 40, 0.013, 10), M.escuro, gBarra);
  const PIVO_BARRA = (s: number) => new THREE.Vector3(s * 0.29, 0.25, 0.28);
  const bracosBarra = new Map<number, { g: THREE.Group; r: number; fase0: number; rel: THREE.Vector3 }>();
  for (const s of [-1, 1]) {
    const piv = PIVO_BARRA(s);
    const g = new THREE.Group();
    g.position.copy(piv);
    gBarra.add(g);
    const curvaBraco = new THREE.CatmullRomCurve3(
      [piv.clone(), new THREE.Vector3(s * 0.34, 0.25, 0.278), new THREE.Vector3(s * 0.5, 0.272, 0.2), E(s)].map((q) => q.sub(piv)),
    );
    malha(new THREE.TubeGeometry(curvaBraco, 40, 0.013, 10), M.escuro, g);
    // olhal achatado na ponta do braço, onde entra o pino da bieleta
    const olhal = malha(new THREE.CylinderGeometry(0.022, 0.022, 0.016, seg), M.escuro, g);
    olhal.rotation.z = Math.PI / 2;
    const rel = E(s).sub(piv);
    olhal.position.copy(rel);
    bracosBarra.set(s, { g, r: Math.hypot(rel.y, rel.z), fase0: Math.atan2(rel.y, rel.z), rel });
  }
  for (const s of [-1, 1]) {
    // bucha de borracha + abraçadeira que prendem a barra na carroceria
    const bucha = malha(new THREE.BoxGeometry(0.05, 0.042, 0.048), M.borracha, gBarra);
    bucha.position.set(s * 0.3, 0.251, 0.28);
    const abr = malha(new THREE.BoxGeometry(0.07, 0.01, 0.056), M.aco, gBarra);
    abr.position.set(s * 0.3, 0.276, 0.28);
  }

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
    // semieixo: flange + tulipa (junta interna), coifas com abraçadeiras, eixo preto,
    // junta homocinética externa (campânula de aço) e ponta estriada
    const eixo = malha(G.cil(0.0125), M.pretoFosco, semi);
    const flangeSemi = new THREE.Group();
    semi.add(flangeSemi);
    malha(new THREE.CylinderGeometry(0.056, 0.056, 0.012, seg), M.aco, flangeSemi);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const par = malha(new THREE.CylinderGeometry(0.0065, 0.0065, 0.009, 6), M.escuro, flangeSemi);
      par.position.set(Math.cos(a) * 0.045, 0.01, Math.sin(a) * 0.045);
    }
    const tulipa = malha(
      new THREE.LatheGeometry(
        [[0, -0.035], [0.043, -0.035], [0.044, 0.0], [0.04, 0.022], [0.03, 0.035], [0, 0.035]].map(([r, y]) => new THREE.Vector2(r, y)),
        seg,
      ),
      M.aco,
      semi,
    );
    const campanula = malha(
      new THREE.LatheGeometry(
        [[0, -0.04], [0.045, -0.04], [0.047, -0.03], [0.051, -0.008], [0.049, 0.012], [0.04, 0.028], [0.022, 0.038], [0, 0.04]].map(
          ([r, y]) => new THREE.Vector2(r, y),
        ),
        seg,
      ),
      M.aco,
      semi,
    );
    const ponta = malha(G.cil(0.014), M.aco, semi);
    const coifaInt = malha(sanfona(0.032, 0.016, 0.1, 5), M.borracha, semi);
    const coifaExt = malha(sanfona(0.016, 0.044, 0.12, 6), M.borracha, semi);
    const abracadeiras = [0.033, 0.017, 0.017, 0.045].map((r) => malha(new THREE.TorusGeometry(r, 0.0035, 6, 24), M.aco, semi));

    // Amortecedor (peça principal): corpo, haste, molas, pratos, coxim
    const corpo = malha(G.cil(0.04), corpoAmortecedor, gA);
    const faixa = malha(G.cil(0.0415), M.vermelho, gA);
    const etiqueta = etiquetaCurva(0.0412, 0.068);
    gA.add(etiqueta);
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

    // Barra axial (sai da coifa da caixa) + terminal de direção com pivô
    const barraAxial = malha(G.cil(0.0105), M.aco, gT);
    const contraPorca = malha(new THREE.CylinderGeometry(0.016, 0.016, 0.012, 6), M.aco, gT);
    const terminalCorpo = malha(G.cil(0.017), M.escuro, gT);
    const terminal = malha(new THREE.CylinderGeometry(0.025, 0.025, 0.034, seg), M.escuro, gT);
    const terminalCoifa = malha(new THREE.ConeGeometry(0.022, 0.026, seg), M.borracha, gT);
    const terminalPino = malha(new THREE.CylinderGeometry(0.0055, 0.008, 0.04, 12), M.cromo, gT);
    const terminalPorca = malha(new THREE.CylinderGeometry(0.011, 0.011, 0.01, 6), M.aco, gT);

    // Bieleta: haste com pivô esférico nas duas pontas (caixa do pivô, coifa,
    // pino roscado e porca), ligando a ponta da barra ao suporte do amortecedor
    const bieleta = malha(G.cil(0.0075), M.aco, gL);
    const caixaPivo = [0, 1].map(() => malha(G.cil(0.019), M.escuro, gL));
    const coifaPivo = [0, 1].map(() => malha(sanfona(0.017, 0.01, 0.032, 3), M.borracha, gL));
    const pinoPivo = [0, 1].map(() => {
      const m = malha(new THREE.CylinderGeometry(0.0065, 0.0065, 0.06, 12), M.cromo, gL);
      m.rotation.z = Math.PI / 2;
      return m;
    });
    const porcaPivo = [0, 1].map(() => {
      const m = malha(new THREE.CylinderGeometry(0.013, 0.013, 0.011, 6), M.aco, gL);
      m.rotation.z = Math.PI / 2;
      return m;
    });
    // suporte soldado no corpo do amortecedor (recebe o pino de cima)
    const suporteBieleta = malha(new THREE.BoxGeometry(0.01, 1, 0.034), M.escuro, gA);

    const ancoras: Partial<Record<PecaId, THREE.Vector3>> = {};
    const v = () => new THREE.Vector3();
    const BJ = v(), K = v(), H = v(), B = v(), T = new THREE.Vector3(s * 0.55, 0.98, -0.06), dir = v(), topoCorpo = v();
    const D = new THREE.Vector3(s * 0.13, 0.3, 0.01);
    const molaMeio = v(), coifaMeio = v();
    const O = v(), P = v(), R = v(), W = v(), S = v(), u2 = v(), a1 = v(), a2 = v(), e = v();
    const bracoBarra = bracosBarra.get(s)!;
    const pivoBarra = PIVO_BARRA(s);
    let compBieleta = 0; // comprimento fixo da bieleta (medido na posição de repouso)
    let faseBraco = bracoBarra.fase0;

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
      roda.rotation.x = giro;
      pinca.position.set(H.x - s * 0.005, H.y + 0.13, -0.06);

      // semieixo da transmissão até a manga, girando no próprio eixo
      O.set(K.x - s * 0.06, K.y, 0);
      _d.subVectors(O, D);
      const L = _d.length();
      const u = _d.clone().normalize();
      ligar(flangeSemi, a1.copy(D).addScaledVector(u, -0.048), a2.copy(D).addScaledVector(u, -0.036), 0.012, giro);
      ligar(tulipa, a1.copy(D).addScaledVector(u, -0.035), a2.copy(D).addScaledVector(u, 0.035), 0.07, giro);
      ligar(coifaInt, a1.copy(D).addScaledVector(u, 0.03), a2.copy(D).addScaledVector(u, 0.13), 0.1, giro);
      ligar(eixo, a1.copy(D).addScaledVector(u, 0.12), a2.copy(O).addScaledVector(u, -0.19), 1, giro);
      ligar(coifaExt, a1.copy(O).addScaledVector(u, -0.2), a2.copy(O).addScaledVector(u, -0.08), 0.12, giro);
      ligar(campanula, a1.copy(O).addScaledVector(u, -0.08), O, 0.08, giro);
      ligar(ponta, O, a2.copy(O).addScaledVector(u, 0.06), 1, giro);
      orientarAnel(abracadeiras[0], a1.copy(D).addScaledVector(u, 0.035), u);
      orientarAnel(abracadeiras[1], a1.copy(D).addScaledVector(u, 0.125), u);
      orientarAnel(abracadeiras[2], a1.copy(O).addScaledVector(u, -0.195), u);
      orientarAnel(abracadeiras[3], a1.copy(O).addScaledVector(u, -0.085), u);
      void L;

      // amortecedor: corpo preso na manga, haste presa no coxim (comprime com y)
      B.set(K.x - s * 0.035, K.y + 0.1, -0.03);
      dir.subVectors(T, B).normalize();
      topoCorpo.copy(B).addScaledVector(dir, 0.34);
      ligar(corpo, B, topoCorpo);
      ligar(faixa, a1.copy(B).addScaledVector(dir, 0.2), a2.copy(B).addScaledVector(dir, 0.212));
      ligar(etiqueta, a1.copy(B).addScaledVector(dir, 0.055), a2.copy(B).addScaledVector(dir, 0.123), 0.068);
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
      R.set(s * 0.42 - esterco * 0.05, RACK_Y, RACK_Z);
      _d.subVectors(P, R).normalize();
      ligar(barraAxial, R, a1.copy(P).addScaledVector(_d, -0.07));
      contraPorca.position.copy(P).addScaledVector(_d, -0.085);
      contraPorca.quaternion.setFromUnitVectors(UP, _d);
      ligar(terminalCorpo, a1.copy(P).addScaledVector(_d, -0.08), a2.copy(P).addScaledVector(_d, -0.012));
      terminal.position.copy(P);
      terminalCoifa.position.set(P.x, P.y + 0.029, P.z);
      terminalPino.position.set(P.x, P.y + 0.05, P.z);
      terminalPorca.position.set(P.x, P.y + 0.072, P.z);

      // bieleta: sobe da ponta da barra estabilizadora até o suporte no amortecedor
      S.copy(B).addScaledVector(dir, 0.175);
      W.set(S.x - s * 0.03, S.y, 0.1);
      ligar(suporteBieleta, S, W);
      if (!compBieleta) compBieleta = W.distanceTo(E(s));
      // ângulo do braço da barra que mantém a bieleta com o mesmo comprimento:
      // a·sen(φ) + b·cos(φ) = C  →  φ = asen(C/R) − ψ (escolhe a solução mais próxima)
      {
        const { r, rel } = bracoBarra;
        const a = W.y - pivoBarra.y;
        const b = W.z - pivoBarra.z;
        const dx = W.x - (pivoBarra.x + rel.x);
        const C = (a * a + b * b + r * r - compBieleta * compBieleta + dx * dx) / (2 * r);
        const Rr = Math.hypot(a, b);
        const psi = Math.atan2(b, a);
        const base = Math.asin(Math.max(-1, Math.min(1, C / Rr)));
        const dif = (x: number) => Math.abs(Math.atan2(Math.sin(x - faseBraco), Math.cos(x - faseBraco)));
        const f1 = base - psi;
        const f2 = Math.PI - base - psi;
        faseBraco = dif(f1) <= dif(f2) ? f1 : f2;
        bracoBarra.g.rotation.x = bracoBarra.fase0 - faseBraco;
        e.set(pivoBarra.x + rel.x, pivoBarra.y + r * Math.sin(faseBraco), pivoBarra.z + r * Math.cos(faseBraco));
      }
      u2.subVectors(W, e).normalize();
      ligar(bieleta, a1.copy(e).addScaledVector(u2, 0.045), a2.copy(W).addScaledVector(u2, -0.045));
      [e, W].forEach((ponta, k) => {
        const sentido = k === 0 ? 1 : -1;
        ligar(caixaPivo[k], a1.copy(ponta).addScaledVector(u2, -0.014 * sentido), a2.copy(ponta).addScaledVector(u2, 0.024 * sentido));
        ligar(coifaPivo[k], a1.copy(ponta).addScaledVector(u2, 0.016 * sentido), a2.copy(ponta).addScaledVector(u2, 0.048 * sentido), 0.032);
        pinoPivo[k].position.copy(ponta);
        porcaPivo[k].position.set(ponta.x + s * (k === 0 ? 0.026 : -0.026), ponta.y, ponta.z);
      });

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


  // ── Rua à noite: asfalto, calçadas, postes, prédios e trânsito ──────────
  // O carro anda de verdade: a rua inteira passa por baixo dele (percurso em metros).
  const rua = criarRua();
  function criarRua() {
    const X0 = -2.2; // meio-fio da direita (o carro vai na faixa da direita)
    const X1 = 5.8; // meio-fio da esquerda (mão contrária)
    const LARG = X1 - X0;
    const COMP = 90;
    const ZF = 12; // a rua começa atrás da câmera
    const ZC = ZF - COMP / 2;
    const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const descartar: { dispose(): void }[] = [];
    const tex = (cv: HTMLCanvasElement, rx: number, ry: number) => {
      const t = new THREE.CanvasTexture(cv);
      t.colorSpace = THREE.SRGBColorSpace;
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(rx, ry);
      t.anisotropy = aniso;
      descartar.push(t);
      return t;
    };
    const tela = (w: number, h: number) => {
      const cv = document.createElement("canvas");
      cv.width = w;
      cv.height = h;
      return [cv, cv.getContext("2d")!] as const;
    };
    const ruido = (g: CanvasRenderingContext2D, w: number, h: number, n: number, base: number, var_: number) => {
      for (let i = 0; i < n; i++) {
        const v = (base + Math.random() * var_) | 0;
        g.fillStyle = `rgba(${v},${v},${v + 2},${0.3 + Math.random() * 0.5})`;
        g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2);
      }
    };

    // asfalto (um ladrilho = 8 m de rua) com faixas pintadas
    const [cvA, a] = tela(512, 512);
    a.fillStyle = "#242528";
    a.fillRect(0, 0, 512, 512);
    ruido(a, 512, 512, 14000, 22, 44);
    for (let i = 0; i < 16; i++) {
      const gx = Math.random() * 512;
      const gy = Math.random() * 512;
      const gr = a.createRadialGradient(gx, gy, 0, gx, gy, 30 + Math.random() * 70);
      gr.addColorStop(0, `rgba(0,0,0,${0.12 + Math.random() * 0.15})`);
      gr.addColorStop(1, "rgba(0,0,0,0)");
      a.fillStyle = gr;
      a.fillRect(0, 0, 512, 512);
    }
    const px = (x: number) => ((x - X0) / LARG) * 512;
    const lw = (0.13 / LARG) * 512;
    a.fillStyle = "rgba(232,232,226,.88)";
    a.fillRect(px(-2.02), 0, lw, 512);
    a.fillRect(px(5.49), 0, lw, 512);
    a.fillStyle = "rgba(236,182,36,.92)"; // faixa central amarela (mão dupla), tracejada
    a.fillRect(px(1.74), 0, lw, 0.42 * 512);
    a.fillRect(px(1.92), 0, lw, 0.42 * 512);
    ruido(a, 512, 512, 2500, 10, 30);
    const texA = tex(cvA, 1, COMP / 8);
    texA.wrapS = THREE.ClampToEdgeWrapping;
    const asfalto = new THREE.Mesh(
      new THREE.PlaneGeometry(LARG, COMP),
      // Phong: brilho de asfalto à noite com custo bem menor que o PBR (a rua ocupa meia tela)
      new THREE.MeshPhongMaterial({ map: texA, color: 0x8e8e8e, specular: 0x2a2a2a, shininess: 28 }),
    );
    asfalto.rotation.x = -Math.PI / 2;
    asfalto.position.set(X0 + LARG / 2, 0, ZC);
    cena.add(asfalto);

    // calçadas de concreto com juntas + meio-fio
    const [cvC, c] = tela(256, 256);
    c.fillStyle = "#4a4b4f";
    c.fillRect(0, 0, 256, 256);
    ruido(c, 256, 256, 5000, 50, 50);
    c.fillStyle = "rgba(0,0,0,.55)";
    c.fillRect(0, 0, 256, 3);
    c.fillRect(0, 128, 256, 3);
    c.fillRect(126, 0, 3, 256);
    const texC = tex(cvC, 1, COMP / 3.2);
    const matCalcada = new THREE.MeshLambertMaterial({ map: texC, color: 0x9a9a9a });
    const matGuia = new THREE.MeshLambertMaterial({ color: 0x6d6f74 });
    const matChao = new THREE.MeshLambertMaterial({ color: 0x0b0c0f });
    descartar.push(matCalcada, matGuia, matChao);
    for (const [xc, xg] of [
      [X0 - 1.6, X0 - 0.08],
      [X1 + 1.6, X1 + 0.08],
    ]) {
      const cal = new THREE.Mesh(new THREE.PlaneGeometry(3.2, COMP), matCalcada);
      cal.rotation.x = -Math.PI / 2;
      cal.position.set(xc, 0.15, ZC);
      cena.add(cal);
      const guia = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, COMP), matGuia);
      guia.position.set(xg, 0.08, ZC);
      cena.add(guia);
    }
    const chao = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), matChao);
    chao.rotation.x = -Math.PI / 2;
    chao.position.y = -0.01;
    cena.add(chao);

    // sombra de contato do carro
    const [cvS, sg] = tela(128, 128);
    const gr = sg.createRadialGradient(64, 64, 4, 64, 64, 64);
    gr.addColorStop(0, "rgba(0,0,0,0.8)");
    gr.addColorStop(1, "rgba(0,0,0,0)");
    sg.fillStyle = gr;
    sg.fillRect(0, 0, 128, 128);
    const texS = new THREE.CanvasTexture(cvS);
    descartar.push(texS);
    const sombra = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 4.6), new THREE.MeshBasicMaterial({ map: texS, transparent: true, depthWrite: false }));
    sombra.rotation.x = -Math.PI / 2;
    sombra.position.set(0, 0.004, -1);
    cena.add(sombra);

    // brilho radial (cabeça do poste, faróis, poça de luz no asfalto)
    const [cvG, gg] = tela(128, 128);
    const brilhoG = gg.createRadialGradient(64, 64, 0, 64, 64, 64);
    brilhoG.addColorStop(0, "rgba(255,255,255,1)");
    brilhoG.addColorStop(0.25, "rgba(255,255,255,.45)");
    brilhoG.addColorStop(1, "rgba(255,255,255,0)");
    gg.fillStyle = brilhoG;
    gg.fillRect(0, 0, 128, 128);
    const texG = new THREE.CanvasTexture(cvG);
    descartar.push(texG);

    // postes de iluminação (dois lados, alternados)
    const SP = 15;
    const NP = COMP / SP;
    const LADOS = [
      { poste: X0 - 0.55, cabeca: X0 + 0.75 },
      { poste: X1 + 0.55, cabeca: X1 - 0.75 },
    ];
    const matPoste = new THREE.MeshLambertMaterial({ color: 0x3a3d42 });
    const matLampada = new THREE.MeshStandardMaterial({ color: 0x222222, emissive: 0xffe0b0, emissiveIntensity: 4 });
    const matPoca = new THREE.MeshBasicMaterial({ map: texG, color: 0xffc070, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false });
    descartar.push(matPoste, matLampada, matPoca);
    const ALT = 5.2;
    const postes = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.06, 0.085, ALT, 10), matPoste, NP * 2);
    const bracos = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.06, 0.07), matPoste, NP * 2);
    const cabecas = new THREE.InstancedMesh(new THREE.BoxGeometry(0.55, 0.07, 0.24), matLampada, NP * 2);
    const pocas = new THREE.InstancedMesh(new THREE.PlaneGeometry(6, 6), matPoca, NP * 2);
    cena.add(postes, bracos, cabecas, pocas);
    const halos: THREE.Sprite[] = [];
    const matHalo = new THREE.SpriteMaterial({ map: texG, color: 0xffd49a, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, fog: true });
    descartar.push(matHalo);
    for (let i = 0; i < NP * 2; i++) {
      const h = new THREE.Sprite(matHalo);
      h.scale.set(1.6, 1.6, 1);
      cena.add(h);
      halos.push(h);
    }
    // a luz do poste mais próximo passa por cima das peças
    const luzPoste = new THREE.PointLight(0xffd29a, 0, 13, 1.25);
    cena.add(luzPoste);

    // prédios com janelas acesas
    const janelas = () => {
      const [cv, g] = tela(256, 256);
      g.fillStyle = "#16181d";
      g.fillRect(0, 0, 256, 256);
      ruido(g, 256, 256, 1500, 18, 20);
      for (let r = 0; r < 4; r++)
        for (let k = 0; k < 4; k++) {
          const x = 10 + k * 64;
          const y = 14 + r * 64;
          const p = Math.random();
          g.fillStyle = p < 0.22 ? "#ffcf8a" : p < 0.32 ? "#d6e6ff" : p < 0.4 ? "#8a6a3a" : "#0c0e12";
          g.fillRect(x, y, 44, 34);
          if (p < 0.32 && Math.random() < 0.5) {
            g.fillStyle = "rgba(0,0,0,.35)";
            g.fillRect(x, y, 44, 8 + Math.random() * 14);
          }
          g.fillStyle = "#2a2d33";
          g.fillRect(x - 2, y + 34, 48, 4);
        }
      return cv;
    };
    const fontes = [janelas(), janelas(), janelas()];
    const predios: { m: THREE.Mesh; off: number; x: number }[] = [];
    let PER = 0;
    for (const [lado, xBase] of [
      [-1, X0 - 3.2 - 4.6],
      [1, X1 + 3.2 + 4.6],
    ] as const) {
      let z = 0;
      while (z < 100) {
        const dz = 7 + Math.random() * 8;
        const h = 6 + Math.random() * 16;
        const t = tex(fontes[(Math.random() * 3) | 0], dz / 7, h / 7);
        const mat = new THREE.MeshLambertMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0.6, color: 0x6a6a6a });
        descartar.push(mat);
        const m = new THREE.Mesh(new THREE.BoxGeometry(8, h, dz), mat);
        m.position.y = h / 2;
        cena.add(m);
        predios.push({ m, off: z + dz / 2, x: xBase + lado * Math.random() * 1.2 });
        z += dz + 0.6 + Math.random() * 2.4;
      }
      PER = Math.max(PER, z);
    }

    // trânsito na mão contrária: faróis que vêm e passam
    const farol = [0, 1].map(() => {
      const f = new THREE.Sprite(new THREE.SpriteMaterial({ map: texG, color: 0xf2f6ff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
      f.scale.set(0.9, 0.9, 1);
      cena.add(f);
      descartar.push(f.material);
      return f;
    });
    const pocaFarol = new THREE.Mesh(
      new THREE.PlaneGeometry(2.4, 7),
      new THREE.MeshBasicMaterial({ map: texG, color: 0xdfe8ff, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false }),
    );
    pocaFarol.rotation.x = -Math.PI / 2;
    cena.add(pocaFarol);
    descartar.push(pocaFarol.material as THREE.Material);
    // o carro que vem na contramão (sedã): carroceria, vidros, rodas, faróis e lanternas
    const carro = new THREE.Group();
    cena.add(carro);
    const LARG_C = 1.74;
    const perfilCarro = new THREE.Shape();
    const PC = [[-2.15, 0.32], [-2.22, 0.5], [-2.18, 0.82], [-1.5, 0.95], [-1.05, 1.36], [0.2, 1.42], [0.95, 0.98], [1.95, 0.86], [2.2, 0.66], [2.22, 0.42], [2.12, 0.3]];
    perfilCarro.moveTo(PC[0][0], PC[0][1]);
    PC.slice(1).forEach(([x, y]) => perfilCarro.lineTo(x, y));
    perfilCarro.closePath();
    const geoCarro = new THREE.ExtrudeGeometry(perfilCarro, { depth: LARG_C - 0.12, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 3, curveSegments: 4 });
    geoCarro.translate(0, 0, -(LARG_C - 0.12) / 2);
    const tinta = new THREE.MeshStandardMaterial({ color: 0x46505e, metalness: 0.7, roughness: 0.3 });
    const vidro = new THREE.MeshStandardMaterial({ color: 0x07090d, metalness: 0.9, roughness: 0.08, side: THREE.DoubleSide });
    const pneuMat = new THREE.MeshLambertMaterial({ color: 0x0d0d0f });
    const rodaMat = new THREE.MeshStandardMaterial({ color: 0xaeb3ba, metalness: 0.9, roughness: 0.3 });
    const farolMat = new THREE.MeshBasicMaterial({ color: 0xf4f8ff });
    const lanternaMat = new THREE.MeshBasicMaterial({ color: 0xc8141b });
    const grade = new THREE.MeshLambertMaterial({ color: 0x0b0b0d });
    descartar.push(tinta, vidro, pneuMat, rodaMat, farolMat, lanternaMat, grade);
    const corpoCarro = new THREE.Mesh(geoCarro, tinta);
    corpoCarro.rotation.y = -Math.PI / 2;
    carro.add(corpoCarro);
    // vidros laterais
    const janela = new THREE.Shape();
    [[-1.38, 0.99], [-0.99, 1.31], [0.17, 1.36], [0.84, 1.0]].forEach(([x, y], i) => (i ? janela.lineTo(x, y) : janela.moveTo(x, y)));
    for (const lado of [-1, 1]) {
      const j = new THREE.Mesh(new THREE.ShapeGeometry(janela), vidro);
      j.rotation.y = -Math.PI / 2;
      j.position.x = lado * (LARG_C / 2 + 0.004);
      carro.add(j);
    }
    // para-brisa e vidro traseiro, um pouco para fora da chapa
    const parabrisa = new THREE.Mesh(new THREE.PlaneGeometry(1.46, 0.74), vidro);
    parabrisa.rotation.x = 2.101;
    parabrisa.position.set(0, 1.2 + 0.86 * 0.014, 0.575 + 0.5 * 0.014);
    carro.add(parabrisa);
    const traseiro = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 0.52), vidro);
    traseiro.rotation.x = 0.833;
    traseiro.position.set(0, 1.155 + 0.739 * 0.014, -1.275 - 0.673 * 0.014);
    carro.add(traseiro);
    // rodas (giram com o deslocamento)
    const rodasCarro: THREE.Group[] = [];
    for (const zr of [-1.35, 1.35])
      for (const xr of [-0.8, 0.8]) {
        const r = new THREE.Group();
        r.position.set(xr, 0.32, zr);
        const pneuC = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.22, 24), pneuMat);
        pneuC.rotation.z = Math.PI / 2;
        const aroC = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.226, 16), rodaMat);
        aroC.rotation.z = Math.PI / 2;
        r.add(pneuC, aroC);
        for (let k = 0; k < 5; k++) {
          const raio = new THREE.Mesh(new THREE.BoxGeometry(0.232, 0.05, 0.03), pneuMat);
          raio.rotation.x = (k / 5) * Math.PI * 2;
          r.add(raio);
        }
        carro.add(r);
        rodasCarro.push(r);
      }
    for (const lado of [-1, 1]) {
      const f = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.1, 0.05), farolMat);
      f.position.set(lado * 0.6, 0.7, 2.21);
      const l = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.09, 0.05), lanternaMat);
      l.position.set(lado * 0.6, 0.78, -2.2);
      carro.add(f, l);
    }
    const gradeC = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.14, 0.04), grade);
    gradeC.position.set(0, 0.55, 2.24);
    carro.add(gradeC);
    // facho do farol do próprio carro na rua à frente (decalque, sem luz dinâmica)
    const facho = new THREE.Mesh(
      new THREE.PlaneGeometry(2.6, 7),
      new THREE.MeshBasicMaterial({ map: texG, color: 0xe8efff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }),
    );
    facho.rotation.x = -Math.PI / 2;
    facho.position.set(0, 0.013, 4.4);
    cena.add(facho);
    descartar.push(facho.material as THREE.Material);

    const _mat = new THREE.Matrix4();
    const _pos = new THREE.Vector3();
    const _esc = new THREE.Vector3(1, 1, 1);
    const _rot = new THREE.Quaternion();
    const _deitado = new THREE.Quaternion().setFromAxisAngle(_x, -Math.PI / 2);
    const mod = (v: number, m: number) => ((v % m) + m) % m;

    function atualizar(percurso: number, t: number, luz: number) {
      texA.offset.y = -mod(percurso / 8, 1);
      texC.offset.y = -mod(percurso / 3.2, 1);
      let melhor = 99;
      let zLuz = 0;
      let xLuz = 0;
      for (let lado = 0; lado < 2; lado++) {
        const L = LADOS[lado];
        for (let i = 0; i < NP; i++) {
          const k = lado * NP + i;
          const z = ZF - mod(i * SP + lado * SP * 0.5 + percurso, COMP);
          _mat.compose(_pos.set(L.poste, ALT / 2, z), _rot.identity(), _esc.set(1, 1, 1));
          postes.setMatrixAt(k, _mat);
          _mat.compose(_pos.set((L.poste + L.cabeca) / 2, ALT - 0.1, z), _rot, _esc.set(Math.abs(L.cabeca - L.poste) + 0.1, 1, 1));
          bracos.setMatrixAt(k, _mat);
          _mat.compose(_pos.set(L.cabeca, ALT - 0.16, z), _rot, _esc.set(1, 1, 1));
          cabecas.setMatrixAt(k, _mat);
          _mat.compose(_pos.set(L.cabeca, 0.012, z), _deitado, _esc.set(1, 1, 1));
          pocas.setMatrixAt(k, _mat);
          halos[k].position.set(L.cabeca, ALT - 0.3, z);
          if (lado === 0 && Math.abs(z) < Math.abs(melhor)) {
            melhor = z;
            zLuz = z;
            xLuz = L.cabeca;
          }
        }
      }
      postes.instanceMatrix.needsUpdate = true;
      bracos.instanceMatrix.needsUpdate = true;
      cabecas.instanceMatrix.needsUpdate = true;
      pocas.instanceMatrix.needsUpdate = true;
      const peso = Math.pow(Math.max(0, 1 - Math.abs(zLuz) / (SP * 0.5)), 1.4);
      luzPoste.position.set(xLuz, ALT - 0.6, zLuz);
      luzPoste.intensity = 34 * peso * luz;

      for (const p of predios) p.m.position.set(p.x, p.m.position.y, ZF + 6 - mod(p.off + percurso, PER));

      // carro na contramão: aparece longe, cruza a cena e some atrás da câmera
      const ciclo = 9;
      const u = mod(t, ciclo) / ciclo;
      const zc = -70 + u * 84;
      const vis = u < 0.94 ? 1 : 0;
      carro.visible = vis > 0;
      carro.position.set(3.8, 0, zc);
      rodasCarro.forEach((r) => (r.rotation.x = zc / 0.32));
      farol[0].position.set(3.2, 0.7, zc + 2.3);
      farol[1].position.set(4.4, 0.7, zc + 2.3);
      farol.forEach((f) => ((f.material as THREE.SpriteMaterial).opacity = vis * luz));
      pocaFarol.position.set(3.8, 0.014, zc + 5.8);
      (pocaFarol.material as THREE.MeshBasicMaterial).opacity = 0.35 * vis * luz;
      (facho.material as THREE.MeshBasicMaterial).opacity = 0.3 * luz;
    }
    return {
      atualizar,
      dispose() {
        descartar.forEach((d) => d.dispose());
      },
    };
  }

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
  const ajuste = criarAjusteQualidade();
  let larg = 0;
  let alt = 0;
  const vel = op.reduzido ? 2.2 : 5; // m/s do carro na rua
  let percurso = 0;

  let proximaMedida = 0;
  function ajustarTamanho(agora: number) {
    if (agora < proximaMedida && larg) return; // mede no máximo 2x por segundo
    proximaMedida = agora + 500;
    // tamanho real do canvas na tela (já com a escala do palco) × densidade de pixels
    // do monitor: renderiza nítido, sem esticar a imagem
    const r = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2) * ajuste.fator;
    let w = r.width * dpr;
    let h = r.height * dpr;
    const orcamento = op.leve ? 1920 * 1080 : 2560 * 1440; // teto de pixels por quadro
    if (w * h > orcamento) {
      const k = Math.sqrt(orcamento / (w * h));
      w *= k;
      h *= k;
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
    if (!visivel) {
      ajuste.pausar();
      return;
    }
    if (ajuste.medir(agora)) proximaMedida = 0;
    ajustarTamanho(agora);
    t += dt;
    const vida = Math.min(1, Math.max(0, (estado.montagem - 0.6) / 0.4));
    const amp = op.reduzido ? 0.4 : 1;
    const passo = dt * vel * (0.15 + 0.85 * vida);
    giro += passo / 0.355;
    percurso += passo;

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
    volante.rotation.y = -ester * 14;

    rua.atualizar(percurso, t, estado.luz);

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
  // pré-aquecimento: compila os shaders e envia as texturas já no carregamento,
  // para não engasgar no primeiro quadro em que a cena aparece
  try {
    renderer.compile(cena, camera);
    renderer.render(cena, camera);
  } catch {
    /* ignora */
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
      rua.dispose();
      corpoAmortecedor.dispose();
      molaMat.dispose();
      env.dispose();
      pmrem.dispose();
      renderer.dispose();
    },
  };
}
