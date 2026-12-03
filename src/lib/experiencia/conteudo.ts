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
    recebimento: {
      rotulo: string;
      titulo: [string, string];
      etapas: { rotulo: string; titulo: string; texto: string }[];
    };
    performance: {
      rotulo: string;
      titulo: string;
      frase: string;
      texto: string;
      /** Segundo momento da cena: ensaio de carga na Starrett. */
      carga: { rotulo: string; titulo: string; frase: string; texto: string };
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
    liberacao: {
      rotulo: string;
      titulo: [string, string];
      etapas: { rotulo: string; titulo: string; texto: string }[];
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
    duracoes: Record<"abertura" | "recebimento" | "precisao" | "performance" | "liberacao" | "inteligencia" | "pessoas", number>;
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
      "Uma viagem pela nossa operação: do caminhão na doca aos ensaios de performance — e às pessoas que fazem a qualidade acontecer.",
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
    recebimento: {
      rotulo: "Recebimento",
      titulo: ["Tudo começa", "na chegada."],
      etapas: [
        {
          rotulo: "Doca",
          titulo: "Chegam as peças importadas.",
          texto: "Caminhão carregado de pallets na doca de recebimento.",
        },
        {
          rotulo: "Amostras",
          titulo: "Uma caixa de cada SKU.",
          texto: "As amostras são separadas por processos e montadas em um pallet próprio para inspeção.",
        },
        {
          rotulo: "Rua da Qualidade",
          titulo: "Aguardando inspeção.",
          texto: "O pallet segue para os locais da rua da qualidade, aguardando inspeção.",
        },
        {
          rotulo: "Laboratório",
          titulo: "Do local para o laboratório.",
          texto: "O inspetor leva as peças no carrinho até o laboratório da Qualidade.",
        },
      ],
    },
    performance: {
      rotulo: "Performance e Engenharia",
      titulo: "Tecnologia em movimento.",
      frase: "Cada item precisa demonstrar seu desempenho especificado nos desenhos.",
      texto:
        "Na Pronello, o amortecedor trabalha em ciclos de compressão e extensão durante o ensaio de performance.",
      carga: {
        rotulo: "Ensaio de carga · Starrett",
        titulo: "F1 · F2 · F3",
        frase: "As cargas do amortecedor calculadas e registradas.",
        texto: "Na Starrett, o amortecedor é fixado e o software calcula as cargas F1, F2 e F3.",
      },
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
    liberacao: {
      rotulo: "Liberação das amostras",
      titulo: ["Aprovado.", "Pronto para seguir."],
      etapas: [
        {
          rotulo: "Aprovados",
          titulo: "De volta à rua da qualidade.",
          texto: "Inspecionados e aprovados, os amortecedores voltam ao pallet — agora no lado dos aprovados.",
        },
        {
          rotulo: "Armazenagem",
          titulo: "Cada peça no seu endereço.",
          texto: "Liberados, seguem para os devidos locais do CD.",
        },
      ],
    },
    inteligencia: {
      rotulo: "Inteligência e Gestão",
      titulo: ["Por trás de cada indicador,", "existe análise."],
      momentos: [
        {
          rotulo: "Planilhas",
          titulo: "Do dado bruto à informação.",
          texto: "Analistas e assistentes organizam, cruzam e consolidam os registros de inspeção no Excel.",
        },
        {
          rotulo: "Gestão da Qualidade",
          titulo: "Informação que vira decisão.",
          texto: "No QualiHub, inspeções, alertas e não conformidades se transformam em indicadores para a gestão.",
        },
        {
          rotulo: "Não conformidades",
          titulo: "Cada desvio tem uma tratativa.",
          texto: "Registro, contenção, causa raiz, ação corretiva e verificação da eficácia — do início ao fim.",
        },
        {
          rotulo: "Fornecedores",
          titulo: "Parceria construída no detalhe.",
          texto: "Diálogo técnico com os fornecedores, apoiado em desenhos, especificações e dados de engenharia.",
        },
        {
          rotulo: "Gestão",
          titulo: "Qualidade também é informação compartilhada.",
          texto: "O time analisa junto, alinha prioridades e decide com base em dados.",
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
    duracoes: { abertura: 17, recebimento: 28, precisao: 21, performance: 30, liberacao: 16, inteligencia: 34, pessoas: 30 },
    repetir: true,
    esperaFinal: 6,
  },
  trilha: { ativa: false, arquivo: null, volume: 0.55 },
};

export const CAPITULOS = [
  { id: "abertura", numero: "01", rotulo: EXPERIENCIA.cenas.abertura.rotulo },
  { id: "recebimento", numero: "02", rotulo: EXPERIENCIA.cenas.recebimento.rotulo },
  { id: "precisao", numero: "03", rotulo: EXPERIENCIA.cenas.precisao.rotulo },
  { id: "performance", numero: "04", rotulo: EXPERIENCIA.cenas.performance.rotulo },
  { id: "liberacao", numero: "05", rotulo: EXPERIENCIA.cenas.liberacao.rotulo },
  { id: "inteligencia", numero: "06", rotulo: EXPERIENCIA.cenas.inteligencia.rotulo },
  { id: "pessoas", numero: "07", rotulo: EXPERIENCIA.cenas.pessoas.rotulo },
] as const;

export type CapituloId = (typeof CAPITULOS)[number]["id"];

export function duracaoTotalTv() {
  const d = EXPERIENCIA.apresentacao.duracoes;
  return Object.values(d).reduce((a, b) => a + b, 0) + EXPERIENCIA.apresentacao.esperaFinal;
}

/** "04" para o capítulo informado. */
export function numeroDo(id: CapituloId) {
  return CAPITULOS.find((c) => c.id === id)?.numero ?? "";
}
