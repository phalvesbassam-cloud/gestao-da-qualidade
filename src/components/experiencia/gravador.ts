// Gera o "vídeo" da apresentação gravando a própria aba (só o palco 16:9),
// do começo ao fim, e baixa como MP4 (Chrome/Edge recentes) ou WebM.

type Opcoes = {
  /** Elemento do palco: o vídeo é recortado nele (Chrome/Edge). */
  palco: Element | null;
  audio: boolean;
};

export type Gravacao = {
  /** Começa a gravar (chamar logo antes de reiniciar a apresentação). */
  iniciar: () => void;
  /** Encerra e entrega o arquivo. */
  concluir: () => Promise<{ url: string; nome: string; mp4: boolean } | null>;
  /** Encerra sem gerar arquivo. */
  cancelar: () => void;
  /** Avisa quando a pessoa parar o compartilhamento pela barra do navegador. */
  aoInterromper: (fn: () => void) => void;
};

const TIPOS = [
  "video/mp4;codecs=avc1.640028,mp4a.40.2",
  "video/mp4;codecs=avc1.640028",
  "video/mp4;codecs=avc1",
  "video/mp4",
  "video/webm;codecs=vp9,opus",
  "video/webm;codecs=vp9",
  "video/webm",
];

export function gravacaoSuportada() {
  return (
    typeof window !== "undefined" &&
    typeof MediaRecorder !== "undefined" &&
    !!navigator.mediaDevices &&
    "getDisplayMedia" in navigator.mediaDevices
  );
}

/** Abre o seletor do navegador (escolher "Esta guia") e prepara o gravador. */
export async function prepararGravacao({ palco, audio }: Opcoes): Promise<Gravacao> {
  const stream = await navigator.mediaDevices.getDisplayMedia({
    video: { frameRate: { ideal: 60, max: 60 }, width: { ideal: 1920 }, height: { ideal: 1080 } },
    audio,
    preferCurrentTab: true,
    selfBrowserSurface: "include",
    surfaceSwitching: "exclude",
    monitorTypeSurfaces: "exclude",
  } as DisplayMediaStreamOptions);
  const [video] = stream.getVideoTracks();
  // Recorta só o palco (sem as faixas pretas da janela), onde o navegador permite.
  try {
    const CT = (window as unknown as { CropTarget?: { fromElement: (e: Element) => Promise<unknown> } }).CropTarget;
    const t = video as MediaStreamTrack & { cropTo?: (alvo: unknown) => Promise<void> };
    if (CT && palco && t.cropTo) await t.cropTo(await CT.fromElement(palco));
  } catch {
    /* sem recorte: grava a aba inteira */
  }
  const mime = TIPOS.find((t) => MediaRecorder.isTypeSupported(t)) ?? "";
  const rec = new MediaRecorder(stream, {
    ...(mime ? { mimeType: mime } : {}),
    videoBitsPerSecond: 16_000_000,
    audioBitsPerSecond: 192_000,
  });
  const partes: Blob[] = [];
  rec.ondataavailable = (e) => {
    if (e.data.size) partes.push(e.data);
  };
  const parar = () => stream.getTracks().forEach((t) => t.stop());
  let interrompido: (() => void) | null = null;
  video.addEventListener("ended", () => interrompido?.());

  return {
    iniciar: () => rec.start(1000),
    aoInterromper: (fn) => {
      interrompido = fn;
    },
    cancelar: () => {
      interrompido = null;
      if (rec.state !== "inactive") rec.stop();
      parar();
    },
    concluir: () =>
      new Promise((ok) => {
        interrompido = null;
        const fechar = () => {
          parar();
          if (!partes.length) return ok(null);
          const tipo = rec.mimeType || mime || "video/webm";
          const mp4 = tipo.includes("mp4");
          const blob = new Blob(partes, { type: mp4 ? "video/mp4" : "video/webm" });
          ok({ url: URL.createObjectURL(blob), nome: `experiencia-qualidade.${mp4 ? "mp4" : "webm"}`, mp4 });
        };
        if (rec.state === "inactive") return fechar();
        rec.onstop = fechar;
        rec.stop();
      }),
  };
}

export function baixarArquivo(url: string, nome: string) {
  const a = document.createElement("a");
  a.href = url;
  a.download = nome;
  document.body.appendChild(a);
  a.click();
  a.remove();
}
