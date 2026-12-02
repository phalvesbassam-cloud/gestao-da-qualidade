// Componente React do "carro invisível" (a cena 3D fica em veiculo3d.ts e só é
// baixada quando este componente aparece na tela).
import { useEffect, useRef, type CSSProperties } from "react";

export type PecaId =
  | "amortecedor"
  | "mola"
  | "coxim"
  | "batente"
  | "bandeja"
  | "pivo"
  | "bieleta"
  | "semieixo"
  | "cubo"
  | "terminal"
  | "caixa";

/** Peças da linha Nakata mostradas na abertura (o amortecedor vem primeiro: é o protagonista). */
/** `baixo`: rótulo aponta para baixo · `esq`: rótulo sempre à esquerda da peça. */
export const PECAS: { id: PecaId; nome: string; baixo?: boolean; esq?: boolean; dir?: boolean }[] = [
  { id: "amortecedor", nome: "Amortecedor", baixo: true, dir: true },
  { id: "mola", nome: "Mola helicoidal", dir: true },
  { id: "coxim", nome: "Coxim", dir: true },
  { id: "batente", nome: "Batente e coifa", dir: true, baixo: true },
  { id: "bandeja", nome: "Bandeja", baixo: true, esq: true },
  { id: "pivo", nome: "Pivô", baixo: true },
  { id: "bieleta", nome: "Bieleta" },
  { id: "semieixo", nome: "Semieixo", baixo: true },
  { id: "cubo", nome: "Cubo de roda" },
  { id: "terminal", nome: "Terminal de direção" },
  { id: "caixa", nome: "Caixa de direção" },
];

/** Estado lido a cada quadro pela cena 3D — a coreografia (GSAP) anima estes números. */
export type EstadoVeiculo = {
  montagem: number; // 0 = peças explodidas · 1 = montado e rodando
  luz: number; // 0 → 1
  orbita: number; // ângulo da câmera em volta do eixo (rad)
  altura: number; // altura da câmera acima do alvo
  distancia: number;
  deslocX: number; // desloca o eixo para a direita do quadro (fração da largura)
  destaque: number; // brilho do amortecedor
};

export const estadoInicial = (): EstadoVeiculo => ({
  montagem: 0,
  luz: 0.25,
  orbita: 1.05,
  altura: 0.55,
  distancia: 4.2,
  deslocX: 0.15,
  destaque: 0,
});

function perfil() {
  const reduzido = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
  const nav = navigator as Navigator & { deviceMemory?: number };
  const leve = (nav.hardwareConcurrency ?? 8) <= 4 || (nav.deviceMemory ?? 8) <= 4;
  return { leve, reduzido };
}

export function Veiculo({
  estado,
  rotulos = false,
  className,
  style,
}: {
  estado: EstadoVeiculo;
  rotulos?: boolean;
  className?: string;
  style?: CSSProperties;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rotRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let ativo = true;
    let api: { dispose(): void } | null = null;
    const cv = canvasRef.current;
    if (!cv) return;
    import("./veiculo3d")
      .then((m) => {
        if (!ativo) return;
        try {
          api = m.criarVeiculo(cv, estado, { ...perfil(), rotulos: rotRef.current });
        } catch {
          /* sem WebGL: a cena continua só com luz e tipografia */
        }
      })
      .catch(() => {});
    return () => {
      ativo = false;
      api?.dispose();
    };
  }, [estado]);

  return (
    <div className={className} style={{ position: "absolute", inset: 0, ...style }}>
      <canvas ref={canvasRef} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} aria-hidden />
      {rotulos && (
        <div ref={rotRef} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
          {PECAS.map((p) => (
            <div key={p.id} data-peca={p.id} data-forca={p.esq ? "esq" : p.dir ? "dir" : undefined} className="xp-rotulo" style={{ position: "absolute", left: 0, top: 0 }}>
              <div className={`xp-rotulo-in x1-rot ${p.id === "amortecedor" ? "xp-rotulo-destaque" : ""} ${p.baixo ? "xp-rotulo-baixo" : ""}`}>
                <i />
                <span />
                <b>{p.nome}</b>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
