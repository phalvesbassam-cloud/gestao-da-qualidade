# Experiência — fotos, vídeos e trilha

Coloque nesta pasta (`public/experiencia/`) os arquivos reais e informe o caminho em
`src/lib/experiencia/conteudo.ts`. Enquanto um campo estiver vazio, a cena usa a
composição ilustrada.

| Cena | Campo em `conteudo.ts` | Sugestão de arquivo |
|---|---|---|
| 01 Abertura | `cenas.abertura.foto` | `abertura.jpg` (ambiente industrial, horizontal) |
| 02 Performance | `cenas.performance.fotos` / `video` | `maquina-1.jpg`, `ensaio.mp4` |
| 03 Precisão | `cenas.precisao.fotos` / `video` | `paquimetro-1.jpg` |
| 04 Inteligência | `cenas.inteligencia.fotos` | `analistas-1.jpg` |
| 05 Pessoas | `cenas.pessoas.fotoTime` | `time.jpg` (foto oficial do time completo) |
| Trilha | `trilha.arquivo` | `trilha.mp3` (vazio = trilha sintetizada) |

Exemplo:

```ts
fotoTime: { src: "/experiencia/time.jpg", alt: "Time da Qualidade", foco: "50% 40%" },
```

Recomendações:

- Fotos em JPG, 2560 px de largura (até ~600 KB cada). Para TV 4K, até 3840 px.
- Vídeos em MP4 (H.264), 1920×1080, sem áudio, até ~15 MB.
- A foto do time é exibida inteira (sem cortes) e sem nenhum tratamento nos rostos.
- Nomes e funções dos integrantes vêm automaticamente da aba **Organograma**.
- Durações do modo TV, repetição automática e textos também ficam em `conteudo.ts`.
