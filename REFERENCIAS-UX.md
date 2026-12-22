# Referências de UX consultadas (22/12/2026)

Somente leitura de ideias e padrões de interface. Nenhum código de terceiros
foi executado ou copiado, e nenhuma licença incompatível foi usada; o CSS/JS
da plataforma continua sendo o próprio, só refinado.

- **Padrão Spotify (clones e design systems no GitHub):** canvas quase preto
  (#121212) para a capa ser a cor, superfícies em cinza escuro
  (#181818/#282828), verde (#1ed760) como única cor de ação, botão circular
  grande de play/pause com ícone preto, botões em pílula, navegação inferior
  escura com blur e mini-player fixo acima dela, chips de filtro, barra de
  progresso fina e verde.
  - https://github.com/lintendo/axhub-make/blob/HEAD/client/src/themes/spotify-mobile/DESIGN.md
  - https://github.com/shanin-raj/mymusic/blob/HEAD/openspec/changes/archive/2026-05-22-spotify-ui-redesign/design.md
  - https://github.com/uthumany/open-oh-my-design/blob/HEAD/design-md/spotify/DESIGN.md
  - https://github.com/darrenak403/spotify-clone/blob/HEAD/docs/fix-mobile4.md

## O que foi aplicado
- Fundo preto/cinza escuro no lugar do verde-azulado, cards #181818 com
  hover #282828, verde único de destaque, barra inferior e player pretos.
- Play/pause: círculo verde inteiro tocando ou pausado, ícone preto com
  barras arredondadas, sem outline quadrado de foco nem aparência padrão do
  navegador (era o "quadradinho amarelo atrás" ao pausar), hover/active com
  escala leve, `aria-label`/`aria-pressed` sincronizados com o áudio.
- Estados vazios, progresso e animações leves mantidos; filtros continuam só
  em Áudios e Apostilas; apostila de ladinho (pdf-viewer.js) sem alteração.

## Identidade DG (22/12/2026, tarde)
O padrão de streaming serviu de referência de estrutura (player fixo,
navegação inferior, capas grandes), mas a cara passou a ser da DG: cores e
curvas de nível tiradas da própria logo, símbolo do broto desenhado em SVG,
capas com padrão CSS por órgão e títulos com serifa de sistema. Nenhuma
fonte, arte ou código de terceiros foi usado. Detalhe da auditoria e dos
testes em `auditoria-ux/AUDITORIA-UX-2026-12-22.md` (local).
