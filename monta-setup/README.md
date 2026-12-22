# Monta Setup

Montador de PC que olha só especificação e preço: marca, condição (novo/usado), ano e origem não entram em nenhuma conta. A base cobre peças atuais, de gerações antigas e de plataformas usadas.

## Como usar

Abra o arquivo `index.html` no navegador (duplo clique). Não precisa instalar nada, servidor nem internet - só os links de loja e as fontes do Google precisam de conexão. Atalho: `/` foca a busca.

## O que ele faz

- **Base de 1434 peças com especificações reais** - CPU, placa-mãe, RAM, GPU, armazenamento, fonte, gabinete, cooler, monitor, mouse, teclado, headset, webcam, mousepad, microfone e caixa de som, de AM4/DDR4 a AM3+/DDR3, com marcas nacionais (Pichau, Mancer, SuperFrame, Husky, TGT, Duex, Rise Mode, Fortrek, Redragon) e itens genéricos, além de limites marcados como n/d quando não são públicos.
- **Preço de novo ou usado** - o campo aceita o valor do anúncio que você encontrar; peças antigas e genéricas também entram no build.
- **Checagem de compatibilidade ao vivo** - socket, tipo de memória (DDR3/DDR4/DDR5), formato da placa no gabinete, comprimento da GPU, altura do cooler, consumo x fonte, avisos de BIOS.
- **Preço real** - cada peça mostra links para Mercado Livre, KaBuM!, Pichau, Terabyte e Amazon; o campo de preço aceita o valor real que você encontrar. Quando há oferta verificada (página exata do produto, preço lido na loja, data e estoque), o link direto aparece no lugar da busca e o preço entra no build. Preço de referência é um retrato datado, nunca um número inventado.
- **Custo-benefício** - ranking por desempenho relativo dividido pelo preço, sem marca.
- **Filtros por plataforma** - chips de socket (AM4, LGA1151...), tipo de memória (DDR3/DDR4/DDR5), tipo de disco, VRAM e resolução, direto no catálogo.
- **Otimizador por orçamento** - um índice geral, sem recorte de uso: informe quanto quer gastar, escolha quais categorias entram no orçamento (todas, só as do build, ou uma a uma) e ele monta o conjunto compatível de melhor índice. Extras do build (RAM, discos, monitores) continuam no setup e entram no orçamento. Aplicar um build parcial mantém o resto do seu setup.
- **Comparador** - até 4 peças da mesma categoria lado a lado.
- **Próximo upgrade** - o resumo sugere a troca de maior ganho por categoria (GPU, CPU, disco...), com o custo extra de cada uma.
- **Vários discos no mesmo build** - um disco principal + extras (SSD, HDD), até 4 unidades de cada peça, com preço e consumo somados no resumo.
- **Marcas à vista** - todas as marcas aparecem; o ranking de custo-benefício continua ignorando marca.
- **Build em JSON** - exporte/importe o build completo (peças, extras e preços) para guardar em arquivo.
- **Salva sozinho** - o build fica no endereço da página (#s=...&p=...) e no armazenamento do navegador; "copiar link do build" compartilha tudo.

## Arquivos

```
index.html   estrutura da página
styles.css   tema e layout
data.js      base de peças: especificações, preços de referência e links
engine.js    compatibilidade, pontuação e otimizador (sem DOM)
app.js       interface e interação
affiliates.js códigos de afiliado das lojas (vazio = links normais)
ads.js       configuração do AdSense (blocos manuais opcionais)
guia-montagem.html  guia de montagem por orçamento (presets gerados)
pc-gamer-barato.html  PC gamer barato por faixa de preço (gerado por tools/gen-pages.js)
upgrade-pc-antigo.html  o que trocar primeiro em PC antigo (gerado por tools/gen-pages.js)
pc-para-estudo-e-trabalho.html  PC para estudo e trabalho (gerado por tools/gen-pages.js)
pc-pronto-ou-montado.html  PC pronto x montar peça a peça (gerado por tools/gen-pages.js)
melhores-pecas.html  ranking de custo-benefício por categoria (gerado por tools/gen-pages.js)
pc-para-programar.html  PC para desenvolvimento (gerado por tools/gen-pages.js)
quanto-custa-montar-pc.html  quanto custa um PC por faixa (gerado por tools/gen-pages.js)
memoria-ram-quanto-preciso.html  quanto de RAM por uso e preço por GB (gerado por tools/gen-pages.js)
fonte-para-pc-quantos-watts.html  consumo estimado x potência da fonte (gerado por tools/gen-pages.js)
placa-de-video-vram-para-1080p-1440p.html  VRAM x resolução com GPUs do catálogo (gerado por tools/gen-pages.js)
placa-mae-como-escolher.html  socket, chipset, formato e VRM das placas do catálogo (gerado por tools/gen-pages.js)
ssd-como-escolher.html  NVMe x SATA x HDD, capacidade e preço por GB (gerado por tools/gen-pages.js)
processador-como-escolher.html  socket, núcleos e custo-benefício dos CPUs (gerado por tools/gen-pages.js)
gabinete-e-cooler-como-escolher.html  formato, dimensões e TDP de gabinetes e coolers (gerado por tools/gen-pages.js)
monitor-como-escolher.html  resolução, Hz, painel e tamanho dos monitores (gerado por tools/gen-pages.js)
perifericos-como-escolher.html  mouse, teclado, headset, webcam e cadeira (gerado por tools/gen-pages.js)
placa-de-video-como-escolher.html  chip x VRAM x preço das GPUs do catálogo (gerado por tools/gen-pages.js)
pc-para-edicao-de-video.html  builds e prioridades para edição de vídeo (gerado por tools/gen-pages.js)
headset-como-escolher.html  conexão, driver e peso dos headsets (gerado por tools/gen-pages.js)
teclado-como-escolher.html  layout, tipo e switch dos teclados (gerado por tools/gen-pages.js)
mouse-como-escolher.html  sensor, DPI, peso e conexão dos mouses (gerado por tools/gen-pages.js)
pc-para-streaming.html  builds e prioridades para jogar e transmitir (gerado por tools/gen-pages.js)
pc-para-tv-4k-e-sala.html  jogar no sofá e media center (gerado por tools/gen-pages.js)
cadeira-como-escolher.html  ergonomia, tipo e peso máximo das cadeiras (gerado por tools/gen-pages.js)
webcam-como-escolher.html  resolução, fps e conexão das webcams (gerado por tools/gen-pages.js)
microfone-como-escolher.html  tipo, conexão e padrão polar dos microfones (gerado por tools/gen-pages.js)
mousepad-como-escolher.html  tamanho, espessura e material dos mousepads (gerado por tools/gen-pages.js)
caixa-de-som-como-escolher.html  tipo, conexão e potência das caixas de som (gerado por tools/gen-pages.js)
montagem-de-pc-passo-a-passo.html  ordem de montagem, primeiro boot e checklist (gerado por tools/gen-pages.js)
pc-para-ia.html  VRAM por tamanho de modelo e presets para IA local (gerado por tools/gen-pages.js)
pc-para-design-3d.html  builds e prioridades para modelagem e render 3D (gerado por tools/gen-pages.js)
pc-para-cad-e-engenharia.html  CAD, BIM e GPU certificada (gerado por tools/gen-pages.js)
checklist-de-compra.html  folha de compra imprimível com referências de preço (gerado por tools/gen-pages.js)
primeiro-pc-como-comecar.html  trilha do primeiro PC com builds e links (gerado por tools/gen-pages.js)
pc-para-musica.html  builds e prioridades para produção musical (gerado por tools/gen-pages.js)
pc-para-home-office.html  PC e estação de home office (gerado por tools/gen-pages.js)
pc-para-servidor-nas.html  servidor/NAS caseiro com Xeon, ECC e discos (gerado por tools/gen-pages.js)
pc-lento-o-que-trocar.html  diagnóstico de PC lento e ordem de troca de peças (gerado por tools/gen-pages.js)
compatibilidade-de-pecas.html  hub das regras do motor com exemplos reais (gerado por tools/gen-pages.js)
notebook-ou-desktop.html  decisão notebook x desktop com a conta do desktop (gerado por tools/gen-pages.js)
guia-de-compra-pc.html  página de venda do e-book (PIX hoje; Hotmart via checkout.js)
pc-usado.html  guia para comprar peças usadas sem prejuízo
checkout.js  links de checkout dos produtos (vazio = só PIX na página de venda)
privacidade.html  política de privacidade (AdSense, localStorage, afiliados)
sobre.html / contato.html  páginas de transparência e contato (geradas por tools/gen-pages.js)
perguntas-frequentes.html  FAQ geral com dados do catálogo (gerado por tools/gen-pages.js)
como-usar-o-monta-setup.html  manual do app: otimizador, comparador, slots, JSON, atalhos (gerado por tools/gen-pages.js)
onde-comprar-pecas-de-pc.html  lojas verificadas e como comparar (gerado por tools/gen-pages.js)
como-vender-pc-usado.html  preço de usado, anúncio honesto e segurança (gerado por tools/gen-pages.js)
water-cooler-ou-air-cooler.html  TDP x preço de air e water coolers (gerado por tools/gen-pages.js)
pc-para-emulacao.html  exigência por console e builds para emular (gerado por tools/gen-pages.js)
pc-para-fotografia-e-design.html  RAM, SSD e cor para foto e design (gerado por tools/gen-pages.js)
pc-para-criancas-e-familia.html  primeiro PC, controle parental e ergonomia (gerado por tools/gen-pages.js)
fonts.css    @font-face das fontes locais
fonts/       woff2 (Inter, Space Grotesk - SIL OFL)
```

Para adicionar ou corrigir uma peça, edite `data.js`. O preço de referência é opcional (`price: null` pede o preço real ao usuário).

## Produto digital (livro)

`livro/` guarda o e-book **"Guia de Compra de PC 2026"**: `guia-de-compra.html`, o PDF `guia-de-compra.pdf` (`npm run ebook` regera com Playwright), `capa.png` e `LISTAGEM.md` (descrição de venda + checklist de publicação). O conteúdo sai do próprio catálogo (presets do otimizador + melhores custo-benefício em `node tools/gen-guide.js`). Para vender na Hotmart: criar o produto no painel, subir o PDF e a capa, e colar o link de compra em `checkout.js` (`guiaDeCompra`) - a página `guia-de-compra-pc.html` passa a mostrar o botão da Hotmart. Enquanto isso a mesma página vende por PIX (chave + QR, envio manual do PDF por e-mail). Sugestão de preço: R$ 9,90 a R$ 19,90.

## Sincronizar ofertas com as lojas (ferramenta)

`tools/price-sync.js` roda com Node puro (sem dependências) e não entra no site:

```
node tools/price-sync.js find --limit 10        procura ofertas novas no KaBuM
node tools/price-sync.js find --ids hs-cloud3-wireless --write   grava as ofertas casadas em data.js
node tools/price-sync.js check --ids hs-cloud3-wireless          confere preço/estoque das ofertas gravadas
```

O casamento é o mesmo da rotina manual: marca no título, todos os tokens do modelo, variante colada ao modelo (Pro/Plus/Mini/Core/S/X/2...) rejeitada quando o catálogo não a menciona, e dimensões/DDR/capacidade conferidas contra a ficha. A KaBuM é lida do JSON do Next.js (busca e página do produto); Pichau, Terabyte, Amazon e Mercado Livre hoje respondem com bloqueio anti-bot no acesso simples e o relatório diz isso em vez de inventar preço.

## Páginas de conteúdo (SEO)

`llms.txt` (gerado no mesmo comando) resume o site e lista todos os guias para agentes de IA que visitam o site.

guias.html é o hub com todos os guias (o rodapé do site aponta para ele). O gerador confere que nenhuma página HTML fica fora do hub e adiciona um bloco "Continue lendo" (4 links da mesma categoria) ao fim de cada página.

As páginas estáticas fora do montador são geradas a partir do catálogo e commitadas junto:

```
node tools/gen-pages.js     gera todas as páginas de conteúdo e o hub guias.html (presets, tabelas e FAQ)
```

Toda página nova precisa entrar em `sitemap.xml`, no array `PAGES` de `tests/seo.test.js` e no rodapé (`.site-footer`) das outras páginas. Os presets gerados são validados pelo teste "guia: presets abrem builds compatíveis".

## Testes

`node tests/engine.test.js` - valida integridade da base, regras de compatibilidade, direção das specs e o otimizador (sem dependências).

## Sobre os dados

- Especificações vêm de folhas de dados públicas de fabricantes. Comprimento de GPU e limites de gabinete variam por modelo - confirme no anúncio.
- Índices de desempenho são estimativas relativas a partir de benchmarks públicos, não medidas deste site.
- Preços de referência foram capturados por busca pública em 12/12/2026 (ofertas de loja re-verificadas em 21/12/2026 com `price-sync check --write`) e mudam todo dia. O site nunca inventa preço: quando não há referência confiável, mostra "sem preço" e pede o valor do anúncio.
- Peça antiga tem preço de usado volátil: informe o seu para ela entrar no otimizador.
