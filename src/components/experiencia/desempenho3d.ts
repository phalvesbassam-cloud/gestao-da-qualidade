// Qualidade adaptativa das cenas 3D: mede o tempo entre quadros e baixa a
// resolução de renderização quando a máquina não segura ~50 fps (e sobe de volta
// quando sobra folga). Assim o vídeo roda liso também em notebooks com GPU integrada.
export function criarAjusteQualidade(inicial = 1) {
  let fator = inicial;
  let media = 16.7;
  let ultimo = 0;
  let proxima = 0;
  return {
    get fator() {
      return fator;
    },
    /** Chamar a cada quadro visível. Devolve true quando a resolução deve mudar. */
    medir(agora: number) {
      if (ultimo) media += (Math.min(100, agora - ultimo) - media) * 0.08;
      ultimo = agora;
      if (agora < proxima) return false;
      proxima = agora + 1000;
      if (media > 22 && fator > 0.7) {
        fator = Math.max(0.7, fator - 0.1);
        return true;
      }
      if (media < 17.5 && fator < 1) {
        fator = Math.min(1, fator + 0.1);
        return true;
      }
      return false;
    },
    /** Chamar quando a cena some (o intervalo escondido não conta como lentidão). */
    pausar() {
      ultimo = 0;
      proxima = performance.now() + 600;
    },
  };
}
