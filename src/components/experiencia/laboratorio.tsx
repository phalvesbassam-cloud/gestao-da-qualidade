// Componente React do laboratório 3D (Pronello + Starrett). A cena three.js fica
// em laboratorio3d.ts e só é baixada quando este componente aparece.
import { useEffect, useRef, type CSSProperties } from "react";

/** Estado lido a cada quadro pela cena 3D — a coreografia (GSAP) anima estes números. */
export type EstadoLab = {
  fase: number; // ciclos do ensaio (o amortecedor sobe e desce)
  amp: number; // 0 = parado · 1 = curso completo
  luz: number;
  orbita: number; // ângulo da câmera em volta da máquina (rad)
  altura: number; // altura da câmera acima do alvo
  distancia: number;
  deslocX: number; // desloca a máquina para a direita do quadro (fração da largura)
  foco: number; // 0 = Pronello · 1 = Starrett
  calc: number; // 0 → 1: software da Starrett calculando F1 e F3
};

export const estadoLabInicial = (): EstadoLab => ({
  fase: 0,
  amp: 0,
  luz: 0.2,
  orbita: 0.6,
  altura: 0.7,
  distancia: 5.4,
  deslocX: 0.2,
  foco: 0,
  calc: 0,
});

export const ROTULOS_LAB: { id: string; nome: string; grupo: "a" | "b"; baixo?: boolean; esq?: boolean }[] = [
  { id: "celula", nome: "Célula de carga", grupo: "a" },
  { id: "amortecedor", nome: "Amortecedor em ensaio", grupo: "a" },
  { id: "atuador", nome: "Atuador · curso controlado", grupo: "a", baixo: true },
  { id: "garra", nome: "Garra · amortecedor fixado", grupo: "b" },
  { id: "tela", nome: "Software · F1, F2 e F3", grupo: "b", baixo: true, esq: true },
];

function perfil() {
  const reduzido = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
  const nav = navigator as Navigator & { deviceMemory?: number };
  const leve = (nav.hardwareConcurrency ?? 8) <= 4 || (nav.deviceMemory ?? 8) <= 4;
  return { leve, reduzido };
}

export function Laboratorio({ estado, className, style }: { estado: EstadoLab; className?: string; style?: CSSProperties }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rotRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let ativo = true;
    let api: { dispose(): void } | null = null;
    const cv = canvasRef.current;
    if (!cv) return;
    import("./laboratorio3d")
      .then((m) => {
        if (!ativo) return;
        try {
          api = m.criarLaboratorio(cv, estado, { ...perfil(), rotulos: rotRef.current });
        } catch {
          /* sem WebGL: a cena continua só com tipografia e osciloscópio */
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
      <div ref={rotRef} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
        {ROTULOS_LAB.map((p) => (
          <div key={p.id} data-peca={p.id} data-forca={p.esq ? "esq" : "dir"} className="xp-rotulo" style={{ position: "absolute", left: 0, top: 0 }}>
            <div className={`xp-rotulo-in ${p.grupo === "a" ? "x2-rot" : "x2b-rot"} ${p.baixo ? "xp-rotulo-baixo" : ""}`}>
              <i />
              <span />
              <b>{p.nome}</b>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
