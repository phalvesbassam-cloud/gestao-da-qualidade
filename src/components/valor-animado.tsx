// Contagem animada para números de indicadores.
// Só anima quando consegue reproduzir exatamente o texto original (mesmo formato,
// mesmas casas decimais) — caso contrário mostra o valor como veio. Nunca altera
// o valor final; respeita "reduzir movimento".
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

type Alvo = { num: number; formatar: (n: number) => string };

function analisar(value: ReactNode): Alvo | null {
  if (typeof value === "number" && Number.isFinite(value)) {
    const dec = Number.isInteger(value) ? 0 : Math.min(4, (String(value).split(".")[1] ?? "").length);
    const formatar = (n: number) =>
      n.toLocaleString("pt-BR", { minimumFractionDigits: dec, maximumFractionDigits: dec });
    return formatar(value) === value.toLocaleString("pt-BR", { maximumFractionDigits: dec })
      ? { num: value, formatar }
      : null;
  }
  if (typeof value !== "string") return null;
  const m = value.match(/^(\D*?)(-?\d[\d.,]*)(.*)$/s);
  if (!m) return null;
  const [, prefixo, parte, sufixo] = m;
  // padrão brasileiro: 28.643 · 98,7 · 1.234,56
  if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$|^-?\d+(,\d+)?$/.test(parte)) {
    const dec = (parte.split(",")[1] ?? "").length;
    const num = Number(parte.replace(/\./g, "").replace(",", "."));
    const fmt = (n: number) => n.toLocaleString("pt-BR", { minimumFractionDigits: dec, maximumFractionDigits: dec });
    if (Number.isFinite(num) && fmt(num) === parte) return { num, formatar: (n) => prefixo + fmt(n) + sufixo };
  }
  // ponto decimal simples: 98.7
  if (/^-?\d+\.\d+$/.test(parte)) {
    const dec = parte.split(".")[1].length;
    const num = Number(parte);
    if (Number.isFinite(num) && num.toFixed(dec) === parte)
      return { num, formatar: (n) => prefixo + n.toFixed(dec) + sufixo };
  }
  return null;
}

function reduzirMovimento() {
  return typeof window !== "undefined" && (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false);
}

export function ValorAnimado({ value, duracao = 750 }: { value: ReactNode; duracao?: number }) {
  const alvo = analisar(value);
  const final = alvo ? alvo.formatar(alvo.num) : null;
  const [texto, setTexto] = useState<string | null>(final);
  const anterior = useRef<number | null>(null);

  useIsoLayoutEffect(() => {
    if (!alvo) return;
    const de = anterior.current ?? 0;
    anterior.current = alvo.num;
    if (reduzirMovimento() || de === alvo.num) {
      setTexto(alvo.formatar(alvo.num));
      return;
    }
    let raf = 0;
    const ini = performance.now();
    const passo = (agora: number) => {
      const t = Math.min(1, (agora - ini) / duracao);
      const e = 1 - Math.pow(1 - t, 3);
      setTexto(t >= 1 ? alvo.formatar(alvo.num) : alvo.formatar(de + (alvo.num - de) * e));
      if (t < 1) raf = requestAnimationFrame(passo);
    };
    setTexto(alvo.formatar(de));
    raf = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [final]);

  if (!alvo) return <>{typeof value === "number" ? value.toLocaleString("pt-BR") : value}</>;
  return <>{texto ?? final}</>;
}
