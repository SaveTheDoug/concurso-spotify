# Publicar os binários (MP3 e PDF) — Plataforma DG Concursos

A ferramenta do GitHub do agente só sobe arquivos de texto (UTF-8). Teste
feito em 21/12/2026: `push-files` rejeitou `apostila-jandira.pdf` com
"snapshot file is not UTF-8", sem subir nada. Por isso os HTML já estão
publicados e os binários abaixo precisam de um upload manual, uma vez só.
Enquanto não subirem, os players novos abrem, mas o play e as apostilas
novas dão 404. A SP Águas segue funcionando (MP3 na raiz do repositório e
`apostila.pdf` já publicado).

## O que falta subir

Do ZIP `plataforma-dg-concursos-binarios.zip`, mantendo as pastas:

- `audio-jandira/` — 6 MP3
- `audio-ipa-sp/` — 6 MP3
- `audio-cetesb/` — 7 MP3
- `audio-tj-sp/` — 7 MP3
- `apostila-jandira.pdf`, `apostila-ipa-sp.pdf`, `apostila-cetesb.pdf`,
  `apostila-tj-sp.pdf`, `apostila-sp-aguas.pdf`

Todos os MP3 têm menos de 10 MB, então sobem pela página do GitHub.

## Jeito 1 — pela página do GitHub (sem instalar nada)

1. Descompacte o ZIP numa pasta.
2. Abra https://github.com/SaveTheDoug/concurso-spotify e clique em
   **Add file → Upload files**.
3. Arraste as 4 pastas `audio-*` e os 5 PDF para a área de upload
   (o GitHub mantém a estrutura das pastas).
4. Em **Commit changes**, escreva algo como
   `Áudios e apostilas: Jandira, IPA-SP, CETESB e TJ-SP` e confirme.
5. Espere 1–2 minutos e confira
   https://savethedoug.github.io/concurso-spotify/ — aba Áudios, abrir
   cada playlist e apertar o play; aba Apostilas, abrir cada PDF.

## Jeito 2 — pelo Git no computador

```bash
git clone https://github.com/SaveTheDoug/concurso-spotify.git
cd concurso-spotify
# copie para cá o conteúdo descompactado do ZIP (pastas audio-* e PDF)
git add audio-jandira audio-ipa-sp audio-cetesb audio-tj-sp apostila-*.pdf
git commit -m "Áudios e apostilas: Jandira, IPA-SP, CETESB e TJ-SP"
git push
```

## Depois que subir

- Trocar nos HTML a referência `apostila.pdf` da SP Águas por
  `apostila-sp-aguas.pdf` (nome claro; hoje aponta para o nome antigo
  porque é o que já está no ar). É só pedir ao Caju.
- Renomear o repositório para `plataforma-dg-concursos` continua manual:
  passo a passo no `README.md`.
- Câmara dos Deputados segue em produção: quando apostila e áudios
  ficarem prontos, entram `camara.html`, `audio-camara/` e
  `apostila-camara.pdf` no mesmo padrão.
