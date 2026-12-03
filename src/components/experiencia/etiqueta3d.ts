// Etiqueta "HG · NAKATA" aplicada no corpo dos amortecedores 3D (abertura e
// laboratório): desenhada em canvas (nada de imagem colada) e curvada sobre o tubo.
import * as THREE from "three";

let cache: THREE.CanvasTexture | null = null;

/** Textura da etiqueta (azul com moldura prateada, "HG" grande e "NAKATA" embaixo). */
export function texturaHG() {
  if (cache) return cache;
  const W = 256;
  const H = 220;
  const cv = document.createElement("canvas");
  cv.width = W * 2; // desenhado em 2x para ficar nítido
  cv.height = H * 2;
  const g = cv.getContext("2d")!;
  g.scale(2, 2);
  // fundo do tubo (preto) para as bordas arredondadas não ficarem transparentes
  g.fillStyle = "#0c0c0e";
  g.fillRect(0, 0, W, H);
  const caixa = (x: number, y: number, w: number, h: number, r: number) => {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  };
  // moldura prateada
  const prata = g.createLinearGradient(0, 0, 0, H);
  prata.addColorStop(0, "#f4f6fa");
  prata.addColorStop(0.5, "#9aa6b6");
  prata.addColorStop(1, "#e6ebf2");
  caixa(8, 8, W - 16, H - 16, 26);
  g.fillStyle = prata;
  g.fill();
  // placa azul
  const azul = g.createLinearGradient(0, 18, 0, H - 18);
  azul.addColorStop(0, "#2f6fd0");
  azul.addColorStop(0.45, "#0e3f95");
  azul.addColorStop(1, "#0a2d6e");
  caixa(18, 18, W - 36, H - 36, 18);
  g.fillStyle = azul;
  g.fill();
  // reflexo
  g.save();
  caixa(18, 18, W - 36, H - 36, 18);
  g.clip();
  g.fillStyle = "rgba(255,255,255,.10)";
  g.beginPath();
  g.ellipse(W / 2, 20, W * 0.55, 60, 0, 0, Math.PI * 2);
  g.fill();
  g.restore();
  // "HG"
  g.textAlign = "center";
  g.textBaseline = "alphabetic";
  g.font = "italic 900 124px 'Arial Black', Arial, sans-serif";
  g.lineJoin = "round";
  g.lineWidth = 12;
  g.strokeStyle = "#071a40";
  g.strokeText("HG", W / 2 + 4, 140);
  const branco = g.createLinearGradient(0, 40, 0, 140);
  branco.addColorStop(0, "#ffffff");
  branco.addColorStop(1, "#cfd8e6");
  g.fillStyle = branco;
  g.fillText("HG", W / 2 + 4, 140);
  // "NAKATA®"
  g.font = "italic bold 36px Arial, sans-serif";
  g.lineWidth = 5;
  g.strokeText("NAKATA", W / 2 - 6, 186);
  g.fillStyle = "#ffffff";
  g.fillText("NAKATA", W / 2 - 6, 186);
  g.font = "bold 13px Arial, sans-serif";
  g.fillText("®", W / 2 + 76, 166);

  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  cache = t;
  return t;
}

/**
 * Faixa curva com a etiqueta, construída ao longo de Y e centrada na origem
 * (virada para +Z). `raio` deve ser um pouco maior que o do tubo.
 */
export function etiquetaCurva(raio: number, altura: number, seg = 24) {
  const largura = altura * (256 / 220); // mantém a proporção do desenho
  const arco = largura / raio;
  const geo = new THREE.CylinderGeometry(raio, raio, altura, seg, 1, true, -arco / 2, arco);
  const mat = new THREE.MeshStandardMaterial({ map: texturaHG(), roughness: 0.38, metalness: 0.15 });
  return new THREE.Mesh(geo, mat);
}
