// ─────────────────────────────────────────────────────────────────────────────
// EXPERIÊNCIA — conteúdo e configuração
//
// Tudo o que é texto, mídia, duração ou comportamento da aba Experiência fica
// aqui, separado dos componentes visuais. Para trocar uma frase, uma foto, a
// trilha ou a duração de uma cena, basta editar este arquivo.
//
// Fotos e vídeos: coloque os arquivos em `public/experiencia/` e informe o
// caminho começando com "/experiencia/...". Enquanto um campo estiver vazio,
// a cena usa a composição ilustrada (vetorial) no lugar da fotografia.
// Detalhes em public/experiencia/LEIA-ME.md.
// ─────────────────────────────────────────────────────────────────────────────

export type Midia = {
  /** Caminho do arquivo (ex.: "/experiencia/maquina-1.jpg"). */
  src: string;
  /** Descrição curta (acessibilidade). */
  alt: string;
  /** Ponto focal para enquadramento, em % (ex.: "50% 40%"). */
  foco?: string;
};

export type ExperienciaConteudo = {
  marca: { area: string; empresa: string; assinatura: string };
  inicio: { kicker: string; titulo: [string, string]; texto: string };
  cenas: {
    abertura: {
      rotulo: string;
      linha1: [string, string];
      linha2: [string, string];
      subtitulo: string;
      foto: Midia | null;
    };
    performance: {
      rotulo: string;
      titulo: string;
      frase: string;
      texto: string;
      /** Fotos reais da máquina de ensaio (plano de abertura da cena). */
      fotos: Midia[];
      /** Vídeo real do ensaio (mp4/webm), opcional. */
      video: string | null;
    };
    precisao: {
      rotulo: string;
      titulo: [string, string];
      frase: string;
      texto: string;
      fotos: Midia[];
      video: string | null;
    };
    inteligencia: {
      rotulo: string;
      titulo: [string, string];
      momentos: { rotulo: string; titulo: string; texto: string }[];
      fotos: Midia[];
    };
    pessoas: {
      rotulo: string;
      frase1: string;
      frase2: [string, string];
      encerramento: [string, string];
      /** Fotografia real do time completo. Pode ser substituída a qualquer momento. */
      fotoTime: Midia | null;
      /** Mostrar nomes e funções (vindos do Organograma) como créditos. */
      mostrarIntegrantes: boolean;
    };
  };
  /**
   * Indicadores oficiais exibidos no monitor da cena 4. Deixe vazio para mostrar
   * a tela desfocada, sem números. Preencha apenas com valores oficiais.
   */
  indicadores: { rotulo: string; valor: string }[];
  apresentacao: {
    /** Duração de cada cena no modo TV, em segundos. */
    duracoes: { abertura: number; performance: number; precisao: number; inteligencia: number; pessoas: number };
    /** Repetir automaticamente ao terminar (ex.: TV da recepção). */
    repetir: boolean;
    /** Segundos parado na última imagem antes de encerrar/repetir. */
    esperaFinal: number;
  };
  trilha: {
    /** Liga/desliga a trilha sonora da experiência. */
    ativa: boolean;
    /** Arquivo de música (mp3/ogg) em public/experiencia. Vazio = trilha sintetizada. */
    arquivo: string | null;
    volume: number;
  };
};

export const EXPERIENCIA: ExperienciaConteudo = {
  marca: {
    area: "Qualidade",
    empresa: "Fras-le Mobility",
    assinatura: "Qualidade de Fornecedores · Fras-le Mobility",
  },
  inicio: {
    kicker: "Qualidade · Fras-le Mobility",
    titulo: ["Qualidade", "em ação."],
    texto:
      "Uma viagem pela nossa operação: dos ensaios de performance às pessoas que fazem a qualidade acontecer.",
  },
  cenas: {
    abertura: {
      rotulo: "Abertura",
      linha1: ["Precisão", "em cada detalhe."],
      linha2: ["Qualidade", "em cada movimento."],
      subtitulo:
        "Por trás de cada componente, existe tecnologia, análise e pessoas comprometidas com a excelência.",
      foto: null,
    },
    performance: {
      rotulo: "Performance e Engenharia",
      titulo: "Tecnologia em movimento.",
      frase: "Cada componente precisa demonstrar seu desempenho.",
      texto:
        "Testes, validações e análises garantem que cada detalhe esteja dentro dos requisitos estabelecidos.",
      fotos: [],
      video: null,
    },
    precisao: {
      rotulo: "Precisão Dimensional",
      titulo: ["Precisão não é um detalhe.", "É um requisito."],
      frase: "Cada dimensão importa.",
      texto:
        "Inspeção, análise dimensional e critérios técnicos fazem parte do compromisso com a qualidade.",
      fotos: [],
      video: null,
    },
    inteligencia: {
      rotulo: "Inteligência e Gestão",
      titulo: ["Por trás dos indicadores,", "existe inteligência."],
      momentos: [
        {
          rotulo: "Indicadores",
          titulo: "Dados transformados em decisões.",
          texto: "O Quality Command Center reúne inspeções, alertas e não conformidades em um só lugar.",
        },
        {
          rotulo: "Não conformidades",
          titulo: "Cada ocorrência tem uma tratativa.",
          texto: "Análises, indicadores, tratativas e acompanhamento.",
        },
        {
          rotulo: "Fornecedores",
          titulo: "Parceria que se constrói no detalhe.",
          texto: "Diálogo técnico por e-mail corporativo, apoiado em desenhos, especificações e informações de engenharia.",
        },
        {
          rotulo: "Gestão",
          titulo: "A qualidade também acontece através da informação.",
          texto: "Pessoas trocando informações e tomando decisões juntas.",
        },
      ],
      fotos: [],
    },
    pessoas: {
      rotulo: "As Pessoas",
      frase1: "Mas nada disso acontece sozinho.",
      frase2: ["Por trás de cada resultado,", "existe um time."],
      encerramento: ["Qualidade é o resultado de pessoas", "que fazem a diferença."],
      fotoTime: null,
      mostrarIntegrantes: true,
    },
  },
  indicadores: [],
  apresentacao: {
    duracoes: { abertura: 17, performance: 24, precisao: 21, inteligencia: 30, pessoas: 34 },
    repetir: true,
    esperaFinal: 6,
  },
  trilha: { ativa: false, arquivo: null, volume: 0.55 },
};

export const CAPITULOS = [
  { id: "abertura", numero: "01", rotulo: EXPERIENCIA.cenas.abertura.rotulo },
  { id: "performance", numero: "02", rotulo: EXPERIENCIA.cenas.performance.rotulo },
  { id: "precisao", numero: "03", rotulo: EXPERIENCIA.cenas.precisao.rotulo },
  { id: "inteligencia", numero: "04", rotulo: EXPERIENCIA.cenas.inteligencia.rotulo },
  { id: "pessoas", numero: "05", rotulo: EXPERIENCIA.cenas.pessoas.rotulo },
] as const;

export type CapituloId = (typeof CAPITULOS)[number]["id"];

export function duracaoTotalTv() {
  const d = EXPERIENCIA.apresentacao.duracoes;
  return d.abertura + d.performance + d.precisao + d.inteligencia + d.pessoas + EXPERIENCIA.apresentacao.esperaFinal;
}
