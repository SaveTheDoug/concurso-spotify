# Plataforma DG Concursos — redesign local (21/12/2026)

Protótipo local pronto para integração. **Nada foi subido ao GitHub** nesta etapa.
A plataforma é, a princípio, para uso do Douglas, com estrutura replicável para
outros concursos e, depois, para outras pessoas.

## O que mudou

### `index.html` — home com 4 abas (Início / Áudios / Concursos / Apostilas)
- **Mobile primeiro:** barra de navegação inferior fixa no celular (zona do
  polegar), barra lateral no desktop (≥980px), alvos de toque ≥44px,
  `safe-area-inset` para aparelhos com notch.
- **Continuar estudando** é o primeiro bloco da home: capa, órgão, progresso
  visual da playlist (barra + minutos ouvidos + %), botão grande de play e
  atalho para a próxima prova. Sem progresso salvo, vira "Comece por aqui".
- **Órgão em todos os cards**, em caixa alta logo abaixo da capa, antes do
  nome do concurso. Cargo, banca, data da prova com contagem de dias e selos
  (Pronto/Em breve, Inscrito/Não inscrito) completam a leitura rápida.
- **Ícone nunca sobre o texto:** capa em grade de 3 linhas — ícone em selo
  próprio no topo, espaço livre no meio, título na base. Ícones são SVG de
  traço (sem emoji), um por concurso, sempre na mesma posição.
- **Busca + filtros** no topo (Todos, Prontos para estudar, Em breve,
  Inscritos, Não inscritos), valendo para Áudios, Concursos e Apostilas.
  Busca aceita várias palavras: "prefeitura florestal" acha Jandira e Extrema.
- Cards ordenados com material pronto primeiro, depois pela data da prova.

### Aba Concursos — painel nativo, dentro da plataforma
- **Sem iframe, sem janela pequena, sem botão de tela cheia.** O painel que
  Douglas aprovou (`painel-concursos-2027.html`) foi reaproveitado como dados
  e reconstruído no visual da plataforma, na própria aba.
- Faixa de **contagem regressiva** rolável (toque num card e ele rola até o
  concurso), **lembretes e endereços de prova** com dias restantes,
  **cards completos** por concurso (órgão, cargo, salário, banca, vagas,
  local de prova, local de trabalho, inscrição quando não inscrito) e
  detalhes recolhíveis de **pesos, mínimos e o que cai** — a informação densa
  existe, mas só abre quando ele quer.
- **Inscrito x não inscrito** no padrão que ele pediu: bolinha cheia + fundo
  verde para inscrito; **bolinha vazia + fundo areia tracejado** para não
  inscrito (Receita Federal, Extrema/MG, ANPD), no card, na faixa de
  contagem, nos lembretes, no calendário e na legenda. Cada concurso mantém
  sua cor própria de bolinha.
- **Calendário** de janeiro a abril de 2027 nativo, matriz **"onde o estudo
  rende mais"** e **videoaulas gratuitas recolhidas** no fim, como ele pediu.
- Contagens calculadas pela data do aparelho, atualizam sozinhas.

### `sp-aguas.html` — player no mesmo padrão
- Mesma identidade, capa com ícone em selo separado do texto, órgão em
  destaque, **progresso da playlist** no topo e **barra de progresso por
  episódio** (com "faltam X · você parou em Y" e selo de concluído).
- Abre **no episódio onde parou**, sem tocar sozinho. Filtros de episódios
  (Todos/Pendentes/Concluídos) + busca por tema.
- Player fixo **acima da barra inferior** no celular (padrão Spotify),
  controles grandes, −15s/+30s, velocidades 0,75×–2×, Media Session
  (controles na tela de bloqueio), espaço para play/pause no teclado.
- **Apostila ao lado** com botão visível (antes era aba discreta escondida):
  gaveta lateral com `apostila.pdf`, carregado só no primeiro clique.
- Áudio: tenta primeiro `audio/01-....mp3`; se falhar, tenta o mesmo arquivo
  **na raiz** (`01-....mp3`). Os dois layouts funcionam, nada quebra.

### `concursos.html`
- Virou atalho de redirecionamento para `index.html#concursos`, para links
  antigos caírem dentro da plataforma. O painel antigo completo está no
  backup (abaixo) e o conteúdo vive na aba nativa.

