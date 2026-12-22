# Plataforma DG Concursos — Painel de estudos

Áudios por bloco, apostilas e o painel dos concursos num lugar só, com abas
**Início / Áudios / Concursos / Apostilas**. No celular, a navegação fica na
barra inferior; o player lembra onde você parou em cada episódio.

Material confeccionado pela DG Engenharia e Soluções Ambientais.

## Estrutura
- `index.html` — home e abas. A aba **Concursos** é o painel nativo
  (contagem, calendário, pesos, inscritos e não inscritos), dentro da
  plataforma, sem janela externa.
- Players por concurso, todos no mesmo padrão (progresso salvo, filtros,
  botão **Apostila ao lado** em gaveta lateral):
  `sp-aguas.html` (6 episódios, 3h46min), `ipa-sp.html` (6, 3h21min),
  `jandira.html` (6, 3h08min), `cetesb.html` (7, 3h58min) e
  `tj-sp.html` (7, 4h08min) e
  `camara.html` (8, 5h11min).
- Apostilas com nome claro: `apostila-sp-aguas.pdf` (141 págs.),
  `apostila-ipa-sp.pdf` (69), `apostila-jandira.pdf` (54),
  `apostila-cetesb.pdf` (93), `apostila-tj-sp.pdf` (77) e
  `apostila-camara.pdf` (98).
  `apostila.pdf` é a mesma apostila da SP Águas com o nome antigo, que é o
  que já está publicado; os HTML apontam para ele até o upload dos
  binários (veja `PUBLICAR-BINARIOS.md`).
- `concursos.html` — atalho antigo, redireciona para `index.html#concursos`.
- `audio/` — MP3 da SP Águas (o player também aceita os MP3 soltos na raiz,
  como estão hoje no repositório). `audio-ipa-sp/`, `audio-jandira/`,
  `audio-cetesb/`, `audio-tj-sp/`, `audio-camara/` — MP3 dos demais
  concursos, todos abaixo de 10 MB.
- `REDESIGN-UX.md` — decisões de UX e como integrar playlists novas.

## Playlists
- **Prontos (áudio + apostila):** Câmara dos Deputados, SP Águas, IPA-SP,
  Jandira, CETESB e TJ-SP.
- Receita Federal, Extrema/MG e ANPD — em breve, para decidir.

## Como adicionar uma playlist nova
1. Copie `sp-aguas.html` para o nome do concurso, por exemplo `cetesb.html`,
   e troque só o bloco `CONFIG` + a lista `EPISODES` no início do script.
2. Coloque os MP3 na pasta própria, por exemplo `audio-cetesb/`, cada arquivo
   com menos de 10 MB para subir pelo site do GitHub.
3. No `index.html`, no objeto do concurso em `EXAMS`, preencha `audio`,
   `audioMeta`, `book` e `bookMeta`. O card vira "Pronto" sozinho.

## Como ouvir
Abra o site publicado no GitHub Pages ou abra `index.html` mantendo as pastas
de áudio ao lado dele.

## Renomear o repositório (pendente, 21/12/2026)

A ferramenta do GitHub disponível para o agente não tem função de renomear
repositório, então a troca é manual, uma vez só:

1. Abra https://github.com/SaveTheDoug/concurso-spotify/settings
2. Na seção **General**, campo **Repository name**, troque
   `concurso-spotify` por `plataforma-dg-concursos`.
3. Clique em **Rename** e confirme se o GitHub pedir.

Depois da troca, o site passa a responder em
https://savethedoug.github.io/plataforma-dg-concursos/ (o GitHub
redireciona o endereço antigo do repositório; confira em
**Settings → Pages** se o link novo já está no ar, pode levar alguns
minutos). Até renomear, o link atual continua valendo:
https://savethedoug.github.io/concurso-spotify/

Os arquivos usam só caminhos relativos (`index.html`, `sp-aguas.html`,
`audio/...`, `assets/...`), então nada quebra com a troca de nome.

## Anti-cache (versao.json)

Toda publicação que mexer em HTML/CSS/JS precisa, no mesmo commit:
1. Atualizar `versao.json` com um timestamp novo (`{"versao":"AAAAMMDDHHMMSS"}`).
2. Trocar o `?v=` de `plataforma-extra.css`, `plataforma-extra.js`,
   `dados-questoes.js`, `dados-aulas.js` e `pdf-viewer.js` nas 7 páginas
   (index + 6 players) para o mesmo valor.

As páginas buscam `versao.json?ts=...` com `cache:"no-store"`; se a URL
aberta não está na versão atual, recarregam uma única vez com
`?v=<versao>` preservando o hash (guard em sessionStorage, sem loop).
Limite: o CDN do GitHub Pages pode levar alguns minutos para servir a
versão nova depois do commit; depois que ele atualiza, o navegador não
fica preso numa versão antiga.

## Logos dos órgãos (assets/logos/)

Logos/brasões oficiais usados só para identificar cada concurso nos cards,
com fundo branco removido para transparente e placa clara translúcida no
CSS quando o logo é escuro. Fontes conferidas em 22/12/2026:

- Câmara dos Deputados — símbolo oficial via Wikimedia Commons
  (`Símbolo da Câmara dos Deputados do Brasil.svg`, domínio público).
- SP Águas — logotipo oficial via Wikimedia Commons
  (`Logotipo da SP Águas.png`); órgão: spaguas.sp.gov.br.
- IPA-SP — logo Instituto de Pesquisas Ambientais (arquivo público da
  identidade do IPA, infraestruturameioambiente.sp.gov.br/ipa).
- Jandira — brasão oficial do município via Wikimedia Commons
  (`Brasao-oficial-jandira-sp.svg`).
- CETESB — logotipo via Wikimedia Commons (`CETESB.png`); órgão:
  cetesb.sp.gov.br.
- TJ-SP — logomarca oficial (bandeira/símbolo, Resolução TJSP 552/2011;
  tjsp.jus.br/Imprensa/Imprensa/MaterialDivulgacao).
- Receita Federal — logo via Wikimedia Commons
  (`Logo Receita Federal do Brasil.svg`, Ministério da Fazenda/Secretaria
  da Receita Federal, domínio público).
- ANPD — logo via Wikimedia Commons
  (`Agência Nacional de Proteção de Dados - Logo.png`); órgão: gov.br/anpd.
- Extrema/MG — brasão do município via Wikimedia Commons
  (`Brasao extrema.png`, domínio público).
