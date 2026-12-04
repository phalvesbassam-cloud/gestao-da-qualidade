// EXPERIÊNCIA — tela inicial, modo Explorar (scroll) e modo Apresentação (TV).
import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useRouter } from "@tanstack/react-router";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowLeft, Download, Expand, Minimize, Pause, Play, RotateCcw, Volume2, VolumeX, X } from "lucide-react";

import { EXPERIENCIA, CAPITULOS, duracaoTotalTv } from "@/lib/experiencia/conteudo";
import { useOrganograma, ORG_PADRAO, fotoUrls, lerOrgCache, LIDERANCA, type OrgData } from "@/lib/org";
import { Cenas, type Integrante } from "./cenas";

/** As cenas são pesadas (SVG + 3D): só re-renderizam se o time mudar — trocar de
 *  capítulo na barra de progresso não pode redesenhar tudo (isso engasgava o vídeo). */
const CenasFixas = memo(Cenas);
import { Veiculo, estadoInicial } from "./veiculo";
import { construirLinhaDoTempo, type Marco } from "./coreografia";
import { Trilha } from "./trilha";
import { baixarArquivo, gravacaoSuportada, prepararGravacao, type Gravacao } from "./gravador";

type EstadoGravacao =
  | null
  | { fase: "instrucoes" | "preparando" | "gravando" }
  | { fase: "pronto"; url: string; nome: string; mp4: boolean }
  | { fase: "erro"; msg: string };

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

type Tela = "inicio" | "explorar" | "tv";

function perfil() {
  if (typeof window === "undefined") return { leve: false, reduzido: false };
  const reduzido = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  const leve =
    (nav.hardwareConcurrency ?? 8) <= 4 || (nav.deviceMemory ?? 8) <= 4 || nav.connection?.saveData === true;
  return { leve, reduzido };
}

type IntegranteBruto = Integrante & { fotos: string[] };

/** Nome, cargo e foto saem sempre do organograma (planilha), na ordem das áreas. */
function integrantesDe(org: OrgData): IntegranteBruto[] {
  const ordemArea = (id: string) => (id === LIDERANCA ? -1 : org.areas.findIndex((a) => a.id === id));
  return [...org.pessoas]
    .sort((a, b) => ordemArea(a.areaId) - ordemArea(b.areaId) || a.ordem - b.ordem)
    .map((p) => {
      const fotos = fotoUrls(p.foto);
      return { id: p.id, nome: p.nome, cargo: p.cargo, foto: fotos[0] ?? "", fotos };
    });
}

/** Carrega a imagem de verdade (até decodificar); falha ou demora demais = false. */
function carregaImagem(url: string, limiteMs = 8000) {
  return new Promise<boolean>((ok) => {
    const img = new Image();
    const t = setTimeout(() => ok(false), limiteMs);
    img.onload = () => {
      clearTimeout(t);
      img.decode?.().then(() => ok(true), () => ok(true)) ?? ok(true);
    };
    img.onerror = () => {
      clearTimeout(t);
      ok(false);
    };
    img.src = url;
  });
}

/** Para cada pessoa, usa o primeiro endereço de foto que realmente carrega
 *  (tenta de novo e usa os reservas do Drive); só sem nenhum vira iniciais. */
async function resolverFotos(lista: IntegranteBruto[]): Promise<Integrante[]> {
  return Promise.all(
    lista.map(async ({ fotos, ...p }) => {
      for (let rodada = 0; rodada < 2; rodada++) {
        for (const u of fotos) if (await carregaImagem(u)) return { ...p, foto: u };
      }
      return { ...p, foto: "" };
    }),
  );
}

const chaveTime = (t: Integrante[]) => t.map((p) => `${p.id}|${p.nome}|${p.cargo}|${p.foto.length}|${p.foto.slice(-48)}`).join("§");

/** Time com as fotos já testadas; o array só muda quando algo realmente muda. */
function useTimeResolvido(bruto: IntegranteBruto[]) {
  const [estado, setEstado] = useState<{ time: Integrante[]; de: IntegranteBruto[] | null }>(() => ({
    time: bruto.map(({ fotos: _f, ...p }) => p),
    de: null,
  }));
  useEffect(() => {
    let vivo = true;
    resolverFotos(bruto).then((time) => {
      if (!vivo) return;
      setEstado((e) => ({ time: chaveTime(e.time) === chaveTime(time) ? e.time : time, de: bruto }));
    });
    return () => {
      vivo = false;
    };
  }, [bruto]);
  return { time: estado.time, resolvido: estado.de === bruto };
}

async function preCarregar(urls: string[], limiteMs = 3500) {
  const tarefas = urls.filter(Boolean).map(
    (u) =>
      new Promise<void>((ok) => {
        const img = new Image();
        img.onload = img.onerror = () => ok();
        img.src = u;
        img.decode?.().then(() => ok(), () => ok());
      }),
  );
  await Promise.race([Promise.all(tarefas), new Promise((ok) => setTimeout(ok, limiteMs))]);
}

