// Laboratório 3D: máquina de ensaio de performance Pronello (cabine amarela com
// tela, colunas cromadas, travessa "PRONELLO", célula de carga e base branca) e
// máquina Starrett (coluna cinza, garra, base preta com o selo vermelho, bancada
// com computador). Modeladas a partir das fotos do laboratório, no mesmo padrão
// das peças 3D da abertura. O amortecedor da Pronello trabalha (compressão e
// extensão); o da Starrett fica fixado enquanto o software calcula F1 e F3.
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { EstadoLab } from "./laboratorio";
import { etiquetaCurva } from "./etiqueta3d";
import { criarAjusteQualidade } from "./desempenho3d";

type Opcoes = { leve: boolean; reduzido: boolean; rotulos: HTMLElement | null };

const PRONELLO_X = -0.95;
const STARRETT_X = 1.05;

function texturaTexto(w: number, h: number, desenhar: (g: CanvasRenderingContext2D) => void) {
  const cv = document.createElement("canvas");
  // desenhado em 2x: letreiros nítidos mesmo com a câmera perto
  cv.width = w * 2;
  cv.height = h * 2;
  const g = cv.getContext("2d")!;
  g.scale(2, 2);
  desenhar(g);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function texturaTela() {
  const cv = document.createElement("canvas");
  cv.width = 1280;
  cv.height = 800;
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  const desenhar = (calc: number) => {
    const g = cv.getContext("2d")!;
    g.setTransform(2, 0, 0, 2, 0, 0); // tela em 2x (texto legível de perto)
    g.fillStyle = "#eef1f4";
    g.fillRect(0, 0, 640, 400);
    g.fillStyle = "#1d3b63";
    g.fillRect(0, 0, 640, 34);
    g.fillStyle = "#fff";
    g.font = "bold 17px Arial";
    g.fillText("Starrett · Ensaio de carga — amortecedor", 14, 23);
    // área do gráfico
    g.fillStyle = "#fff";
    g.fillRect(20, 50, 420, 300);
    g.strokeStyle = "#cfd6de";
    g.lineWidth = 1;
    for (let i = 1; i < 6; i++) {
      g.beginPath();
      g.moveTo(20, 50 + i * 50);
      g.lineTo(440, 50 + i * 50);
      g.stroke();
    }
    g.strokeStyle = "#5b6875";
    g.beginPath();
    g.moveTo(40, 60);
    g.lineTo(40, 335);
    g.lineTo(430, 335);
    g.stroke();
    g.fillStyle = "#5b6875";
    g.font = "12px Arial";
    g.fillText("Força", 46, 70);
    g.fillText("Deslocamento", 340, 328);
    // curva de carga (ilustrativa, sem escala)
    const curva = (u: number) => {
      const x = 40 + u * 380;
      const y = 330 - (1 - Math.exp(-u * 3.2)) * 235 - u * 30;
      return [x, y] as const;
    };
    g.strokeStyle = "#c8141b";
    g.lineWidth = 3;
    g.beginPath();
    const n = Math.max(1, Math.round(calc * 120));
    for (let i = 0; i <= n; i++) {
      const [x, y] = curva((i / 120) * 1);
      if (i === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.stroke();
    const pontos: [string, number][] = [
      ["F1", 0.3],
      ["F2", 0.58],
      ["F3", 0.85],
    ];
    g.font = "bold 14px Arial";
    pontos.forEach(([nome, u]) => {
      if (calc < u) return;
      const [x, y] = curva(u);
      g.fillStyle = "#1b2430";
      g.beginPath();
      g.arc(x, y, 6, 0, Math.PI * 2);
      g.fill();
      g.fillText(nome, x + 9, y - 8);
    });
    // painel lateral
    g.fillStyle = "#fff";
    g.fillRect(455, 50, 165, 300);
    g.fillStyle = "#1b2430";
    g.font = "bold 15px Arial";
    g.fillText("Leituras", 470, 76);
    g.font = "14px Arial";
    pontos.forEach(([nome, u], i) => {
      g.fillStyle = "#5b6875";
      g.fillText(nome, 470, 112 + i * 44);
      g.fillStyle = calc >= u ? "#15803d" : "#b36b00";
      g.fillText(calc >= u ? "registrado" : "calculando…", 510, 112 + i * 44);
    });
    g.fillStyle = calc >= 1 ? "#15803d" : "#b36b00";
    g.font = "bold 16px Arial";
    g.fillText(calc >= 1 ? "CONCLUÍDO" : "CALCULANDO…", 470, 330);
    t.needsUpdate = true;
  };
  desenhar(0);
  return { t, desenhar };
}

export function criarLaboratorio(canvas: HTMLCanvasElement, estado: EstadoLab, op: Opcoes) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !op.leve, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(1);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.setClearColor(0x000000, 0);

  const cena = new THREE.Scene();
  cena.fog = new THREE.Fog(0x060607, 4.5, 11);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  cena.environment = env;
  cena.environmentIntensity = 0.55;
  const camera = new THREE.PerspectiveCamera(32, 16 / 9, 0.05, 40);

  const chave = new THREE.DirectionalLight(0xffffff, 2.6);
  chave.position.set(1.5, 4, 3.2);
  cena.add(chave);
  const recorte = new THREE.SpotLight(0xff2a30, 40, 10, 0.8, 0.6, 1.3);
  recorte.position.set(-2.5, 2.6, -2.2);
  recorte.target.position.set(0, 1, 0);
  cena.add(recorte, recorte.target);
  cena.add(new THREE.HemisphereLight(0xb8c6ff, 0x140507, 0.45));
  const foco = new THREE.SpotLight(0xfff1dc, 18, 6, 0.42, 0.5, 1.2);
  foco.position.set(PRONELLO_X, 3.4, 0.6);
  foco.target.position.set(PRONELLO_X, 1.1, 0);
  cena.add(foco, foco.target);
  const focoS = new THREE.SpotLight(0xfff1dc, 0, 6, 0.5, 0.5, 1.2);
  focoS.position.set(STARRETT_X, 3.2, 0.9);
  focoS.target.position.set(STARRETT_X - 0.1, 1.0, 0);
  cena.add(focoS, focoS.target);

  const M = {
    cromo: new THREE.MeshStandardMaterial({ color: 0xe6e9ee, metalness: 1, roughness: 0.12 }),
    aco: new THREE.MeshStandardMaterial({ color: 0xbfc4ca, metalness: 0.9, roughness: 0.28 }),
    amarelo: new THREE.MeshStandardMaterial({ color: 0xe2b72a, metalness: 0.3, roughness: 0.45 }),
    branco: new THREE.MeshStandardMaterial({ color: 0xd9dcdf, metalness: 0.15, roughness: 0.55 }),
    preto: new THREE.MeshPhysicalMaterial({ color: 0x0d0d0f, metalness: 0.35, roughness: 0.26, clearcoat: 1, clearcoatRoughness: 0.15 }),
    escuro: new THREE.MeshStandardMaterial({ color: 0x2a2c31, metalness: 0.6, roughness: 0.45 }),
    grafite: new THREE.MeshStandardMaterial({ color: 0x55585e, metalness: 0.5, roughness: 0.5 }),
    borracha: new THREE.MeshStandardMaterial({ color: 0x111113, metalness: 0, roughness: 0.85 }),
    bancada: new THREE.MeshStandardMaterial({ color: 0x3e4147, metalness: 0.3, roughness: 0.6 }),
    vermelho: new THREE.MeshStandardMaterial({ color: 0xd41b22, metalness: 0.2, roughness: 0.4 }),
  };
  const seg = op.leve ? 16 : 32;
  const caixa = (w: number, h: number, d: number, mat: THREE.Material, x: number, y: number, z: number, pai: THREE.Object3D) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    pai.add(m);
    return m;
  };
  const cil = (r: number, h: number, mat: THREE.Material, x: number, y: number, z: number, pai: THREE.Object3D, r2 = r) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r2, h, seg), mat);
    m.position.set(x, y, z);
    pai.add(m);
    return m;
  };
  const placa = (w: number, h: number, tex: THREE.Texture, x: number, y: number, z: number, pai: THREE.Object3D) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, metalness: 0.1 }));
    m.position.set(x, y, z);
    pai.add(m);
    return m;
  };

  // Piso do laboratório
  const piso = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshPhongMaterial({ color: 0x141518, specular: 0x222222, shininess: 24 }));
  piso.rotation.x = -Math.PI / 2;
  cena.add(piso);
  const grade = new THREE.GridHelper(20, 40, 0x2a1214, 0x1a1b1f);
  (grade.material as THREE.Material).transparent = true;
  (grade.material as THREE.Material).opacity = 0.45;
  grade.position.y = 0.002;
  cena.add(grade);

  // ── Amortecedor (modelo do HG pressurizado) ──────────────────────────────
  function amortecedor(pai: THREE.Object3D) {
    const haste = new THREE.Group();
    const corpo = new THREE.Group();
    pai.add(haste, corpo);
    // haste fixa: rosca no topo + haste cromada
    cil(0.006, 0.04, M.aco, 0, -0.02, 0, haste);
    cil(0.009, 0.16, M.cromo, 0, -0.12, 0, haste);
    // corpo móvel (topo em y = -0.12): coifa, prato, suporte, tubo, etiqueta
    cil(0.028, 0.07, M.preto, 0, -0.155, 0, corpo);
    cil(0.036, 0.01, M.preto, 0, -0.195, 0, corpo);
    const prato = cil(0.07, 0.012, M.preto, 0, -0.205, 0, corpo, 0.05);
    prato.rotation.x = 0;
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      caixa(0.006, 0.014, 0.012, M.escuro, Math.cos(a) * 0.06, -0.205, Math.sin(a) * 0.06, corpo);
    }
    cil(0.03, 0.3, M.preto, 0, -0.36, 0, corpo);
    caixa(0.02, 0.05, 0.045, M.preto, -0.04, -0.27, 0, corpo);
    caixa(0.02, 0.05, 0.045, M.preto, 0.04, -0.27, 0, corpo);
    cil(0.007, 0.022, M.branco, -0.04, -0.27, 0.023, corpo).rotation.x = Math.PI / 2;
    cil(0.007, 0.022, M.branco, 0.04, -0.27, 0.023, corpo).rotation.x = Math.PI / 2;
    const et = etiquetaCurva(0.0307, 0.052);
    et.position.y = -0.33;
    corpo.add(et);
    cil(0.022, 0.06, M.preto, 0, -0.54, 0, corpo);
    return { haste, corpo, comprimento: 0.57 };
  }

  // ── Pronello ─────────────────────────────────────────────────────────────
  const pronello = new THREE.Group();
  pronello.position.x = PRONELLO_X;
  cena.add(pronello);
  caixa(0.62, 0.85, 0.55, M.branco, 0, 0.425, 0, pronello);
  const tampa = cil(0.17, 0.012, M.branco, 0, 0.5, 0.281, pronello);
  tampa.rotation.x = Math.PI / 2;
  const miolo = cil(0.075, 0.014, M.aco, 0, 0.47, 0.283, pronello);
  miolo.rotation.x = Math.PI / 2;
  const logoP = texturaTexto(256, 64, (g) => {
    g.fillStyle = "#1f2a3a";
    g.fillRect(0, 0, 256, 64);
    g.strokeStyle = "#9fb4d8";
    g.lineWidth = 3;
    g.strokeRect(4, 4, 248, 56);
    g.fillStyle = "#e8eef8";
    g.font = "italic bold 34px Arial";
    g.fillText("PRONELLO", 30, 44);
  });
  placa(0.15, 0.038, logoP, 0, 0.56, 0.29, pronello);
  caixa(0.66, 0.03, 0.58, M.escuro, 0, 0.865, 0, pronello);
  caixa(0.03, 0.08, 0.06, M.vermelho, 0.33, 0.8, 0.2, pronello);
  // cabine amarela
  const H0 = 0.88;
  const H1 = 2.12;
  const meiaL = 0.35;
  const meiaP = 0.28;
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) caixa(0.035, H1 - H0, 0.035, M.amarelo, sx * meiaL, (H0 + H1) / 2, sz * meiaP, pronello);
  for (const y of [H0 + 0.02, 1.52, H1]) {
    for (const sz of [-1, 1]) caixa(meiaL * 2, 0.03, 0.03, M.amarelo, 0, y, sz * meiaP, pronello);
    for (const sx of [-1, 1]) caixa(0.03, 0.03, meiaP * 2, M.amarelo, sx * meiaL, y, 0, pronello);
  }
  // telas (mesh) laterais e do fundo
  const telaTex = texturaTexto(256, 256, (g) => {
    g.clearRect(0, 0, 256, 256);
    g.strokeStyle = "rgba(230,232,236,0.55)";
    g.lineWidth = 2;
    for (let i = 0; i <= 256; i += 16) {
      g.beginPath();
      g.moveTo(i, 0);
      g.lineTo(i, 256);
      g.stroke();
      g.beginPath();
      g.moveTo(0, i);
      g.lineTo(256, i);
      g.stroke();
    }
  });
  telaTex.wrapS = telaTex.wrapT = THREE.RepeatWrapping;
  telaTex.repeat.set(5, 8);
  const malha = new THREE.MeshBasicMaterial({ map: telaTex, transparent: true, side: THREE.DoubleSide, depthWrite: false, opacity: 0.7 });
  const fundo = new THREE.Mesh(new THREE.PlaneGeometry(meiaL * 2, H1 - H0), malha);
  fundo.position.set(0, (H0 + H1) / 2, -meiaP);
  pronello.add(fundo);
  for (const sx of [-1, 1]) {
    const lado = new THREE.Mesh(new THREE.PlaneGeometry(meiaP * 2, H1 - H0), malha);
    lado.rotation.y = Math.PI / 2;
    lado.position.set(sx * meiaL, (H0 + H1) / 2, 0);
    pronello.add(lado);
  }
  // interior: base, colunas, travessa, célula de carga, copos
  caixa(0.6, 0.03, 0.5, M.escuro, 0, 0.9, 0, pronello);
  for (const sx of [-1, 1]) cil(0.024, H1 - 0.92, M.cromo, sx * 0.17, (0.92 + H1) / 2, -0.04, pronello);
  caixa(0.52, 0.09, 0.1, M.aco, 0, 1.74, -0.04, pronello);
  const logoT = texturaTexto(256, 64, (g) => {
    g.fillStyle = "#c9cdd2";
    g.fillRect(0, 0, 256, 64);
    g.fillStyle = "#3a3e45";
    g.beginPath();
    g.roundRect(26, 10, 204, 44, 22);
    g.fill();
    g.fillStyle = "#cfd5dd";
    g.font = "italic bold 30px Arial";
    g.fillText("PRONELLO", 52, 44);
  });
  placa(0.3, 0.075, logoT, 0, 1.74, 0.011, pronello);
  for (const sx of [-1, 1]) cil(0.012, 0.004, M.escuro, sx * 0.22, 1.76, 0.012, pronello).rotation.x = Math.PI / 2;
  caixa(0.07, 0.1, 0.07, M.aco, 0, 1.64, -0.04, pronello);
  cil(0.05, 0.07, M.preto, 0, 1.555, -0.04, pronello);
  const cabo = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(-0.04, 1.64, -0.02), new THREE.Vector3(-0.12, 1.5, 0.02), new THREE.Vector3(-0.1, 1.2, 0.04), new THREE.Vector3(-0.15, 0.95, 0.05)]), 40, 0.006, 8),
    M.borracha,
  );
  pronello.add(cabo);
  for (const sx of [-1, 1]) cil(0.02, 0.45, M.escuro, sx * 0.11, 1.13, 0.06, pronello);
  caixa(0.16, 0.09, 0.12, M.grafite, -0.2, 0.96, 0.14, pronello);
  cil(0.02, 0.08, M.aco, -0.09, 0.96, 0.16, pronello).rotation.z = Math.PI / 2;
  // amortecedor em ensaio
  const suporteP = new THREE.Group();
  suporteP.position.set(0, 1.52, -0.04);
  pronello.add(suporteP);
  const amP = amortecedor(suporteP);
  const atuador = new THREE.Group();
  pronello.add(atuador);
  cil(0.05, 0.07, M.preto, 0, 0.95, -0.04, atuador);
  cil(0.013, 0.08, M.cromo, 0, 0.88, -0.04, atuador);

  // ── Starrett (bancada + computador) ─────────────────────────────────────
  const starrett = new THREE.Group();
  starrett.position.x = STARRETT_X;
  cena.add(starrett);
  caixa(1.66, 0.74, 0.68, M.escuro, 0.1, 0.37, 0, starrett);
  caixa(1.7, 0.05, 0.72, M.bancada, 0.1, 0.765, 0, starrett);
  const baseS = new THREE.Group();
  baseS.position.set(-0.3, 0.79, 0.02);
  starrett.add(baseS);
  caixa(0.5, 0.12, 0.42, M.preto, 0, 0.06, 0, baseS);
  caixa(0.5, 0.05, 0.12, M.escuro, 0, 0.03, 0.2, baseS);
  const selo = texturaTexto(256, 96, (g) => {
    g.fillStyle = "#f4f4f2";
    g.fillRect(0, 0, 256, 96);
    g.fillStyle = "#c8141b";
    g.font = "italic bold 54px Georgia";
    g.fillText("Starrett", 26, 64);
    g.font = "bold 14px Arial";
    g.fillText("FMS3500", 96, 86);
  });
  placa(0.17, 0.064, selo, 0.02, 0.07, 0.212, baseS);
  cil(0.02, 0.012, M.vermelho, -0.16, 0.07, 0.212, baseS).rotation.x = Math.PI / 2;
  cil(0.02, 0.012, M.aco, 0.17, 0.07, 0.212, baseS).rotation.x = Math.PI / 2;
  caixa(0.06, 0.035, 0.002, new THREE.MeshStandardMaterial({ color: 0xe8c52a }), 0.18, 0.11, 0.212, baseS);
  caixa(0.17, 1.2, 0.15, M.grafite, 0, 0.12 + 0.6, -0.1, baseS);
  caixa(0.19, 0.05, 0.17, M.escuro, 0, 1.345, -0.1, baseS);
  caixa(0.24, 0.11, 0.17, M.preto, 0, 1.05, 0.0, baseS);
  caixa(0.05, 0.03, 0.002, M.vermelho, 0, 1.06, 0.086, baseS);
  cil(0.018, 0.07, M.aco, 0, 0.965, 0.0, baseS);
  cil(0.02, 0.05, M.aco, 0, 0.145, 0.0, baseS);
  const suporteS = new THREE.Group();
  suporteS.position.set(0, 0.93, 0);
  suporteS.scale.setScalar(1.3);
  baseS.add(suporteS);
  amortecedor(suporteS);
  // monitor, teclado, gabinete
  const tela = texturaTela();
  const monitor = new THREE.Group();
  monitor.position.set(0.26, 0.79, 0.02);
  monitor.rotation.y = -0.2;
  starrett.add(monitor);
  caixa(0.06, 0.2, 0.04, M.preto, 0, 0.12, -0.04, monitor);
  caixa(0.18, 0.015, 0.14, M.preto, 0, 0.008, -0.03, monitor);
  caixa(0.52, 0.34, 0.03, M.preto, 0, 0.38, 0, monitor);
  const telaMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 0.3), new THREE.MeshBasicMaterial({ map: tela.t, toneMapped: false }));
  telaMesh.position.set(0, 0.38, 0.016);
  monitor.add(telaMesh);
  caixa(0.44, 0.018, 0.14, M.preto, 0.24, 0.8, 0.24, starrett);
  caixa(0.06, 0.02, 0.09, M.preto, 0.53, 0.8, 0.24, starrett); // mouse
  caixa(0.18, 0.4, 0.42, M.escuro, 0.82, 0.99, -0.08, starrett); // gabinete ao lado do monitor

  // ── Câmera, rótulos e laço de renderização ───────────────────────────────
  const alvoP = new THREE.Vector3(PRONELLO_X, 1.28, 0);
  const alvoS = new THREE.Vector3(STARRETT_X - 0.05, 1.24, 0);
  const alvo = new THREE.Vector3();
  const tmp = new THREE.Vector3();
  const rotulos = op.rotulos ? Array.from(op.rotulos.querySelectorAll<HTMLElement>("[data-peca]")) : [];
  const ancoras: Record<string, () => THREE.Vector3> = {
    celula: () => tmp.set(PRONELLO_X, 1.64, 0),
    amortecedor: () => tmp.set(PRONELLO_X + 0.03, 1.2 + amP.corpo.position.y, 0),
    atuador: () => tmp.set(PRONELLO_X, 0.95 + atuador.position.y, 0.02),
    garra: () => tmp.set(STARRETT_X - 0.3, 1.84, 0.1),
    tela: () => {
      telaMesh.getWorldPosition(tmp);
      return tmp;
    },
  };
  const cenaEl = canvas.closest(".xp-cena") as HTMLElement | null;
  let larg = 0;
  let alt = 0;
  let proximaMedida = 0;
  let calcDesenhado = -1;
  let raf = 0;
  const ajuste = criarAjusteQualidade();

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
    if (!visivel) {
      ajuste.pausar();
      return;
    }
    if (ajuste.medir(agora)) proximaMedida = 0;
    ajustarTamanho(agora);

    // ensaio: o corpo do amortecedor e o atuador sobem e descem juntos
    const desloc = Math.sin(estado.fase * Math.PI * 2) * estado.amp * 0.045;
    amP.corpo.position.y = desloc;
    atuador.position.y = desloc;

    if (Math.abs(estado.calc - calcDesenhado) > 0.015 || (estado.calc >= 1 && calcDesenhado < 1)) {
      calcDesenhado = estado.calc;
      tela.desenhar(Math.max(0, Math.min(1, estado.calc)));
    }

    alvo.lerpVectors(alvoP, alvoS, estado.foco);
    camera.position.set(alvo.x + estado.distancia * Math.sin(estado.orbita), alvo.y + estado.altura, alvo.z + estado.distancia * Math.cos(estado.orbita));
    camera.lookAt(alvo);
    const cw = canvas.clientWidth || 1;
    const ch = canvas.clientHeight || 1;
    camera.aspect = cw / ch;
    camera.setViewOffset(cw, ch, -estado.deslocX * cw, 0, cw, ch);
    camera.updateProjectionMatrix();
    renderer.toneMappingExposure = 0.2 + estado.luz * 1.0;
    foco.intensity = 18 * estado.luz * (1 - 0.7 * estado.foco);
    focoS.intensity = 16 * estado.luz * estado.foco;
    renderer.render(cena, camera);

    if (rotulos.length && op.rotulos) {
      const W = op.rotulos.offsetWidth;
      const Hh = op.rotulos.offsetHeight;
      for (const el of rotulos) {
        const f = ancoras[el.dataset.peca ?? ""];
        if (!f) continue;
        const p = f().project(camera);
        const px = ((p.x + 1) / 2) * W;
        el.style.transform = `translate(${px}px, ${((1 - p.y) / 2) * Hh}px)`;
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
      env.dispose();
      pmrem.dispose();
      renderer.dispose();
    },
  };
}
