// Trilha sonora da Experiência.
// Se houver um arquivo configurado (EXPERIENCIA.trilha.arquivo), ele é usado.
// Caso contrário, uma trilha ambiente cinematográfica é sintetizada ao vivo com
// Web Audio (pads graves, pulso e crescendo no encerramento) — sem depender de
// nenhum serviço externo. Só começa depois de um clique (regra dos navegadores).

type Nivel = number; // 0 (silêncio) → 1 (clímax)

const ACORDES: number[][] = [
  // Lá menor (add9) → Fá maior 7M → Dó maior → Sol (sus) — frequências em Hz
  [110, 164.81, 220, 246.94, 329.63],
  [87.31, 174.61, 220, 261.63, 329.63],
  [130.81, 196, 261.63, 293.66, 392],
  [98, 196, 246.94, 293.66, 392],
];

export class Trilha {
  private ctx: AudioContext | null = null;
  private mestre: GainNode | null = null;
  private filtro: BiquadFilterNode | null = null;
  private vozes: { osc: OscillatorNode[]; g: GainNode }[] = [];
  private pulso: { osc: OscillatorNode; g: GainNode } | null = null;
  private timerAcorde: ReturnType<typeof setInterval> | null = null;
  private timerPulso: ReturnType<typeof setInterval> | null = null;
  private acorde = 0;
  private nivel: Nivel = 0.3;
  private audio: HTMLAudioElement | null = null;
  private mudo = false;
  private volume: number;

  constructor(
    private arquivo: string | null,
    volume = 0.55,
    private ativa = true,
  ) {
    this.volume = volume;
  }

  get tocando() {
    return !!(this.ctx || this.audio);
  }

  /** Precisa ser chamado dentro de um gesto do usuário (clique/tecla). */
  async iniciar() {
    if (!this.ativa) return;
    if (this.tocando) {
      await this.retomar();
      return;
    }
    if (this.arquivo) {
      const a = new Audio(this.arquivo);
      a.loop = true;
      a.volume = this.mudo ? 0 : this.volume;
      this.audio = a;
      try {
        await a.play();
      } catch {
        /* sem áudio: segue em silêncio */
      }
      return;
    }
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    this.ctx = ctx;
    const mestre = ctx.createGain();
    mestre.gain.value = 0;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -18;
    comp.ratio.value = 3;
    const filtro = ctx.createBiquadFilter();
    filtro.type = "lowpass";
    filtro.frequency.value = 600;
    filtro.Q.value = 0.7;
    const reverb = ctx.createConvolver();
    reverb.buffer = this.impulso(ctx, 4.5);
    const molhado = ctx.createGain();
    molhado.gain.value = 0.55;
    filtro.connect(comp);
    filtro.connect(reverb);
    reverb.connect(molhado);
    molhado.connect(comp);
    comp.connect(mestre);
    mestre.connect(ctx.destination);
    this.mestre = mestre;
    this.filtro = filtro;

    const notas = ACORDES[0];
    this.vozes = notas.map((f, i) => {
      const g = ctx.createGain();
      g.gain.value = i === 0 ? 0.16 : 0.07;
      const osc = [-6, 6].map((detune) => {
        const o = ctx.createOscillator();
        o.type = i === 0 ? "triangle" : "sawtooth";
        o.frequency.value = f;
        o.detune.value = detune;
        o.connect(g);
        o.start();
        return o;
      });
      g.connect(filtro);
      return { osc, g };
    });

    // pulso grave (batimento) — mais presente nas cenas de máquina
    const po = ctx.createOscillator();
    po.type = "sine";
    po.frequency.value = 49;
    const pg = ctx.createGain();
    pg.gain.value = 0;
    po.connect(pg);
    pg.connect(comp);
    po.start();
    this.pulso = { osc: po, g: pg };

    this.timerAcorde = setInterval(() => this.proximoAcorde(), 8000);
    this.timerPulso = setInterval(() => this.batida(), 1500);
    this.aplicarNivel(1.5);
  }

  private impulso(ctx: AudioContext, seg: number) {
    const len = Math.floor(ctx.sampleRate * seg);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6);
    }
    return buf;
  }

  private proximoAcorde() {
    if (!this.ctx) return;
    // no clímax (nível alto) fica no acorde maior, mais luminoso
    this.acorde = this.nivel >= 0.95 ? 2 : (this.acorde + 1) % ACORDES.length;
    const notas = ACORDES[this.acorde];
    const t = this.ctx.currentTime;
    this.vozes.forEach((v, i) => v.osc.forEach((o) => o.frequency.setTargetAtTime(notas[i], t, 1.2)));
  }

  private batida() {
    if (!this.ctx || !this.pulso) return;
    const t = this.ctx.currentTime;
    const forca = Math.max(0, (this.nivel - 0.5) * 0.5);
    if (forca <= 0) return;
    const g = this.pulso.g.gain;
    g.cancelScheduledValues(t);
    g.setValueAtTime(0, t);
    g.linearRampToValueAtTime(forca, t + 0.03);
    g.exponentialRampToValueAtTime(0.0001, t + 0.9);
  }

  private aplicarNivel(rampa = 2.5) {
    if (this.audio) {
      this.audio.volume = this.mudo ? 0 : this.volume * (0.4 + this.nivel * 0.6);
      return;
    }
    if (!this.ctx || !this.mestre || !this.filtro) return;
    const t = this.ctx.currentTime;
    const alvo = this.mudo ? 0 : this.volume * (0.25 + this.nivel * 0.55);
    this.mestre.gain.cancelScheduledValues(t);
    this.mestre.gain.setTargetAtTime(alvo, t, rampa / 3);
    this.filtro.frequency.setTargetAtTime(380 + this.nivel * this.nivel * 2600, t, rampa / 3);
  }

  definirNivel(n: Nivel) {
    this.nivel = Math.max(0, Math.min(1, n));
    this.aplicarNivel();
  }

  definirMudo(m: boolean) {
    this.mudo = m;
    this.aplicarNivel(0.6);
  }

  async pausar() {
    if (this.audio) this.audio.pause();
    if (this.ctx && this.ctx.state === "running") await this.ctx.suspend();
  }

  async retomar() {
    if (this.audio) {
      try {
        await this.audio.play();
      } catch {
        /* ignora */
      }
    }
    if (this.ctx && this.ctx.state === "suspended") await this.ctx.resume();
  }

  /** Fade e libera tudo. */
  encerrar() {
    if (this.timerAcorde) clearInterval(this.timerAcorde);
    if (this.timerPulso) clearInterval(this.timerPulso);
    this.timerAcorde = this.timerPulso = null;
    if (this.audio) {
      this.audio.pause();
      this.audio = null;
    }
    const ctx = this.ctx;
    if (ctx && this.mestre) {
      const t = ctx.currentTime;
      this.mestre.gain.cancelScheduledValues(t);
      this.mestre.gain.setTargetAtTime(0, t, 0.3);
      setTimeout(() => ctx.close().catch(() => {}), 1400);
    }
    this.ctx = null;
    this.mestre = null;
    this.filtro = null;
    this.vozes = [];
    this.pulso = null;
  }
}
