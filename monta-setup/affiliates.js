/* Monta Setup - codigos de afiliado das lojas.
   Tudo vazio = links normais. Preencha quando as contas existirem:
   - Amazon Associados: tag (ex.: "montasetup-20")
   - KaBuM via rede de afiliados (ex.: Awin): awinmid + awinaffid
   - Pichau Creator Network / Mercado Livre Afiliados: os links sao gerados
     no portal deles - cole o link pronto na oferta da peca em data.js.
   O preco para o visitante nunca muda; o site so recebe comissao da loja. */
window.AFFILIATES = {
  amazon: { tag: "" },
  kabum: { awinmid: "", awinaffid: "" },
  pichau: {},
  mercadolivre: {}
};
