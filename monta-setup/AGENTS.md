# Monta Setup - convenções para agentes

Site estático (HTML/CSS/JS puro) que monta PC por especificação e preço. Sem backend; roda offline-first. Guias e páginas de conteúdo são gerados a partir do catálogo.

## Comandos
- `npm test` - motor (61) + interface/SEO/servidor (node --test).
- `npm run coverage` - gate de 100% de linhas.
- `npm run check` - sintaxe + suíte.
- `npm run e2e` - 5 testes em Chromium real (montar, recarregar, 2º módulo de RAM, service worker, zero erros de console).
- `npm run pages` - regenera as páginas de conteúdo e o hub `guias.html`.
- `npm run ebook` - regenera o HTML e o PDF do e-book em `livro/`.
- `npm run serve` - servidor local (porta 8787) com /api/prices.

## Regras de dados (`data.js`)
- Especificação vem de folha de dados pública do fabricante; o que não é público fica `n/d`/`null`. **Nunca inventar.**
- Preço de referência é um retrato datado. Oferta verificada exige: `url` https da página exata, `store`, `price > 0`, `checked` no formato `AAAA-MM-DD` e `stock`.
- O teste "dados: ids únicos" pega colisão de id - pré-checar antes de adicionar lote.
- `README.md` precisa mostrar a contagem real de peças (teste cobra).
- `node tools/price-sync.js check --write --limit 9999` re-verifica ofertas de loja e grava preço/estoque/data.

## Gerador (`tools/gen-pages.js`)
- **A escrita do hub `guias.html` é a última instrução do arquivo.** Qualquer bloco de página nova deve ser inserido ANTES dela (ancore nessa linha), nunca anexado no fim.
- O hub valida que nenhuma página HTML fica fora dele: toda página nova entra em `GUIDE_GROUPS` e no `sitemap.xml`.
- Toda página nova também entra em `PAGES` (`tests/seo.test.js`), no `SHELL` do `sw.js` (com versão nova) e, se tiver 3+ presets, no teste de presets (`tests/engine.test.js`).
- O arquivo passa de 50 KB: leia com `Bun.file(...).text()` e **nunca** reescreva por `slice` sem asserts em cada etapa + `node --check` depois (já houve truncamento).

## Deploy
- Publicado no GitHub Pages: `https://p3dr-dev.github.io/monta-setup/`, no repositório `p3dr-dev/p3dr-dev.github.io`, pasta `monta-setup` (não existe repo próprio).
- Clone local: `C:\Users\Tavimm\Documents\pedro\site-raiz` (pode estar desatualizado e tem alterações de outras sessões):
  1. `git fetch origin && git reset --mixed origin/main`
  2. copiar só os arquivos do site para `monta-setup/`
  3. `git add monta-setup && git commit -m "..." -- monta-setup && git push`
- **Nunca** publicar: `livro/`, `tools/`, `package.json`, `node_modules/`, `.v8cov/`, `verify-misses.json`.
- IndexNow: chave `86870eac3246d63e6d99303347fa3fa8` na raiz do site; enviar as URLs do sitemap para `https://api.indexnow.org/indexnow`.

## Receita
- `checkout.js` (Hotmart), `affiliates.js` (códigos de loja) e `ads.js` (AdSense) dependem de acesso do usuário. Sem eles, o trabalho autônomo é conteúdo, produto (e-book) e app - nunca inventar receita.