## Progresso salvo (localStorage)
- Novo formato: `cs:progress:<slug>` com posição, duração e concluído por
  episódio + último episódio ouvido. A home lê esse formato para montar o
  "Continuar estudando" e as barras dos cards.
- Compatibilidade: o player continua lendo e gravando o formato antigo
  `spaguas-pos-<bloco>`, então o ponto de parada atual não se perde.
- Limite conhecido: progresso é por navegador/aparelho. Sincronizar entre
  celular e computador exigiria conta/backend — fora do escopo local.

## Referências de UX consultadas (só método, nada copiado)
- **Gran Cursos / Gran Questões:** gerenciador de estudos com ciclos,
  dashboard de performance, progresso por disciplina e ponto de parada para
  retomar — daí o "continuar estudando" como ação principal e o progresso
  visível por playlist/episódio.
- **Estratégia / QConcursos (padrão da categoria):** área do aluno organizada
  por concurso/cargo com órgão e banca sempre visíveis, filtros salvos e
  materiais agrupados — daí órgão no card, busca e chips de filtro.
- **Spotify e clones no GitHub** (pesquisa de UI mobile, design system
  Encore): fundo escuro neutro para a capa ser a cor, verde como única ação
  primária, navegação inferior fixa, mini-player acima da navegação, chips
  de filtro na home, barra de progresso fina e persistente.
- **Apps de estudo mobile:** uma ação principal por tela, progresso e
  sequência visíveis como motivação, controles na zona do polegar,
  detalhes em divulgação progressiva (recolhidos) em vez de tabela densa.

## Como integrar os materiais novos (Câmara, IPA-SP, Jandira, CETESB, TJ-SP)

Cada concurso novo entra em **dois lugares**, sem mexer no layout:

1. **Player novo:** copie `sp-aguas.html` para `camara.html` (etc.) e troque
   só o bloco `CONFIG` + a lista `EPISODES` no início do script (slug, nome,
   órgão, PDF da apostila, episódios com bloco, título, duração, descrição e
   caminho do MP3). Todo o resto — progresso, filtros, gaveta da apostila,
   barra inferior — já funciona. MP3s na pasta própria já criada
   (`audio-camara/`, `audio-ipa-sp/`, `audio-jandira/`, `audio-cetesb/`,
   `audio-tj-sp/`), cada arquivo abaixo de 10 MB para subir pelo site do
   GitHub. No `src` do episódio, use `audio-camara/01-....mp3`; o fallback
   para a raiz é automático.
2. **Home:** no `index.html`, no objeto daquele concurso em `EXAMS`, preencha
   `audio:"camara.html"`, `audioMeta:"6 episódios · 3h40min"`,
   `book:"apostila-camara.pdf"` e `bookMeta:"120 páginas · 70 questões reais"`.
   Os selos mudam de "Em breve" para "Pronto", o card sobe na ordenação e o
   progresso passa a aparecer sozinho. Datas, órgão, pesos e calendário já
   estão preenchidos para os 9 concursos.

Para um concurso **totalmente novo**, acrescente um objeto em `EXAMS`
(copiando um existente), um marco em `MILESTONES` se houver data de
inscrição/endereço, e pronto: cards, contagem, calendário e legenda se
montam a partir dos dados.

## Arquivos alterados
- `index.html` — reescrito (home, abas, painel nativo de concursos).
- `sp-aguas.html` — reescrito no novo padrão, mesmos 6 MP3 e mesma apostila.
- `concursos.html` — redirecionamento para a aba nativa.
- `README.md` — atualizado com a nova estrutura e o passo a passo.
- `REDESIGN-UX.md` — este documento.
- **Não tocados:** `audio/*.mp3` (6 arquivos), `apostila.pdf`,
  `assets/logo-dg.png`, pastas `audio-*/` (vazias, aguardando material).
- Backup da versão anterior:
  `~/workspace/proactivity/concurso-spotify-redesign-backup/`

## Conferência feita
- Sintaxe JS dos três arquivos validada (`node --check`).
- `index.html` sem nenhum iframe; referências locais conferidas
  (`assets/logo-dg.png`, `apostila.pdf`, 6 MP3 em `audio/`).
- Contagens a partir de 21/12/2026: Câmara 27 dias, SP Águas 41, IPA-SP 55,
  Extrema/MG e ANPD 118 — batem com as datas das provas.
- Não foi possível fotografar a tela neste ambiente (sem navegador
  headless); vale abrir no celular e conferir o visual antes de publicar.