function midiasDaExperiencia() {
  const c = EXPERIENCIA.cenas;
  return [
    c.abertura.foto?.src,
    ...c.performance.fotos.map((f) => f.src),
    ...c.precisao.fotos.map((f) => f.src),
    ...c.inteligencia.fotos.map((f) => f.src),
    c.pessoas.fotoTime?.src,
  ].filter(Boolean) as string[];
}

// ── Atmosfera ──────────────────────────────────────────────────────────────
function useGrao() {
  const [url, setUrl] = useState("");
  useEffect(() => {
    const cv = document.createElement("canvas");
    cv.width = cv.height = 180;
    const g = cv.getContext("2d");
    if (!g) return;
    const img = g.createImageData(180, 180);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = Math.random() * 255;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    setUrl(cv.toDataURL("image/png"));
  }, []);
  return url;
}

function Poeira({ ativa }: { ativa: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current;
    if (!cv || !ativa) return;
    const g = cv.getContext("2d");
    if (!g) return;
    let raf = 0;
    const dpr = 0.6; // poeira é desfocada: meia resolução basta e alivia a GPU
    const ajusta = () => {
      cv.width = cv.clientWidth * dpr;
      cv.height = cv.clientHeight * dpr;
    };
    ajusta();
    window.addEventListener("resize", ajusta);
    const N = 55;
    const ps = Array.from({ length: N }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 0.4 + Math.random() * 1.6,
      v: 0.00015 + Math.random() * 0.0006,
      d: (Math.random() - 0.5) * 0.0002,
      a: 0.15 + Math.random() * 0.5,
      q: Math.random() < 0.25,
    }));
    g.globalCompositeOperation = "lighter";
    let par = false;
    const passo = () => {
      raf = requestAnimationFrame(passo);
      par = !par;
      if (par) return; // 30 quadros/s bastam para a poeira
      g.clearRect(0, 0, cv.width, cv.height);
      for (const p of ps) {
        p.y -= p.v * 2;
        p.x += (p.d + Math.sin((p.y + p.r) * 12) * 0.00012) * 2;
        if (p.y < -0.02) {
          p.y = 1.02;
          p.x = Math.random();
        }
        g.beginPath();
        g.fillStyle = p.q ? `rgba(255,90,70,${p.a})` : `rgba(255,240,225,${p.a * 0.7})`;
        g.arc(p.x * cv.width, p.y * cv.height, p.r * dpr, 0, Math.PI * 2);
        g.fill();
      }
    };
    raf = requestAnimationFrame(passo);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", ajusta);
    };
  }, [ativa]);
  return <canvas ref={ref} className="xp-poeira" aria-hidden />;
}

/** Teatro: palco 1920×1080 escalado para caber na tela, com grão, vinheta e poeira. */
function Teatro({ raizRef, time, tv, leve, extras }: { raizRef: React.RefObject<HTMLDivElement | null>; time: Integrante[]; tv?: boolean; leve: boolean; extras?: ReactNode }) {
  const grao = useGrao();
  useIsoLayoutEffect(() => {
    const el = raizRef.current;
    if (!el) return;
    const ajusta = () => {
      const s = Math.min(window.innerWidth / 1920, window.innerHeight / 1080);
      el.style.setProperty("--xp-s", String(s));
    };
    ajusta();
    window.addEventListener("resize", ajusta);
    return () => window.removeEventListener("resize", ajusta);
  }, [raizRef]);
  return (
    <div ref={raizRef} className="xp-teatro" aria-hidden={false}>
      <div className="xp-palco">
        <CenasFixas time={time} />
      </div>
      <div className="xp-cortina esq" />
      <div className="xp-cortina dir" />
      <div className="xp-cortina topo" />
      <div className="xp-cortina base" />
      <Poeira ativa={!leve} />
      <div className="xp-flash" />
      <div className="xp-vinheta" />
      {grao && <div className="xp-grao" style={{ backgroundImage: `url(${grao})` }} />}
      {tv && (
        <>
          <div className="xp-faixa topo" />
          <div className="xp-faixa base" />
        </>
      )}
      {extras}
    </div>
  );
}

