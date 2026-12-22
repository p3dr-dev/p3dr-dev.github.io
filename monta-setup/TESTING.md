# Testes e padrão operacional - Monta Setup

## Stack
- **Runtime**: HTML/CSS/JS puro, sem bundler - o produto é offline-first (abre com duplo clique).
- **Dev toolchain**: Node 26 (test runner e cobertura embutidos), jsdom (testes de DOM), Playwright (e2e em `e2e/`, `npm run e2e`; requer `npx playwright install chromium` uma vez).
- O runtime não ganha dependências; só o ambiente de desenvolvimento.

## Camadas de teste
1. **Unidade - motor** (`tests/engine.test.js`): compatibilidade, pontuação, otimizador, estado no hash, parse de preço, upgrades.
2. **Integridade dos dados**: ids únicos, campos obrigatórios, ofertas verificadas válidas, cada categoria com no mínimo 3 opções.
3. **Interface (DOM)**: jsdom carrega `index.html` + scripts e simula cliques (selecionar, extras, facetas, otimizador).
4. **End-to-end** (`e2e/browser.test.js`): Playwright abre a página real no Chromium, monta um PC, roda e aplica o otimizador, recarrega mantendo o build pelo endereço, adiciona o mesmo modelo de RAM como segundo módulo, valida o service worker offline, carrega TODAS as páginas do sitemap no servidor local exigindo h1 e zero erros, e exige zero erros de console. Fica fora de `tests/` de propósito: o gate de cobertura não depende de navegador.
5. **Falsificações**: fixtures de peças sintéticas no motor - nenhum teste depende de rede ou de loja real.
6. **UX/UI e responsividade**: checagem visual em larguras de celular, tablet e desktop; foco, teclado e aria.
7. **Teste como usuário**: roteiros de tarefas (montar um PC, trocar peça, achar erro de compatibilidade) executados na interface.
8. **Padrão operacional**: antes de qualquer entrega, `npm run check` (sintaxe + suíte).
9. **Qualidade das páginas** (`tests/pages.test.js`): roda sobre o HTML publicado - exige uma h1, lang pt-BR, canonical, título de 15 a 60 caracteres sem repetição, descrição de 40 a 160, nenhum artefato de template (`${}`, undefined, NaN, [object Object]) e o hub `guias.html` linkando todas as páginas indexáveis.
10. **E-book** (`tests/ebook.test.js`): valida o HTML do guia - sem artefato de template, presets abrindo builds compatíveis e sumário numerando as mesmas seções do texto.
11. **Ferramenta de ofertas** (`tests/price-sync.test.js`): parse do KaBuM (busca e produto) com HTML de fixture, casamento estrito (marca, modelo, variantes, dimensões, DDR, capacidade) e escrita de ofertas em `data.js` - sem rede.

## Cobertura
- `npm run coverage` mede com o runner do Node (`--experimental-test-coverage`).
- Estado medido (21/12/2026): **100% de linhas** em `data.js`, `engine.js` e `app.js`; ramos 95,27% no total (data 100%, engine 98,36%, app 93,86%); funções 98,38% - o restante são ramos defensivos de curto-circuito (ex.: `localStorage` indisponível, `fetch` ausente, campos opcionais ausentes, listas vazias) e trechos inalcançáveis com os dados atuais.
- Política: ramo novo alcançável ganha caso de teste; ramo inalcançável é documentado aqui em vez de "coberto" artificialmente.

## Acessibilidade
- Auditoria de 21/12/2026 em 6 páginas publicadas (index, guias, PC gamer barato, montagem, venda do e-book, compatibilidade): 1 h1 por página, `lang="pt-BR"`, sem imagem sem alt, sem botão/link sem nome acessível, sem input sem rótulo e sem id duplicado.

## Fatos e fontes
- Toda oferta (`offers`) exige: URL https da página exata do produto, preço lido na loja, data (`checked`) e estoque (`stock`).
- Especificação não publicada fica `null`/n/d - nunca é inventada.

## Verificação de ofertas em lote
- Fluxo: buscar o termo da peça no KaBuM, casar o título da loja com o modelo exato do catálogo (tokens do modelo + capacidade + geração DDR; RAM exige layout NxM, velocidade e CL), confirmar preço/estoque na página exata do produto e gravar `store/url/price/checked/stock`.
- Rejeita variantes (kit vs pente único, SODIMM, sublinha diferente como "Pro"/"RGB" quando o catálogo não a menciona, bundles como "PC + placa de vídeo").
- `verify-misses.json`: registro id → data da última verificação sem resultado, para não repetir a mesma busca toda rodada. Some sozinho quando a peça ganha oferta ou é re-verificada.
- KaBuM: varredura completa no catálogo atual (20/12/2026) - toda peça sem oferta está em misses ou ganhou oferta.
- Pichau: HTTP simples é bloqueado (Cloudflare), mas a busca e a página do produto são parseáveis na sessão do navegador (JSON-LD com preço/estoque). Ofertas gravadas com `store: "Pichau"` e o miss correspondente removido.