// ── Tela inicial ───────────────────────────────────────────────────────────
function Inicio({ onAssistir, onExplorar, onSistema }: { onAssistir: () => void; onExplorar: () => void; onSistema: () => void }) {
  const raiz = useRef<HTMLDivElement>(null);
  const veiculo = useRef(estadoInicial());
  const minutos = Math.round(duracaoTotalTv() / 60);
  useIsoLayoutEffect(() => {
    if (!raiz.current) return;
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: "expo.out" } });
      tl.from(".xi-glow", { opacity: 0, scale: 0.6, duration: 2.6, ease: "power2.out" }, 0)
        .from(".xi-disco", { opacity: 0, duration: 1.6, ease: "power2.out" }, 0.2)
        .to(veiculo.current, { luz: 1, duration: 2.4, ease: "power2.inOut" }, 0.2)
        .to(veiculo.current, { montagem: 1, duration: 3.4, ease: "power1.inOut" }, 0.4)
        .to(veiculo.current, { orbita: 0.52, altura: 0.4, distancia: 3.05, deslocX: 0.22, duration: 4, ease: "sine.inOut" }, 0.4)
        .to(veiculo.current, { destaque: 0.6, duration: 1 }, 3.4)
        .from(".xi-linha > span", { yPercent: 150, rotate: 2, transformOrigin: "0% 0%", duration: 1.4, stagger: 0.1 }, 0.5)
        .from(".xi-acao", { opacity: 0, y: 24, duration: 1.2, stagger: 0.12 }, 1.1)
        .from(".xi-cap", { opacity: 0, y: 10, duration: 0.8, stagger: 0.06 }, 1.4);
      // depois de montado, a câmera passeia devagar em volta do eixo
      gsap.to(veiculo.current, { orbita: -0.15, duration: 14, ease: "sine.inOut", yoyo: true, repeat: -1, delay: 4.4 });
    }, raiz);
    return () => ctx.revert();
  }, []);
  return (
    <div ref={raiz} className="xp xp-fixo" style={{ position: "fixed", inset: 0, overflow: "hidden" }}>
      <div className="xi-glow" style={{ position: "absolute", right: "-30vw", top: "-50vh", width: "110vw", height: "110vw", borderRadius: "50%", background: "radial-gradient(circle, rgba(236,28,36,.5) 0%, rgba(150,12,18,.25) 30%, transparent 62%)" }} />
      <div className="xi-disco" style={{ position: "absolute", inset: 0 }}>
        <Veiculo estado={veiculo.current} />
      </div>
      <div style={{ position: "absolute", inset: 0, background: "linear-gradient(90deg, rgba(5,5,6,.92) 0%, rgba(5,5,6,.62) 26%, rgba(5,5,6,.08) 50%, transparent 62%)" }} />
      <div className="xp-vinheta" />

      <button type="button" className="xp-btn xi-acao" onClick={onSistema} style={{ position: "absolute", top: 28, left: 32, zIndex: 5 }}>
        <ArrowLeft size={14} /> Voltar ao sistema
      </button>

      <div style={{ position: "absolute", left: "clamp(20px, 6vw, 120px)", width: "min(54vw, 900px)", minWidth: 300, top: "50%", transform: "translateY(-54%)", zIndex: 4 }}>
        <div className="xi-linha xp-linha">
          <span className="xp-kicker" style={{ fontSize: "clamp(10px, .9vw, 14px)" }}>{EXPERIENCIA.inicio.kicker}</span>
        </div>
        <h1 className="xi-titulo" style={{ marginTop: "2.6vh" }}>
          <span className="xi-linha xp-linha">
            <span>{EXPERIENCIA.inicio.titulo[0]}</span>
          </span>
          <span className="xi-linha xp-linha">
            <span className="xp-red">{EXPERIENCIA.inicio.titulo[1]}</span>
          </span>
        </h1>
        <div className="xi-linha xp-linha" style={{ maxWidth: 560, marginTop: "3vh" }}>
          <span className="xp-p" style={{ fontSize: "clamp(15px, 1.25vw, 21px)" }}>{EXPERIENCIA.inicio.texto}</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 18, marginTop: "5vh" }}>
          <button type="button" className="xp-assistir xi-acao" onClick={onAssistir} autoFocus>
            <span className="xp-assistir-play">
              <Play size={26} fill="#fff" color="#fff" style={{ marginLeft: 4 }} />
            </span>
            <span>
              <strong>Assistir apresentação</strong>
              <small>Tela cheia · ≈ {minutos} min · ideal para TV</small>
            </span>
          </button>
          <button type="button" className="xp-explorar xi-acao" onClick={onExplorar}>
            <span className="xp-sublinha">Explorar experiência</span>
            <span aria-hidden style={{ color: "var(--xp-red)" }}>↓</span>
          </button>
        </div>
      </div>

      <div style={{ position: "absolute", left: "clamp(20px, 7vw, 140px)", right: 24, bottom: 34, display: "flex", flexWrap: "wrap", gap: "10px 34px", zIndex: 4 }}>
        {CAPITULOS.map((c) => (
          <span key={c.id} className="xi-cap xp-mono" style={{ fontSize: 10, color: "var(--xp-dim)" }}>
            <span style={{ color: "var(--xp-red)", marginRight: 10 }}>{c.numero}</span>
            {c.rotulo}
          </span>
        ))}
      </div>
    </div>
  );
}

// ── Modo Explorar (scroll) ─────────────────────────────────────────────────
function Explorar({ time, trilha, onAssistir, onInicio, onSistema }: { time: Integrante[]; trilha: Trilha; onAssistir: () => void; onInicio: () => void; onSistema: () => void }) {
  const raiz = useRef<HTMLDivElement>(null);
  const trilho = useRef<HTMLDivElement>(null);
  const barra = useRef<HTMLElement>(null);
  const st = useRef<ScrollTrigger | null>(null);
  const marcosRef = useRef<Marco[]>([]);
  const totalRef = useRef(1);
  const [ativo, setAtivo] = useState(0);
  const [inicioScroll, setInicioScroll] = useState(true);
  const [fim, setFim] = useState(false);
  const [som, setSom] = useState(false);
  const { leve, reduzido } = useMemo(perfil, []);

  useIsoLayoutEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    window.scrollTo(0, 0);
    const el = raiz.current;
    if (!el || !trilho.current) return;
    const ctx = gsap.context(() => {
      const { tl, marcos, total } = construirLinhaDoTempo(el, "explorar", { leve, reduzido });
      marcosRef.current = marcos;
      totalRef.current = total;
      st.current = ScrollTrigger.create({
        trigger: trilho.current,
        start: "top top",
        end: "bottom bottom",
        scrub: reduzido ? true : 1,
        animation: tl,
        onUpdate: (self) => {
          const p = self.progress;
          if (barra.current) barra.current.style.transform = `scaleX(${p})`;
          const t = p * total;
          let idx = 0;
          marcos.forEach((m, i) => {
            if (t >= m.inicio - 0.5) idx = i;
          });
          setAtivo(idx);
          setInicioScroll(p < 0.012);
          setFim(p > 0.985);
          trilha.definirNivel([0.3, 0.75, 0.6, 0.55, p > 0.86 ? 0.85 : 1][idx]);
        },
      });
    }, el);
    return () => {
      st.current = null;
      ctx.revert();
    };
  }, [leve, reduzido, trilha, time]);

  const irPara = (i: number) => {
    const s = st.current;
    const m = marcosRef.current[i];
    if (!s || !m) return;
    const alvo = s.start + (s.end - s.start) * ((m.inicio + (i === 0 ? 0 : 0.6)) / totalRef.current);
    window.scrollTo({ top: alvo, behavior: reduzido ? "auto" : "smooth" });
  };

  const alternarSom = async () => {
    if (!som) {
      await trilha.iniciar();
      trilha.definirMudo(false);
      setSom(true);
    } else {
      trilha.definirMudo(true);
      setSom(false);
    }
  };

  return (
    <div className={`xp xp-explorando ${leve ? "xp-leve" : ""}`}>
      <Teatro raizRef={raiz} time={time} leve={leve} />
      <div ref={trilho} style={{ height: "1250vh", position: "relative", zIndex: 1 }} />
      <div className="xp-progresso">
        <b ref={barra} />
      </div>
      <div className="xp-topo" style={{ pointerEvents: "none" }}>
        <div style={{ display: "flex", gap: 10, pointerEvents: "auto" }}>
          <button type="button" className="xp-btn" onClick={onSistema}>
            <ArrowLeft size={14} /> Sistema
          </button>
          <button type="button" className="xp-btn" onClick={onInicio}>
            Início
          </button>
        </div>
        <div style={{ display: "flex", gap: 10, pointerEvents: "auto" }}>
          {EXPERIENCIA.trilha.ativa && <button type="button" className="xp-btn xp-btn-icone" onClick={alternarSom} aria-label={som ? "Desligar som" : "Ligar som"} title={som ? "Desligar som" : "Ligar trilha sonora"}>
            {som ? <Volume2 size={16} /> : <VolumeX size={16} />}
          </button>}
          <button type="button" className="xp-btn xp-btn-red" onClick={onAssistir}>
            <Play size={13} fill="#fff" /> Assistir apresentação
          </button>
        </div>
      </div>
      <nav className="xp-capitulos" aria-label="Capítulos">
        {CAPITULOS.map((c, i) => (
          <button key={c.id} type="button" data-ativo={ativo === i} onClick={() => irPara(i)}>
            <span>{c.rotulo}</span>
            {c.numero}
            <i />
          </button>
        ))}
      </nav>
      {inicioScroll && (
        <div className="xp-role">
          ROLE PARA EXPLORAR
          <i />
        </div>
      )}
      {fim && (
        <div className="xp-ui-camada" style={{ pointerEvents: "none" }}>
          <div style={{ position: "fixed", left: 0, right: 0, bottom: 40, display: "flex", justifyContent: "center", gap: 14, flexWrap: "wrap", pointerEvents: "auto" }}>
            <button type="button" className="xp-btn xp-btn-red" onClick={onAssistir}>
              <Play size={13} fill="#fff" /> Assistir apresentação
            </button>
            <button type="button" className="xp-btn" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>
              <RotateCcw size={13} /> Do começo
            </button>
            <button type="button" className="xp-btn" onClick={onSistema}>
              <ArrowLeft size={13} /> Voltar ao sistema
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Modo Apresentação (TV) ─────────────────────────────────────────────────
function Apresentacao({ time, aguardarTime, trilha, onSair, onSistema, onExplorar }: { time: Integrante[]; aguardarTime: boolean; trilha: Trilha; onSair: () => void; onSistema: () => void; onExplorar: () => void }) {
  const raiz = useRef<HTMLDivElement>(null);
  const tlRef = useRef<gsap.core.Timeline | null>(null);
  const barras = useRef<(HTMLElement | null)[]>([]);
  const saidaProgramada = useRef(false);
  const [midiasOk, setMidiasOk] = useState(false);
  const [esgotou, setEsgotou] = useState(false);
  const retomarEm = useRef(0);
  const [tocando, setTocando] = useState(true);
  const [ativo, setAtivo] = useState(0);
  const [ocultar, setOcultar] = useState(false);
  const [fim, setFim] = useState(false);
  const [mudo, setMudo] = useState(false);
  const [telaCheia, setTelaCheia] = useState(false);
  const [marcos, setMarcos] = useState<Marco[]>([]);
  const { leve, reduzido } = useMemo(perfil, []);
  // gravação do vídeo (MP4)
  const [gravacao, setGravacao] = useState<EstadoGravacao>(null);
  const gravRef = useRef<Gravacao | null>(null);
  const emGravacao = useRef(false); // o seletor do navegador pode tirar da tela cheia
  const fimGravacaoRef = useRef<(() => void) | null>(null);
  const tituloAntes = useRef("");

  // pré-carrega as mídias e espera o organograma (fotos, nomes e cargos atuais);
  // se a planilha não responder em 25 s, começa com a última versão conhecida.
  useEffect(() => {
    let vivo = true;
    preCarregar(midiasDaExperiencia()).then(() => vivo && setMidiasOk(true));
    const t = setTimeout(() => vivo && setEsgotou(true), 25000);
    return () => {
      vivo = false;
      clearTimeout(t);
    };
  }, []);
  const pronto = midiasOk && (!aguardarTime || esgotou);

  useIsoLayoutEffect(() => {
    if (!pronto) return;
    const el = raiz.current;
    if (!el) return;
    let raf = 0;
    const ctx = gsap.context(() => {
      const { tl, marcos: ms, total } = construirLinhaDoTempo(el, "tv", {
        leve,
        reduzido,
        trilha: (n) => trilha.definirNivel(n),
      });
      setMarcos(ms);
      tlRef.current = tl;
      if (import.meta.env.DEV) (window as unknown as { __xpTv?: gsap.core.Timeline }).__xpTv = tl;
      tl.eventCallback("onComplete", () => {
        if (gravRef.current) {
          // gravando: para no último quadro e entrega o vídeo
          tl.pause();
          setTimeout(() => fimGravacaoRef.current?.(), 400);
          return;
        }
        if (EXPERIENCIA.apresentacao.repetir) {
          tl.restart();
        } else {
          setFim(true);
          setTocando(false);
          trilha.definirNivel(0.1);
        }
      });
      // organograma chegou depois de começar: remonta e continua do mesmo ponto
      if (retomarEm.current > 0) tl.seek(retomarEm.current, false);
      tl.play();
      const loop = () => {
        const t = tl.time();
        let idx = 0;
        ms.forEach((m, i) => {
          const b = barras.current[i];
          const p = Math.max(0, Math.min(1, (t - m.inicio) / m.duracao));
          if (b) b.style.transform = `scaleX(${p})`;
          if (t >= m.inicio) idx = i;
        });
        setAtivo((a) => (a === idx ? a : idx));
        if (t >= total && !EXPERIENCIA.apresentacao.repetir) return;
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
      // vídeos reais (se configurados) tocam junto
      el.querySelectorAll("video").forEach((v) => v.play().catch(() => {}));
    }, el);
    return () => {
      cancelAnimationFrame(raf);
      retomarEm.current = tlRef.current?.time() ?? 0;
      tlRef.current = null;
      ctx.revert();
    };
  }, [pronto, leve, reduzido, trilha, time]);

  const pausarContinuar = useCallback(() => {
    const tl = tlRef.current;
    if (!tl) return;
    if (fim) return;
    if (tl.paused()) {
      tl.resume();
      trilha.retomar();
      setTocando(true);
    } else {
      tl.pause();
      trilha.pausar();
      setTocando(false);
    }
  }, [fim, trilha]);

  const reiniciar = useCallback(() => {
    const tl = tlRef.current;
    if (!tl) return;
    setFim(false);
    setTocando(true);
    trilha.retomar();
    tl.restart();
    // reinicia o laço de progresso
    const ms = marcos;
    const loop = () => {
      const t = tl.time();
      let idx = 0;
      ms.forEach((m, i) => {
        const b = barras.current[i];
        const p = Math.max(0, Math.min(1, (t - m.inicio) / m.duracao));
        if (b) b.style.transform = `scaleX(${p})`;
        if (t >= m.inicio) idx = i;
      });
      setAtivo((a) => (a === idx ? a : idx));
      if (!tl.isActive() && tl.progress() >= 1) return;
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }, [marcos, trilha]);

  const finalizarGravacao = useCallback(async () => {
    const g = gravRef.current;
    if (!g) return;
    gravRef.current = null;
    const res = await g.concluir();
    emGravacao.current = false;
    if (tituloAntes.current) document.title = tituloAntes.current;
    if (!res) {
      setGravacao({ fase: "erro", msg: "A gravação não gerou nenhum vídeo. Tente de novo." });
      return;
    }
    baixarArquivo(res.url, res.nome);
    setGravacao({ fase: "pronto", ...res });
  }, []);
  fimGravacaoRef.current = finalizarGravacao;

  const cancelarGravacao = useCallback(() => {
    gravRef.current?.cancelar();
    gravRef.current = null;
    emGravacao.current = false;
    if (tituloAntes.current) document.title = tituloAntes.current;
    setGravacao(null);
  }, []);

  const gravar = async () => {
    if (!gravacaoSuportada()) {
      setGravacao({ fase: "erro", msg: "Este navegador não permite gravar a tela. Use o Google Chrome ou o Microsoft Edge no computador." });
      return;
    }
    emGravacao.current = true;
    setGravacao({ fase: "preparando" });
    try {
      const g = await prepararGravacao({
        palco: raiz.current?.querySelector(".xp-palco") ?? null,
        audio: EXPERIENCIA.trilha.ativa && !mudo,
      });
      gravRef.current = g;
      g.aoInterromper(() => {
        tlRef.current?.pause();
        finalizarGravacao();
      });
      tituloAntes.current = document.title;
      setGravacao({ fase: "gravando" });
      // espera o aviso e os controles sumirem antes do primeiro quadro
      await new Promise((ok) => setTimeout(ok, 800));
      if (gravRef.current !== g) return;
      g.iniciar();
      reiniciar();
    } catch (e) {
      emGravacao.current = false;
      gravRef.current = null;
      const negou = e instanceof DOMException && e.name === "NotAllowedError";
      if (negou) {
        // desistiu no seletor do navegador: volta a tocar de onde parou
        setGravacao(null);
        tlRef.current?.resume();
        trilha.retomar();
        setTocando(true);
      } else {
        setGravacao({ fase: "erro", msg: "Não foi possível iniciar a gravação. Tente de novo pelo Chrome ou Edge." });
      }
    }
  };

  // progresso da gravação no título da aba (nada aparece por cima do vídeo)
  const gravando = gravacao?.fase === "gravando";
  useEffect(() => {
    if (!gravando) return;
    const id = setInterval(() => {
      const tl = tlRef.current;
      if (tl) document.title = `● Gravando ${Math.round(tl.progress() * 100)}% · Experiência`;
    }, 500);
    return () => clearInterval(id);
  }, [gravando]);

  // saiu da apresentação no meio da gravação: descarta
  useEffect(() => () => gravRef.current?.cancelar(), []);

  const pular = (i: number) => {
    const tl = tlRef.current;
    const m = marcos[i];
    if (!tl || !m) return;
    setFim(false);
    tl.seek(m.inicio + 0.01);
  };

  const sairTelaCheia = useCallback(async () => {
    if (document.fullscreenElement) {
      saidaProgramada.current = true;
      await Promise.race([document.exitFullscreen().catch(() => {}), new Promise((ok) => setTimeout(ok, 600))]);
    }
  }, []);
  const alternarTelaCheia = async () => {
    if (document.fullscreenElement) await sairTelaCheia();
    else await document.documentElement.requestFullscreen?.().catch(() => {});
  };

  const sair = useCallback(async () => {
    await sairTelaCheia();
    onSair();
  }, [onSair, sairTelaCheia]);

  // ESC no navegador em tela cheia sai da tela cheia antes de chegar aqui:
  // tratamos isso como "sair da apresentação".
  useEffect(() => {
    const aoMudar = () => {
      const cheia = !!document.fullscreenElement;
      setTelaCheia(cheia);
      if (!cheia && emGravacao.current) return;
      if (!cheia) {
        if (saidaProgramada.current) saidaProgramada.current = false;
        else onSair();
      }
    };
    setTelaCheia(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", aoMudar);
    return () => document.removeEventListener("fullscreenchange", aoMudar);
  }, [onSair]);

  // controles somem depois de 3 s sem mexer o mouse
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const mostra = () => {
      setOcultar(false);
      clearTimeout(t);
      t = setTimeout(() => setOcultar(true), 3000);
    };
    mostra();
    window.addEventListener("mousemove", mostra);
    window.addEventListener("pointerdown", mostra);
    window.addEventListener("keydown", mostra);
    return () => {
      clearTimeout(t);
      window.removeEventListener("mousemove", mostra);
      window.removeEventListener("pointerdown", mostra);
      window.removeEventListener("keydown", mostra);
    };
  }, []);

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (gravRef.current || emGravacao.current) {
        if (e.key === "Escape") cancelarGravacao();
        return;
      }
      if (e.code === "Space") {
        e.preventDefault();
        pausarContinuar();
      } else if (e.key === "Escape") {
        sair();
      } else if (e.key === "r" || e.key === "R") {
        reiniciar();
      } else if (e.key === "m" || e.key === "M") {
        setMudo((m) => {
          trilha.definirMudo(!m);
          return !m;
        });
      }
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [pausarContinuar, reiniciar, sair, trilha, cancelarGravacao]);

  const esconder = (ocultar && tocando && !fim) || gravando || gravacao?.fase === "preparando";

  return (
    <div className={`xp xp-fixo ${leve ? "xp-leve" : ""} ${esconder ? "xp-esconde-cursor" : ""}`}>
      {!pronto && (
        <div className="xp-carregando">
          <div>
            {midiasOk ? "Buscando organograma atualizado" : "Preparando apresentação"}
            <i />
          </div>
        </div>
      )}
      <Teatro raizRef={raiz} time={time} tv leve={leve} />
      <div className="xp-topo" data-oculto={esconder}>
        <span className="xp-mono" style={{ fontSize: 10, color: "var(--xp-dim)" }}>
          <span style={{ color: "var(--xp-red)" }}>●</span>&nbsp;&nbsp;Apresentação · {EXPERIENCIA.marca.area}
        </span>
        <div style={{ display: "flex", gap: 10 }}>
          <button type="button" className="xp-btn" onClick={onSistema}>
            <ArrowLeft size={14} /> Voltar ao sistema
          </button>
          <button type="button" className="xp-btn xp-btn-icone" onClick={sair} aria-label="Sair da apresentação (Esc)" title="Sair (Esc)">
            <X size={16} />
          </button>
        </div>
      </div>
      <div className="xp-controles" data-oculto={esconder}>
        <div className="xp-trilho-rotulos">
          {marcos.map((m, i) => (
            <span key={m.id} data-ativo={ativo === i} style={{ flex: m.duracao }}>
              {CAPITULOS[i].numero} · {CAPITULOS[i].rotulo}
            </span>
          ))}
        </div>
        <div className="xp-trilho">
          {marcos.map((m, i) => (
            <div key={m.id} style={{ flex: m.duracao }} onClick={() => pular(i)} title={CAPITULOS[i].rotulo}>
              <b ref={(el) => { barras.current[i] = el; }} />
            </div>
          ))}
        </div>
        <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
          <button type="button" className="xp-btn xp-btn-icone" onClick={pausarContinuar} aria-label={tocando ? "Pausar (espaço)" : "Continuar (espaço)"} title={tocando ? "Pausar (espaço)" : "Continuar (espaço)"}>
            {tocando ? <Pause size={16} /> : <Play size={16} />}
          </button>
          <button type="button" className="xp-btn xp-btn-icone" onClick={reiniciar} aria-label="Reiniciar (R)" title="Reiniciar (R)">
            <RotateCcw size={16} />
          </button>
          {EXPERIENCIA.trilha.ativa && (
          <button
            type="button"
            className="xp-btn xp-btn-icone"
            onClick={() => {
              trilha.definirMudo(!mudo);
              setMudo(!mudo);
            }}
            aria-label={mudo ? "Ligar som (M)" : "Silenciar (M)"}
            title={mudo ? "Ligar som (M)" : "Silenciar (M)"}
          >
            {mudo ? <VolumeX size={16} /> : <Volume2 size={16} />}
          </button>
          )}
          <button type="button" className="xp-btn" onClick={alternarTelaCheia}>
            {telaCheia ? <Minimize size={14} /> : <Expand size={14} />} {telaCheia ? "Sair da tela cheia" : "Tela cheia"}
          </button>
          <button
            type="button"
            className="xp-btn"
            onClick={() => {
              tlRef.current?.pause();
              trilha.pausar();
              setTocando(false);
              setGravacao({ fase: "instrucoes" });
            }}
            disabled={!pronto}
            title="Gera o vídeo da apresentação e baixa em MP4"
          >
            <Download size={14} /> Baixar vídeo (MP4)
          </button>
          <span className="xp-mono" style={{ marginLeft: "auto", fontSize: 10, color: "rgba(255,255,255,.4)" }}>
            Espaço pausa · R reinicia · Esc sai · em loop
          </span>
        </div>
      </div>
      {gravacao && gravacao.fase !== "gravando" && gravacao.fase !== "preparando" && (
        <div className="xp-modal" role="dialog" aria-modal="true" aria-label="Baixar vídeo">
          <div className="xp-modal-caixa">
            {gravacao.fase === "instrucoes" && (
              <>
                <span className="xp-mono xp-modal-kicker">Vídeo da apresentação</span>
                <h2>Baixar em MP4</h2>
                <p>
                  O vídeo é gerado gravando a apresentação do começo ao fim, com as fotos e nomes atuais do organograma
                  (≈ {Math.round(duracaoTotalTv() / 60)} min). O download começa sozinho no final.
                </p>
                <ol>
                  <li>
                    Clique em <b>Gravar</b>.
                  </li>
                  <li>
                    Na janela do navegador, escolha <b>Esta guia</b> e clique em <b>Compartilhar</b>.
                  </li>
                  <li>Não troque de aba nem minimize a janela até terminar (Esc cancela).</li>
                </ol>
                <p className="xp-modal-dica">Dica: em tela cheia o vídeo sai com mais resolução. Funciona no Chrome e no Edge.</p>
                <div className="xp-modal-acoes">
                  <button type="button" className="xp-btn xp-btn-red" onClick={gravar} autoFocus>
                    <span style={{ width: 9, height: 9, borderRadius: 9, background: "#fff", display: "inline-block" }} /> Gravar
                  </button>
                  <button
                    type="button"
                    className="xp-btn"
                    onClick={() => {
                      setGravacao(null);
                      pausarContinuar();
                    }}
                  >
                    Cancelar
                  </button>
                </div>
              </>
            )}
            {gravacao.fase === "pronto" && (
              <>
                <span className="xp-mono xp-modal-kicker">Vídeo pronto ✓</span>
                <h2>Download iniciado</h2>
                <p>
                  O arquivo <b>{gravacao.nome}</b> foi salvo na pasta de downloads.
                  {!gravacao.mp4 && " Este navegador só grava em WebM — para sair em MP4, use o Chrome ou o Edge atualizados."}
                </p>
                <div className="xp-modal-acoes">
                  <button type="button" className="xp-btn" onClick={() => baixarArquivo(gravacao.url, gravacao.nome)}>
                    <Download size={13} /> Baixar de novo
                  </button>
                  <button
                    type="button"
                    className="xp-btn xp-btn-red"
                    onClick={() => {
                      setGravacao(null);
                      reiniciar();
                    }}
                  >
                    <Play size={13} fill="#fff" /> Continuar apresentação
                  </button>
                </div>
              </>
            )}
            {gravacao.fase === "erro" && (
              <>
                <span className="xp-mono xp-modal-kicker">Vídeo</span>
                <h2>Não deu para gravar</h2>
                <p>{gravacao.msg}</p>
                <div className="xp-modal-acoes">
                  <button
                    type="button"
                    className="xp-btn"
                    onClick={() => {
                      setGravacao(null);
                      reiniciar();
                    }}
                  >
                    Fechar
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
      {fim && !gravacao && (
        <div className="xp-fim">
          <div style={{ display: "flex", gap: 14, flexWrap: "wrap", justifyContent: "center" }}>
            <button type="button" className="xp-btn xp-btn-red" onClick={reiniciar}>
              <RotateCcw size={13} /> Assistir novamente
            </button>
            <button type="button" className="xp-btn" onClick={onExplorar}>
              Explorar experiência
            </button>
            <button type="button" className="xp-btn" onClick={onSistema}>
              <ArrowLeft size={13} /> Voltar ao sistema
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Raiz ───────────────────────────────────────────────────────────────────
export function Experiencia() {
  const router = useRouter();
  const [tela, setTela] = useState<Tela>("inicio");
  const org = useOrganograma();
  // Enquanto a planilha responde (~8 s), usa a última versão lida neste navegador.
  const [cache, setCache] = useState<OrgData | null>(null);
  useEffect(() => setCache(lerOrgCache()), []);
  const orgFinal = org.data?.org ?? null;
  const bruto = useMemo(() => integrantesDe(orgFinal ?? cache ?? ORG_PADRAO), [orgFinal, cache]);
  const { time, resolvido } = useTimeResolvido(bruto);
  const trilhaRef = useRef<Trilha | null>(null);
  if (!trilhaRef.current) trilhaRef.current = new Trilha(EXPERIENCIA.trilha.arquivo, EXPERIENCIA.trilha.volume, EXPERIENCIA.trilha.ativa);
  const trilha = trilhaRef.current;

  useEffect(() => () => trilha.encerrar(), [trilha]);

  const assistir = useCallback(() => {
    // Tela cheia e áudio só podem começar dentro do clique (sem esperar a resposta).
    if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
    trilha
      .iniciar()
      .then(() => trilha.definirMudo(false))
      .catch(() => {});
    window.scrollTo(0, 0);
    setTela("tv");
  }, [trilha]);

  const sistema = useCallback(() => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    trilha.encerrar();
    router.navigate({ to: "/" });
  }, [router, trilha]);

  const voltarInicio = useCallback(() => {
    trilha.pausar();
    window.scrollTo(0, 0);
    setTela("inicio");
  }, [trilha]);

  if (tela === "tv")
    return <Apresentacao time={time} aguardarTime={!orgFinal || !resolvido} trilha={trilha} onSair={voltarInicio} onSistema={sistema} onExplorar={() => setTela("explorar")} />;
  if (tela === "explorar")
    return <Explorar time={time} trilha={trilha} onAssistir={assistir} onInicio={voltarInicio} onSistema={sistema} />;
  return <Inicio onAssistir={assistir} onExplorar={() => setTela("explorar")} onSistema={sistema} />;
}
