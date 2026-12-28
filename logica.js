// Motor do sistema pontokid: leitura de relatorios, analise, DRE e precificacao. Sem tela e sem banco.
(function (raiz) {
  const PRODUTOS = [
    { id: 'REG', nome: 'Regata', re: /regata/ },
    { id: 'BAS', nome: 'Camisa básica', re: /camisa(?! regata)|camiseta/ },
    { id: 'LIN', nome: 'Short de linho', re: /linho|mauricinho/ },
    { id: 'MOL', nome: 'Short moletom', re: /moletom/ },
  ];
  const TAMANHOS = ['01', '02', '03', '04', '06', '08', '10', '12', '14', '16'];
  const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  const VARIAVEIS = ['Comissão de afiliados', 'Embalagem', 'Frete e coleta'];
  const CATEGORIAS = [...VARIAVEIS, 'Funcionários', 'Aluguel e contas', 'Sistemas', 'Contador e impostos fixos', 'Fotos e conteúdo', 'Outras'];
  const UFS = { acre: 'AC', alagoas: 'AL', amapa: 'AP', amazonas: 'AM', bahia: 'BA', ceara: 'CE', 'distrito federal': 'DF', 'espirito santo': 'ES', goias: 'GO', maranhao: 'MA', 'mato grosso': 'MT', 'mato grosso do sul': 'MS', 'minas gerais': 'MG', para: 'PA', paraiba: 'PB', parana: 'PR', pernambuco: 'PE', piaui: 'PI', 'rio de janeiro': 'RJ', 'rio grande do norte': 'RN', 'rio grande do sul': 'RS', rondonia: 'RO', roraima: 'RR', 'santa catarina': 'SC', 'sao paulo': 'SP', sergipe: 'SE', tocantins: 'TO' };
  const CAMPOS = {
    pedidos: [
      { id: 'pedido', nome: 'Número do pedido', obrig: 1, alias: ['id do pedido', 'n do pedido', 'numero do pedido', 'n de venda', 'order id'] },
      { id: 'data', nome: 'Data do pedido', obrig: 1, alias: ['data de criacao do pedido', 'data da venda', 'hora do pagamento do pedido', 'created time', 'data do pedido'] },
      { id: 'nome', nome: 'Nome do anúncio', obrig: 1, alias: ['nome do produto', 'titulo do anuncio', 'product name', 'nome do anuncio'] },
      { id: 'qtd', nome: 'Quantidade', obrig: 1, alias: ['quantidade', 'unidades', 'quantity'] },
      { id: 'valor', nome: 'Valor vendido (total da linha)', obrig: 1, alias: ['subtotal do produto', 'receita por produtos brl', 'receita por produtos', 'sku subtotal after discount', 'valor total'] },
      { id: 'sku', nome: 'SKU da variação', alias: ['numero de referencia sku', 'n de referencia sku', 'sku da variacao', 'sku', 'seller sku'] },
      { id: 'variacao', nome: 'Nome da variação', alias: ['nome da variacao', 'variacao', 'variation'] },
      { id: 'status', nome: 'Status do pedido', alias: ['status do pedido', 'estado', 'order status', 'status'] },
      { id: 'devolucao', nome: 'Status da devolução', alias: ['status da devolucao reembolso', 'status da devolucao', 'cancelation return type'] },
      { id: 'comissao', nome: 'Taxa de comissão', alias: ['taxa de comissao bruta', 'taxa de comissao', 'taxa de comissao liquida', 'tarifa de venda e impostos brl', 'tarifa de venda e impostos'] },
      { id: 'servico', nome: 'Taxa de serviço ou fixa', alias: ['taxa de servico bruta', 'taxa de servico', 'taxa de servico liquida', 'tarifas de envio brl', 'tarifas de envio'] },
      { id: 'transacao', nome: 'Taxa de transação', alias: ['taxa de transacao'] },
      { id: 'cupom', nome: 'Cupom pago por você', alias: ['cupom do vendedor', 'cupom do vendedor brl'] },
      { id: 'moedas', nome: 'Cashback de moedas pago por você', alias: ['seller absorbed coin cashback', 'cashback de moedas absorvido pelo vendedor', 'cashback de moedas do vendedor'] },
      { id: 'combo', nome: 'Leve Mais por Menos pago por você', alias: ['desconto da leve mais por menos do vendedor', 'leve mais por menos do vendedor'] },
      { id: 'incentivo', nome: 'Incentivo pago pela plataforma', alias: ['reembolso shopee', 'incentivo shopee', 'rebate shopee', 'sku platform discount'] },
      { id: 'via_ads', nome: 'Venda por publicidade (sim ou não)', alias: ['venda por publicidade'] },
      { id: 'uf', nome: 'Estado do comprador', alias: ['uf', 'estado do comprador', 'estado 1', 'state'] },
      { id: 'cidade', nome: 'Cidade do comprador', alias: ['cidade', 'city'] },
      { id: 'cliente', nome: 'Usuário do comprador (vira código)', alias: ['nome de usuario comprador', 'nome de usuario do comprador', 'nome de usuario', 'username comprador', 'buyer username', 'apelido do comprador'] },
    ],
    ads: [
      { id: 'nome', nome: 'Nome do anúncio', obrig: 1, alias: ['nome do anuncio', 'nome do produto', 'titulo do anuncio patrocinado', 'titulo', 'campanha', 'product name'] },
      { id: 'gasto', nome: 'Gasto', obrig: 1, alias: ['despesas', 'gasto', 'investimento', 'custo', 'cost', 'investimento moeda local'] },
      { id: 'vendas', nome: 'Vendas geradas', alias: ['gmv', 'vendas', 'receita', 'gross revenue', 'receita moeda local'] },
      { id: 'conversoes', nome: 'Vendas por Ads (quantidade)', alias: ['conversoes', 'itens vendidos', 'pedidos', 'sku orders', 'orders', 'vendas por publicidade'] },
      { id: 'cliques', nome: 'Cliques', alias: ['cliques', 'clicks'] },
      { id: 'impressoes', nome: 'Impressões', alias: ['impressoes', 'impressions'] },
    ],
    afiliados: [
      { id: 'pedido', nome: 'Número do pedido', obrig: 1, alias: ['id do pedido', 'n do pedido', 'numero do pedido', 'order id'] },
      { id: 'comissao', nome: 'Comissão do afiliado', obrig: 1, alias: ['despesas r', 'despesas', 'comissao do afiliado', 'comissao total do pedido r', 'comissao total do pedido', 'comissao do afiliado r', 'comissao estimada', 'comissao r', 'comissao'] },
      { id: 'afiliado', nome: 'Afiliado', alias: ['nome do afiliado', 'nome de usuario do afiliado', 'id do afiliado', 'afiliado'] },
    ],
    canais: [
      { id: 'canal', nome: 'Canal de origem', obrig: 1, alias: ['canal', 'fonte de trafego', 'fonte do trafego', 'origem do trafego', 'origem', 'canais', 'fonte'] },
      { id: 'vendas', nome: 'Vendas (R$)', obrig: 1, alias: ['vendas', 'vendas brl', 'vendas r', 'vendas pedido pago brl', 'vendas pedido confirmado brl', 'faturamento', 'receita'] },
      { id: 'pedidos', nome: 'Pedidos', alias: ['pedidos', 'pedidos pagos', 'pedidos confirmados'] },
      { id: 'visitantes', nome: 'Visitantes', alias: ['visitantes', 'visitantes unicos', 'visitas', 'visitantes do produto'] },
    ],
    catalogo: [
      { id: 'anuncio', nome: 'ID do anúncio', obrig: 1, alias: ['id do produto', 'et title product id', 'codigo do anuncio', 'product id'] },
      { id: 'nome', nome: 'Nome do anúncio', obrig: 1, alias: ['nome do produto', 'titulo', 'product name'] },
      { id: 'vid', nome: 'ID da variação', obrig: 1, alias: ['variante identificador', 'identificador da variacao', 'sku id', 'codigo da variacao'] },
      { id: 'preco', nome: 'Preço de cadastro', obrig: 1, alias: ['preco', 'price'] },
      { id: 'variacao', nome: 'Nome da variação', alias: ['nome', 'nome da variacao', 'variacao', 'variantes', 'variation value', 'opcao de variacao'] },
      { id: 'sku', nome: 'SKU da variação', alias: ['sku', 'seller sku', 'sku do vendedor'] },
    ],
    estoque: [
      { id: 'sku', nome: 'SKU da peça', obrig: 1, alias: ['sku', 'codigo sku', 'sku do produto', 'codigo'] },
      { id: 'qtd', nome: 'Quantidade em estoque', obrig: 1, alias: ['estoque disponivel', 'disponivel', 'quantidade disponivel', 'estoque atual', 'estoque total', 'estoque', 'quantidade', 'saldo'] },
      { id: 'nome', nome: 'Nome da peça', alias: ['nome do produto', 'titulo', 'produto', 'nome'] },
      { id: 'variacao', nome: 'Variação ou tamanho', alias: ['variacao', 'variantes', 'especificacao', 'tamanho', 'atributos'] },
    ],
    repasses: [
      { id: 'pedido', nome: 'Número do pedido', obrig: 1, alias: ['id do pedido', 'n do pedido', 'numero do pedido', 'order id'] },
      { id: 'data', nome: 'Data do repasse', obrig: 1, alias: ['data de conclusao do pagamento', 'data de conclusao do repasse', 'data do repasse', 'data de liberacao', 'data de liberacao do dinheiro', 'data do pagamento', 'order settled time'] },
      { id: 'valor', nome: 'Valor repassado', obrig: 1, alias: ['quantia total lancada r', 'quantia total lancada', 'valor total liberado r', 'valor total liberado', 'valor liberado', 'valor do repasse', 'renda do pedido', 'total settlement amount'] },
    ],
    extrato: [
      { id: 'data', nome: 'Data', obrig: 1, alias: ['data', 'data lancamento', 'data do lancamento', 'data da transacao', 'data movimento', 'date'] },
      { id: 'descricao', nome: 'Descrição', obrig: 1, alias: ['descricao', 'historico', 'lancamento', 'titulo', 'detalhes', 'transacao'] },
      { id: 'valor', nome: 'Valor (negativo quando sai)', alias: ['valor', 'valor r', 'quantia', 'amount'] },
      { id: 'credito', nome: 'Entrada', alias: ['credito', 'credito r', 'entrada', 'entradas', 'entradas r'] },
      { id: 'debito', nome: 'Saída', alias: ['debito', 'debito r', 'saida', 'saidas', 'saidas r'] },
    ],
  };
  const CANAIS_VENDA = ['Pesquisa', 'Recomendação', 'Shopee Ads', 'Afiliados', 'Lives', 'Vídeos', 'Página da loja', 'Outros'];
  const TIPOS = { pedidos: 'Pedidos', ads: 'Ads', afiliados: 'Pedidos de afiliados', canais: 'Vendas por canal', repasses: 'Repasses da loja', extrato: 'Extrato bancário', estoque: 'Estoque (UpSeller)', catalogo: 'Anúncios e preços' };
  const TRANSFERENCIA = 'Transferência entre contas';
  const CAT_ENTRADA = ['Repasse Shopee', 'Repasse Mercado Livre', 'Repasse TikTok Shop', 'Outras entradas'];
  const CAT_SAIDA = [...CATEGORIAS, 'Fornecedores e peças', 'Ads', 'Impostos sobre vendas', 'Empréstimos', 'Retirada pessoal'];

  const norm = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const r2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
  const chave = (s) => norm(s).replace(/ /g, '-').slice(0, 150) || 'sem-nome';
  function num(v) {
    if (typeof v === 'number') return Number.isFinite(v) ? v : 0;
    let s = String(v ?? '').replace(/[^\d,.\-]/g, '');
    if (!s) return 0;
    if (s.includes(',') && s.lastIndexOf(',') > s.lastIndexOf('.')) s = s.replace(/\./g, '').replace(',', '.');
    else if (s.includes(',')) s = s.replace(/,/g, '');
    else if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
    const n = Number(s);
    return Number.isFinite(n) ? n : 0;
  }
  const dois = (n) => String(n).padStart(2, '0');
  const iso = (d) => `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`;
  const dia = (s) => { const [a, m, d] = s.split('-').map(Number); return new Date(a, m - 1, d, 12); };
  const somaDias = (s, n) => { const d = dia(s); d.setDate(d.getDate() + n); return iso(d); };
  const nDias = (de, ate) => Math.round((dia(ate) - dia(de)) / 864e5) + 1;
  const fimMes = (m) => { const [a, x] = m.split('-').map(Number); return iso(new Date(a, x, 0, 12)); };
  const mesesEntre = (de, ate) => { const l = []; for (let m = de.slice(0, 7); m <= ate.slice(0, 7); m = somaDias(fimMes(m), 1).slice(0, 7)) l.push(m); return l; };
  function valida(a, m, d) {
    const t = `${a}-${dois(+m)}-${dois(+d)}`;
    return +m >= 1 && +m <= 12 && +d >= 1 && +d <= 31 && iso(dia(t)) === t ? t : null;
  }
  function data(v) {
    if (v instanceof Date && !Number.isNaN(+v)) return iso(v);
    if (typeof v === 'number' && v > 30000 && v < 80000) return new Date(Date.UTC(1899, 11, 30) + Math.floor(v) * 864e5).toISOString().slice(0, 10);
    const s = String(v ?? '').trim();
    let m = s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
    if (m) return valida(m[1], m[2], m[3]);
    m = s.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
    if (m) return valida(m[3], m[2], m[1]);
    m = norm(s).match(/^(\d{1,2}) de ([a-z]{3})[a-z]* de (\d{4})/);
    return m && MESES.includes(m[2]) ? valida(m[3], MESES.indexOf(m[2]) + 1, m[1]) : null;
  }

  // ---------- leitura dos relatorios ----------
  function lerCabecalho(linhas, tipo) {
    let melhor = { linha: 0, mapa: {}, pontos: -1, cab: [] };
    for (let i = 0; i < Math.min(linhas.length, 25); i++) {
      const cab = (linhas[i] || []).map(norm), mapa = {};
      for (const c of CAMPOS[tipo]) for (const a of c.alias) {
        const j = cab.indexOf(a);
        if (j >= 0 && !Object.values(mapa).includes(j)) { mapa[c.id] = j; break; }
      }
      const pontos = Object.keys(mapa).length;
      if (pontos > melhor.pontos) melhor = { linha: i, mapa, pontos, cab: (linhas[i] || []).map((x) => String(x ?? '')) };
    }
    return melhor;
  }
  function camposFaltando(tipo, mapa) {
    const f = CAMPOS[tipo].filter((c) => c.obrig && mapa[c.id] === undefined);
    if (tipo === 'extrato' && ['valor', 'credito', 'debito'].every((c) => mapa[c] === undefined)) f.push(CAMPOS.extrato[2]);
    return f;
  }
  // Fica com o tipo completo que reconhece mais colunas.
  function detectarTipo(linhas) {
    const l = Object.keys(CAMPOS).map((t) => { const h = lerCabecalho(linhas, t); return { t, p: h.pontos, ok: !camposFaltando(t, h.mapa).length }; }).filter((x) => x.ok).sort((a, b) => b.p - a.p);
    return l.length ? l[0].t : 'pedidos';
  }
  // REG+LIN-08-02 = regata + linho, 8 pecas, tamanho 02. Sem SKU, tenta nome e variacao.
  function lerSku(sku, variacao, nome) {
    const m = String(sku || '').toUpperCase().match(/^([A-Z]{3}(?:\+[A-Z]{3})*)-(\d{1,2})-(\d{1,2})/);
    if (m && m[1].split('+').every((p) => PRODUTOS.some((x) => x.id === p))) return { p: m[1], n: +m[2], t: dois(+m[3]) };
    const v = norm(variacao), n = norm(nome);
    const t = v.match(/(?:tam|tamanho)\s*(\d{1,2})/) || v.match(/^(\d{1,2})(?: anos?)?$/);
    const p = v.match(/(\d{1,2})\s*pecas?/) || n.match(/kit\s*(\d{1,2})/);
    return { p: PRODUTOS.filter((x) => x.re.test(n)).map((x) => x.id).join('+'), n: p ? +p[1] : 0, t: t ? dois(+t[1]) : '?' };
  }
  // Uma taxa por pedido vem repetida em cada linha; se os valores diferem, sao por linha.
  function taxaDoPedido(ls, col) {
    if (col === undefined) return null;
    const vs = ls.map((l) => l[col]).filter((x) => String(x ?? '').trim() !== '').map((x) => Math.abs(num(x)));
    if (!vs.length) return null;
    return vs.every((x) => x === vs[0]) ? vs[0] : vs.reduce((a, b) => a + b, 0);
  }
  function hora(v) {
    if (v instanceof Date && !Number.isNaN(+v)) return v.getHours();
    if (typeof v === 'number') return v % 1 ? Math.floor((v % 1) * 24 + 1e-6) : null;
    const m = String(v ?? '').match(/\b(\d{1,2}):\d{2}/); return m && +m[1] < 24 ? +m[1] : null;
  }
  // Codigo de 53 bits: reconhece quem voltou a comprar sem guardar o nome.
  function codigo(x) {
    let a = 0xdeadbeef, b = 0x41c6ce57;
    for (const c of norm(x)) { const n = c.charCodeAt(0); a = Math.imul(a ^ n, 2654435761); b = Math.imul(b ^ n, 1597334677); }
    a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
    return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
  }
  // Nome, CPF, telefone e endereco do comprador nunca entram no resultado.
  function lerPedidos(linhas, cab, mapa) {
    const grupos = new Map(), pedidos = [];
    let semData = 0;
    for (const l of linhas.slice(cab + 1)) {
      const id = String((l || [])[mapa.pedido] ?? '').trim();
      if (id) grupos.has(id) ? grupos.get(id).push(l) : grupos.set(id, [l]);
    }
    for (const [id, ls] of grupos) {
      const dt = data(ls[0][mapa.data]);
      if (!dt) { semData++; continue; }
      const st = norm(ls[0][mapa.status]);
      const dv = mapa.devolucao === undefined ? '' : ls.map((l) => norm(l[mapa.devolucao])).join(' ').trim();
      let status = 'valido';
      if (/cancelad|cancelled|canceled/.test(st)) status = 'cancelado';
      else if (/nao pago|unpaid|aguardando pagamento/.test(st)) status = 'nao_pago';
      else if (/devolvid|reembols|refund/.test(st) || (dv && !/rejeitad|cancelad|recusad/.test(dv))) status = 'devolvido';
      const partes = ['comissao', 'servico', 'transacao'].map((c) => taxaDoPedido(ls, mapa[c]));
      const uf = norm(ls[0][mapa.uf]), detalhe = {};
      if (partes[0] !== null) detalhe.comissao = r2(partes[0]);
      if (partes[1] !== null || partes[2] !== null) detalhe.servico = r2((partes[1] || 0) + (partes[2] || 0));
      const camp = ['moedas', 'combo'].map((c) => taxaDoPedido(ls, mapa[c]) || 0).reduce((a, b) => a + b, 0);
      if (camp) detalhe.campanha = r2(camp);
      const inc = mapa.incentivo === undefined ? 0 : ls.reduce((a, l) => a + Math.abs(num(l[mapa.incentivo])), 0);
      if (inc) detalhe.incentivo = r2(inc);
      const h = hora(ls[0][mapa.data]), quem = mapa.cliente === undefined ? '' : String(ls[0][mapa.cliente] ?? '').trim();
      if (h !== null) detalhe.h = h;
      if (quem && !/^\*+$/.test(quem)) detalhe.cli = codigo(quem);
      pedidos.push({
        id, data: dt, status, taxa: partes.every((x) => x === null) ? null : r2(partes.reduce((a, x) => a + (x || 0), 0)),
        detalhe, via_ads: mapa.via_ads === undefined ? null : ls.some((l) => /^(sim|yes|true|1)\b/.test(norm(l[mapa.via_ads]))),
        cupom: taxaDoPedido(ls, mapa.cupom) || 0, uf: uf.length === 2 ? uf.toUpperCase() : UFS[uf] || '', cidade: String(ls[0][mapa.cidade] ?? '').trim().slice(0, 60),
        itens: ls.map((x) => {
          const a = String(x[mapa.nome] ?? '').trim() || 'Sem nome';
          return { a, k: String(x[mapa.sku] ?? '').trim().slice(0, 60), ...lerSku(x[mapa.sku], x[mapa.variacao], a), q: Math.max(1, num(x[mapa.qtd])), v: r2(num(x[mapa.valor])) };
        }),
      });
    }
    const ds = pedidos.map((p) => p.data).sort();
    return { pedidos, de: ds[0], ate: ds[ds.length - 1], semData };
  }
  function lerAds(linhas, cab, mapa) {
    const g = (l, c) => (mapa[c] === undefined ? 0 : num(l[mapa[c]]));
    return linhas.slice(cab + 1).map((l = []) => ({ nome: String(l[mapa.nome] ?? '').trim(), gasto: g(l, 'gasto'), vendas: g(l, 'vendas'), conversoes: g(l, 'conversoes'), cliques: g(l, 'cliques'), impressoes: g(l, 'impressoes') }))
      .filter((x) => x.nome && !/^total/i.test(x.nome) && (x.gasto || x.impressoes));
  }

  // Cadastro de anuncios. O estoque anunciado nao e real e fica de fora.
  function lerCatalogo(linhas, cab, mapa) {
    const g = (l, c) => (mapa[c] === undefined ? '' : String(l[mapa[c]] ?? '').trim()), m = new Map();
    for (const l of linhas.slice(cab + 1)) {
      const id = g(l || [], 'anuncio'), vid = g(l || [], 'vid') || '0';
      if (!/^\w*\d{5,}$/.test(id) || !g(l, 'nome')) continue;
      const sku = g(l, 'sku').slice(0, 60), k = lerSku(sku, g(l, 'variacao'), g(l, 'nome'));
      m.set(id + '|' + vid, { anuncio_id: id, variacao_id: vid, nome: g(l, 'nome').slice(0, 250), variacao: g(l, 'variacao').slice(0, 120), sku, produtos: k.p, pecas: k.n, tamanho: k.t, preco: num(l[mapa.preco]) });
    }
    return [...m.values()];
  }
  // Estoque por peca: soma cores do mesmo produto e tamanho. SKU de kit nao conta, porque nao e estoque.
  function lerEstoque(linhas, cab, mapa) {
    const g = (l, c) => (mapa[c] === undefined ? '' : String(l[mapa[c]] ?? '').trim()), m = {}, fora = [];
    for (const l of linhas.slice(cab + 1)) {
      const sku = g(l || [], 'sku'), nome = g(l || [], 'nome'), va = g(l || [], 'variacao');
      if (!sku && !nome) continue;
      const kit = lerSku(sku, '', ''), pr = sku.toUpperCase().split(/[^A-Z]+/).find((x) => PRODUTOS.some((p) => p.id === x)), pn = PRODUTOS.filter((x) => x.re.test(norm(nome)));
      const p = pr || (pn.length === 1 ? pn[0].id : ''), tam = (x) => { const n = [...String(x).matchAll(/\d+/g)].map((y) => dois(+y[0])).filter((y) => TAMANHOS.includes(y)); return n[n.length - 1]; };
      const t = tam(va) || tam(sku) || tam((norm(nome).match(/tam(?:anho)?\s*\d+/) || [''])[0]);
      if (sku.includes('+') || kit.n > 1 || !p || !t) { fora.push(sku || nome); continue; }
      const x = (m[p + t] ||= { produto: p, tamanho: t, qtd: 0 });
      x.qtd += Math.round(num(l[mapa.qtd]));
    }
    return { itens: Object.values(m).map((x) => ({ ...x, qtd: Math.max(0, x.qtd) })), fora };
  }
  function lerRepasses(linhas, cab, mapa) {
    const m = new Map(); let semData = 0;
    for (const l of linhas.slice(cab + 1)) {
      const pedido = String((l || [])[mapa.pedido] ?? '').trim(); if (!pedido || !/\d/.test(pedido)) continue;
      const d = data(l[mapa.data]); if (!d) { semData++; continue; }
      const x = m.get(pedido + d) || { pedido, data: d, valor: 0 }; x.valor = r2(x.valor + num(l[mapa.valor])); m.set(pedido + d, x);
    }
    const itens = [...m.values()], ds = itens.map((x) => x.data).sort();
    return { itens, de: ds[0], ate: ds[ds.length - 1], semData };
  }
  function lerAfiliados(linhas, cab, mapa) {
    const m = new Map();
    for (const l of linhas.slice(cab + 1)) { const p = String((l || [])[mapa.pedido] ?? '').trim(); if (/\d/.test(p)) m.set(p, r2((m.get(p) || 0) + Math.abs(num(l[mapa.comissao])))); }
    return [...m].map(([pedido, comissao]) => ({ pedido, comissao }));
  }
  function nomeCanal(x) {
    const n = norm(x);
    return /afiliad/.test(n) ? 'Afiliados' : /\bads?\b|anuncio|publicidade|patrocinad/.test(n) ? 'Shopee Ads' : /pesquisa|busca|search/.test(n) ? 'Pesquisa' : /recomenda|descobert|para voce/.test(n) ? 'Recomendação' : /\blives?\b|ao vivo/.test(n) ? 'Lives' : /video/.test(n) ? 'Vídeos' : /loja|perfil/.test(n) ? 'Página da loja' : 'Outros';
  }
  function lerCanais(linhas, cab, mapa) {
    const m = {}, g = (l, c) => (mapa[c] === undefined ? 0 : num(l[mapa[c]]));
    for (const l of linhas.slice(cab + 1)) {
      const n = String((l || [])[mapa.canal] ?? '').trim(); if (!n || /^total/i.test(n)) continue;
      const x = (m[nomeCanal(n)] ||= { canal: nomeCanal(n), vendas: 0, pedidos: 0, visitantes: 0 });
      x.vendas = r2(x.vendas + g(l, 'vendas')); x.pedidos += g(l, 'pedidos'); x.visitantes += g(l, 'visitantes');
    }
    return Object.values(m);
  }
  // ---------- extrato bancario ----------
  const valorExtrato = (v) => { if (typeof v === 'number') return v; const s = String(v ?? '').trim(), n = Math.abs(num(s.replace(/-/g, ''))); return /-|^\(|\bd\b/i.test(s) ? -n : n; };
  const chaveExtrato = (d) => norm(d).replace(/\d+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80) || 'sem descricao';
  // O mesmo lancamento gera sempre a mesma chave; dois iguais no mesmo dia recebem 1 e 2.
  function fechaExtrato(l) {
    const vezes = {}, itens = l.filter((x) => x.data && x.valor).map((x) => { const k = [x.data, x.id || norm(x.descricao), x.valor.toFixed(2)].join('|').slice(0, 200); vezes[k] = (vezes[k] || 0) + 1; return { chave: k + '|' + vezes[k], data: x.data, descricao: limparTexto(x.descricao).slice(0, 160) || 'Sem descrição', valor: r2(x.valor) }; });
    const ds = itens.map((x) => x.data).sort();
    return { itens, de: ds[0], ate: ds[ds.length - 1], semData: l.filter((x) => !x.data).length };
  }
  function lerExtrato(linhas, cab, mapa) {
    const v = (l, c) => (mapa[c] === undefined ? 0 : valorExtrato(l[mapa[c]]));
    return fechaExtrato(linhas.slice(cab + 1).filter((l) => l && String(l[mapa.descricao] ?? '').trim() && !/^saldo\b/.test(norm(l[mapa.descricao])))
      .map((l) => ({ data: data(l[mapa.data]), descricao: String(l[mapa.descricao]), valor: mapa.valor === undefined ? Math.abs(v(l, 'credito')) - Math.abs(v(l, 'debito')) : v(l, 'valor') })));
  }
  function lerOfx(txt) {
    const pega = (b, t) => ((b.match(new RegExp('<' + t + '>([^<\\r\\n]*)', 'i')) || [])[1] || '').trim();
    return fechaExtrato(txt.split(/<STMTTRN>/i).slice(1).map((b) => {
      const d = pega(b, 'DTPOSTED'), v = pega(b, 'TRNAMT'), a = pega(b, 'NAME'), m = pega(b, 'MEMO');
      return { data: valida(d.slice(0, 4), d.slice(4, 6), d.slice(6, 8)), id: pega(b, 'FITID'), valor: /,/.test(v) ? num(v) : Number(v) || 0, descricao: [a, m].filter((x, i, l) => x && l.indexOf(x) === i).join(' ').replace(/&amp;/g, '&') };
    }));
  }
  function classificar(l, regras = {}) {
    const k = chaveExtrato(l.descricao); if (regras[k]) return regras[k];
    if (l.valor > 0) return /shopee|shps/.test(k) ? CAT_ENTRADA[0] : /mercado ?(livre|pago)/.test(k) ? CAT_ENTRADA[1] : /tiktok|bytedance/.test(k) ? CAT_ENTRADA[2] : '';
    return /simples nacional|\bdas\b/.test(k) ? 'Impostos sobre vendas' : /tarifa|cesta de servicos/.test(k) ? 'Outras' : '';
  }
  // Fluxo diario. Transferencia entre contas proprias nao e entrada nem saida.
  function fluxo(extrato, repasses, de, ate) {
    const dias = {}, ent = {}, sai = {}, T = { entrou: 0, saiu: 0, repassado: 0, doMarketplace: 0, semCategoria: 0 }, g = (d) => (dias[d] ||= { data: d, entrou: 0, saiu: 0, repassado: 0, doMarketplace: 0 });
    for (const x of extrato) {
      if (x.data < de || x.data > ate || x.categoria === TRANSFERENCIA) continue;
      const v = +x.valor, c = x.categoria || 'A classificar', y = g(x.data);
      if (!x.categoria) T.semCategoria++;
      if (v > 0) { y.entrou += v; T.entrou += v; ent[c] = (ent[c] || 0) + v; } else { y.saiu -= v; T.saiu -= v; sai[c] = (sai[c] || 0) - v; }
      if (/^Repasse /.test(c)) { y.doMarketplace += v; T.doMarketplace += v; }
    }
    for (const x of repasses) if (x.data >= de && x.data <= ate) { g(x.data).repassado += +x.valor; T.repassado += +x.valor; }
    let acum = 0; const red = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === 'number' ? r2(v) : v])), ord = (o) => Object.entries(o).map(([k, v]) => [k, r2(v)]).sort((a, b) => b[1] - a[1]);
    return { de, ate, totais: { ...red(T), saldo: r2(T.entrou - T.saiu) }, dias: Object.values(dias).sort((a, b) => a.data.localeCompare(b.data)).map((x) => { acum += x.entrou - x.saiu; return { ...red(x), saldo: r2(x.entrou - x.saiu), acumulado: r2(acum) }; }), entradas: ord(ent), saidas: ord(sai) };
  }
  // So categorias de despesa vao para a DRE. Pecas, Ads e imposto a DRE ja calcula pelas vendas.
  function despesasDoExtrato(extrato) {
    const g = {};
    for (const x of extrato) if (CATEGORIAS.includes(x.categoria)) (g[x.data + x.categoria] ||= { nome: x.categoria, categoria: x.categoria, tipo: 'unica', data: x.data, loja: null, valor: 0 }).valor -= +x.valor;
    return Object.values(g);
  }

  // ---------- custos, regras e taxas ----------
  // Margem minima antes de Ads: depende da curva do anuncio e do tamanho.
  const minimaDe = (rg, curva, t) => { const g = ((rg || {}).margens || []).find((x) => x.tams.includes(t)); return +((g ? g[curva] : (rg || {})['min_' + String(curva).toLowerCase()]) ?? 0); };
  // Vale o ultimo valor com inicio ate a data da venda; assim mudar um custo nao altera meses passados.
  const vigente = (lista, dt) => lista.filter((x) => x.desde <= dt).sort((a, b) => (a.desde < b.desde ? 1 : -1))[0];
  function custosEm(custos) {
    const memo = {};
    return (p, t, dt) => (memo[p + t + dt] ??= (vigente(custos.filter((c) => c.produto === p && c.tamanho === t), dt) || vigente(custos.filter((c) => c.produto === p && !c.tamanho), dt) || { valor: 0 }).valor);
  }
  // Kit misto divide as pecas por igual entre os produtos.
  function custoKit(l, dt, custoDe, skus = {}) {
    if (l.k && skus[l.k] > 0) return skus[l.k];
    const ps = l.p ? l.p.split('+') : [];
    if (!ps.length || !l.n || l.n % ps.length) return null;
    let t = 0;
    for (const p of ps) { const c = custoDe(p, l.t, dt); if (!(c > 0)) return null; t += c * (l.n / ps.length); }
    return t;
  }
  function taxaEstimada(faixas, p) {
    if (!(p > 0) || !faixas) return 0;
    const f = faixas.find((x) => x.ate === null || p < x.ate);
    return Math.min(p, (p * f.pct) / 100 + f.fixo);
  }
  // o: { custo, faixas, imposto, embalagem, ads, afiliado } (percentuais de 0 a 100)
  function simular(preco, o) {
    const taxa = taxaEstimada(o.faixas, preco), pct = (x) => (preco * (x || 0)) / 100;
    const x = { taxa, imposto: pct(o.imposto), antecipa: pct(o.antecipa), destaque: pct(o.destaque), ads: pct(o.ads), afiliado: pct(o.afiliado), embalagem: o.embalagem || 0, custo: o.custo };
    const sobra = preco - Object.values(x).reduce((a, b) => a + b, 0);
    return { preco, ...Object.fromEntries(Object.entries(x).map(([k, v]) => [k, r2(v)])), sobra: r2(sobra), margem: preco > 0 ? r2((sobra / preco) * 100) : 0 };
  }
  // Menor preco que atinge a margem, respeitando cada faixa de taxa.
  function precoPara(margem, o) {
    let ini = 0.01;
    for (const f of o.faixas) {
      const livre = 1 - (f.pct + (o.imposto || 0) + (o.antecipa || 0) + (o.destaque || 0) + (o.ads || 0) + (o.afiliado || 0) + margem) / 100;
      if (livre > 0) {
        const p = Math.max(ini, Math.ceil(((o.custo + (o.embalagem || 0) + f.fixo) / livre) * 100 - 1e-6) / 100);
        if (f.ate === null || p < f.ate) return r2(p);
      }
      ini = f.ate;
    }
    return null;
  }

  // ---------- analise ----------
  const sobrepoe = (a, b, c, d) => { const i = a > c ? a : c, f = b < d ? b : d; return i > f ? 0 : nDias(i, f); };
  function despesaNoPeriodo(x, de, ate) {
    if (x.tipo === 'unica') return x.data >= de && x.data <= ate ? x.valor : 0;
    return mesesEntre(de, ate).filter((m) => m >= x.data.slice(0, 7) && (!x.ate || m <= x.ate.slice(0, 7)))
      .reduce((t, m) => t + (x.valor / nDias(`${m}-01`, fimMes(m))) * sobrepoe(de, ate, `${m}-01`, fimMes(m)), 0);
  }
  // Partes que saem de cada venda. Incentivo da plataforma soma, o resto desconta.
  const PARTES = ['comissao', 'servico', 'antecipa', 'afiliado', 'cupom', 'campanha', 'imposto', 'embalagem', 'ads'];
  const variacao = (a, b) => (b ? r2((a / b - 1) * 100) : null);
  const rotulo = (l) => [l.n ? `${l.n} ${l.n === 1 ? 'peça' : 'peças'}` : '', l.t === '?' ? 'tamanho não identificado' : `tamanho ${l.t}`].filter(Boolean).join(', ');
  // o.detalhar = true devolve tambem a lista venda por venda.
  function analisar(pedidos, o) {
    const { de, ate, loja = '', config = {}, regras = [], custos = [], skus = {}, curvas = {}, taxas = {}, canais = {}, ads = [], despesas = [], campanhas = [], afiliados = {} } = o;
    const dias = nDias(de, ate), custoDe = custosEm(custos), regra = vigente(regras, ate) || {};
    const T = { vendido: 0, faturamento: 0, devolucoes: 0, pedidos: 0, kits: 0, pecas: 0, taxas: 0, comissao: 0, servico: 0, antecipa: 0, afiliados: 0, pedidosAfiliados: 0, cupons: 0, campanhas: 0, incentivos: 0, imposto: 0, custo: 0, embalagem: 0, cancelados: 0, devolvidos: 0, naoPagos: 0, semCusto: 0, taxaEstimada: 0, pedidosAds: 0 };
    const an = {}, pr = {}, ta = {}, uf = {}, ci = {}, di = {}, lo = {}, falta = {}, sem = Array(7).fill(0), infoLoja = {}, perdas = {}, itens = [], ordens = [], canal = {}, horas = Array(24).fill(0); let comHora = 0;
    const daLoja = (id) => (infoLoja[id] ||= { vendido: 0, pedidos: 0, cancelados: 0, devolvidos: 0 });
    const lugar = (g, k, nome, v) => { const x = (g[k] ||= { nome, pedidos: 0, vendas: 0 }); x.pedidos++; x.vendas += v; };

    // 1. Custos de cada item vendido.
    for (const p of pedidos) {
      if (p.data < de || p.data > ate || (loja && p.loja !== loja)) continue;
      const total = p.itens.reduce((a, l) => a + l.v, 0), il = daLoja(p.loja);
      if (p.status !== 'nao_pago') { T.vendido += total; il.vendido += total; }
      if (p.status !== 'valido') {
        const c = { cancelado: 'cancelados', devolvido: 'devolvidos', nao_pago: 'naoPagos' }[p.status];
        T[c]++; if (c in il) il[c]++;
        if (p.status === 'devolvido') T.devolucoes += total;
        for (const id of new Set(p.itens.map((l) => `${p.loja}:${chave(l.a)}`))) (perdas[id] ||= { cancelado: 0, devolvido: 0, nao_pago: 0 })[p.status]++;
        continue;
      }
      const rg = vigente(regras, p.data) || {}, faixas = taxas[canais[p.loja]], d = p.detalhe || {}, est = p.taxa === null || p.taxa === undefined;
      T.pedidos++; il.pedidos++; if (p.via_ads) T.pedidosAds++;
      lugar(uf, p.uf || '?', p.uf || 'Não informado', total);
      if (p.cidade) lugar(ci, norm(p.cidade) + p.uf, p.cidade + (p.uf ? ', ' + p.uf : ''), total);
      sem[dia(p.data).getDay()] += total;
      const af = afiliados[`${p.loja}:${p.id}`], origem = af !== undefined ? 'Afiliados' : p.via_ads ? 'Shopee Ads' : '';
      if (af !== undefined) T.pedidosAfiliados++;
      const cn = (canal[origem] ||= { canal: origem, vendas: 0, pedidos: 0 }); cn.vendas += total; cn.pedidos++;
      if (d.h !== undefined) { horas[d.h] += total; comHora++; }
      const ordem = { canal: origem, id: p.id, data: p.data, loja: p.loja, via_ads: p.via_ads ?? null, estimada: est, itens: [] };
      ordens.push(ordem);
      for (const l of p.itens) {
        const parte = total > 0 ? l.v / total : 1 / p.itens.length, id = `${p.loja}:${chave(l.a)}`;
        let taxa, comissao;
        if (est) { const u = l.v / l.q, f = (faixas || []).find((x) => x.ate === null || u < x.ate); taxa = taxaEstimada(faixas, u) * l.q; comissao = f ? Math.min(taxa, (l.v * f.pct) / 100) : 0; }
        else { taxa = p.taxa * parte; comissao = d.comissao === undefined ? taxa : Math.min(taxa, d.comissao * parte); }
        const extra = campanhas.filter((c) => c.loja === p.loja && c.de <= p.data && c.ate >= p.data && (!c.anuncio || c.anuncio === id)).reduce((a, c) => a + (l.v * c.pct) / 100 + c.fixo * l.q, 0);
        const cu = custoKit(l, p.data, custoDe, skus);
        const x = { p, l, id, est, comissao, servico: taxa - comissao, antecipa: canais[p.loja] === 'shopee' ? (l.v * (rg.antecipa || 0)) / 100 : 0, afiliado: (af || 0) * parte, cupom: (p.cupom || 0) * parte, campanha: (d.campanha || 0) * parte + extra, incentivo: (d.incentivo || 0) * parte, imposto: (l.v * (rg.imposto || 0)) / 100, embalagem: (rg.embalagem || 0) * parte, custo: cu === null ? null : cu * l.q, ads: 0 };
        itens.push(x); ordem.itens.push(x);
      }
    }

    // 2. Ads: proporcional aos dias do relatorio no periodo e dividido entre as vendas do anuncio.
    // Se o marketplace marca quais vendas vieram de publicidade, so elas pagam.
    let gastoAds = 0, vendasAds = 0;
    const porAn = {}, soltos = [];
    for (const x of ads) {
      const f = loja && x.loja !== loja ? 0 : sobrepoe(de, ate, x.de, x.ate) / nDias(x.de, x.ate);
      if (!f) continue;
      gastoAds += x.gasto * f; vendasAds += (x.vendas || 0) * f;
      const y = (porAn[x.nome ? `${x.loja}:${chave(x.nome)}` : x.loja] ||= { nome: x.nome || '', loja: x.loja, gasto: 0, vendas: 0, conversoes: 0 });
      y.gasto += x.gasto * f; y.vendas += (x.vendas || 0) * f; y.conversoes += (x.conversoes || 0) * f;
    }
    const grupos = {};
    for (const x of itens) { (grupos[x.id] ||= []).push(x); (grupos[x.p.loja] ||= []).push(x); }
    for (const [k, y] of Object.entries(porAn)) {
      const g = grupos[k] || [], marcados = g.filter((x) => x.p.via_ads === true), alvo = marcados.length ? marcados : g, soma = alvo.reduce((a, x) => a + x.l.v, 0);
      if (!(soma > 0)) soltos.push({ nome: y.nome, loja: y.loja, gasto: r2(y.gasto), vendas: r2(y.vendas) });
      else for (const x of alvo) x.ads += (y.gasto * x.l.v) / soma;
    }

    // 3. Soma por anuncio, variacao, tamanho, loja e produto.
    const poe = (g, k, nome, x) => {
      const y = (g[k] ||= { nome, vendas: 0, kits: 0, pecas: 0, sobra: 0, base: 0, custo: 0, kitsCusto: 0, adsBase: 0, incentivo: 0, ...Object.fromEntries(PARTES.map((c) => [c, 0])) });
      y.vendas += x.l.v; y.kits += x.l.q; y.pecas += x.l.q * x.l.n; y.incentivo += x.incentivo;
      for (const c of PARTES) y[c] += x[c];
      if (x.sobra !== null) { y.sobra += x.sobra; y.base += x.l.v; y.custo += x.custo; y.kitsCusto += x.l.q; y.adsBase += x.ads; }
      return y;
    };
    for (const x of itens) {
      const { l, p } = x;
      x.sobra = x.custo === null ? null : l.v + x.incentivo - x.comissao - x.servico - x.antecipa - x.afiliado - x.cupom - x.campanha - x.imposto - x.embalagem - x.custo;
      T.faturamento += l.v; T.kits += l.q; T.pecas += l.q * l.n; T.taxas += x.comissao + x.servico; T.comissao += x.comissao; T.servico += x.servico; T.antecipa += x.antecipa; T.afiliados += x.afiliado; T.cupons += x.cupom; T.campanhas += x.campanha; T.incentivos += x.incentivo; T.imposto += x.imposto; T.embalagem += x.embalagem;
      if (x.est) T.taxaEstimada += l.v;
      if (x.custo === null) { T.semCusto += l.v; (falta[l.k || l.a + l.t] ||= { sku: l.k, nome: l.a, vendas: 0 }).vendas += l.v; } else T.custo += x.custo;
      const a = poe(an, x.id, l.a, x);
      a.loja = p.loja;
      Object.assign(poe((a.vars ||= {}), `${l.p}|${l.n}|${l.t}`, rotulo(l), x), { p: l.p, n: l.n, t: l.t });
      poe(ta, l.t, l.t, x); poe(lo, p.loja, p.loja, x);
      const y = (di[p.data] ||= { data: p.data, vendas: 0, kits: 0, ids: new Set() }); y.ids.add(p.loja + p.id);
      y.vendas += l.v; y.kits += l.q;
      const ps = l.p ? l.p.split('+') : [];
      for (const q of ps) {
        const z = (pr[q] ||= { id: q, nome: (PRODUTOS.find((w) => w.id === q) || {}).nome || q, pecas: 0, vendas: 0, sobra: 0, base: 0, tams: {} });
        const n = (l.q * l.n) / ps.length;
        z.pecas += n; z.vendas += l.v / ps.length; z.tams[l.t] = (z.tams[l.t] || 0) + n;
        if (x.sobra !== null) { z.sobra += (x.sobra - x.ads) / ps.length; z.base += l.v / ps.length; }
      }
    }
    const cat = {};
    for (const x of despesas) if (!loja || x.loja === loja) { const v = despesaNoPeriodo(x, de, ate); if (v) cat[x.categoria] = (cat[x.categoria] || 0) + v; }
    const totalDesp = Object.values(cat).reduce((a, x) => a + x, 0);
    const pct = (s, b) => (b > 0 ? r2((s / b) * 100) : null);
    // sobra e margem: antes de Ads. sobraFinal e margemFinal: depois de Ads.
    const fecha = (x) => ({
      nome: x.nome, vendas: r2(x.vendas), kits: x.kits, pecas: r2(x.pecas), porDia: r2(x.kits / dias), porQuinzena: r2((x.kits / dias) * 15), porMes: r2((x.kits / dias) * 30),
      sobra: x.base > 0 ? r2(x.sobra) : null, sobraPorVenda: x.kitsCusto ? r2(x.sobra / x.kitsCusto) : null, margem: pct(x.sobra, x.base),
      sobraFinal: x.base > 0 ? r2(x.sobra - x.adsBase) : null, sobraFinalPorVenda: x.kitsCusto ? r2((x.sobra - x.adsBase) / x.kitsCusto) : null, margemFinal: pct(x.sobra - x.adsBase, x.base),
      custoKit: x.kitsCusto ? r2(x.custo / x.kitsCusto) : null, custo: r2(x.custo), precoMedio: x.kits ? r2(x.vendas / x.kits) : 0, incentivo: r2(x.incentivo), ...Object.fromEntries(PARTES.map((c) => [c, r2(x[c])])),
    });
    let acum = 0;
    const tamLoja = {}; for (const x of itens) poe((tamLoja[x.p.loja] ||= {}), x.l.t, x.l.t, x);
    const anuncios = Object.entries(an).sort((a, b) => b[1].vendas - a[1].vendas).map(([id, x]) => {
      const antes = T.faturamento ? (acum / T.faturamento) * 100 : 0;
      acum += x.vendas;
      const curva = curvas[id] || (antes < (config.corte_a || 60) ? 'A' : antes < (config.corte_b || 90) ? 'B' : 'C');
      const tams = Object.values(x.vars).sort((a, b) => b.kits - a.kits || b.vendas - a.vendas).map((v) => {
        const y = fecha(v), isca = v.t === config.isca, minima = isca ? 0 : minimaDe(regra, curva, v.t);
        const pmin = y.custoKit ? precoPara(minima, { custo: y.custoKit, faixas: taxas[canais[x.loja]] || [], imposto: regra.imposto, embalagem: regra.embalagem }) : null;
        return { ...y, p: v.p, n: v.n, t: v.t, isca, minima, precoMinimo: pmin, abaixo: y.margem !== null && y.margem < minima };
      });
      const pd = perdas[id] || {}, r = porAn[id], f = fecha(x);
      // Custo de Ads em uma venda que veio de Ads: gasto / conversoes, ou a proporcao gasto / vendas do relatorio.
      const custoAds = !r ? null : r.conversoes > 0 ? r2(r.gasto / r.conversoes) : r.vendas > 0 ? r2((r.gasto / r.vendas) * f.precoMedio) : null;
      return { id, loja: x.loja, ...f, participacao: T.faturamento ? r2((x.vendas / T.faturamento) * 100) : 0, curva, minima: x.vendas > 0 ? r2(tams.reduce((a, v) => a + v.minima * v.vendas, 0) / x.vendas) : null, gastoAds: r2(r ? r.gasto : 0), roas: r && r.gasto ? r2(r.vendas / r.gasto) : null, custoAds, sobraComAds: custoAds === null || f.sobraPorVenda === null ? null : r2(f.sobraPorVenda - custoAds), cancelados: pd.cancelado || 0, devolvidos: pd.devolvido || 0, tams };
    });
    const lista = (g, n) => Object.values(g).sort((a, b) => b.vendas - a.vendas).slice(0, n).map((x) => ({ ...x, vendas: r2(x.vendas) }));
    const sobra = T.faturamento + T.incentivos - T.taxas - T.antecipa - T.afiliados - T.cupons - T.campanhas - T.imposto - T.embalagem - T.custo;
    const soma = (l, c) => r2(l.reduce((a, x) => a + (x[c] || 0), 0));
    return {
      de, ate, dias, loja: loja || 'todas',
      totais: { ...Object.fromEntries(Object.entries(T).map(([k, v]) => [k, r2(v)])), ticket: T.pedidos ? r2(T.faturamento / T.pedidos) : 0, porDia: r2(T.faturamento / dias), ads: r2(gastoAds), vendasAds: r2(vendasAds), roas: gastoAds ? r2(vendasAds / gastoAds) : null, tacos: gastoAds && T.faturamento ? r2((gastoAds / T.faturamento) * 100) : null, despesas: r2(totalDesp), sobraVendas: r2(sobra), lucro: r2(sobra - gastoAds - totalDesp) },
      anuncios,
      produtos: Object.values(pr).sort((a, b) => b.pecas - a.pecas).map((x) => ({ id: x.id, nome: x.nome, tams: x.tams, pecas: r2(x.pecas), vendas: r2(x.vendas), sobraFinal: x.base > 0 ? r2(x.sobra) : null, margemFinal: pct(x.sobra, x.base), porDia: r2(x.pecas / dias), porQuinzena: r2((x.pecas / dias) * 15), porMes: r2((x.pecas / dias) * 30) })),
      tamanhos: Object.values(ta).sort((a, b) => b.kits - a.kits).map(fecha),
      estados: lista(uf, 28), cidades: lista(ci, 15), semana: sem.map(r2),
      lojas: Object.keys(infoLoja).map((id) => ({ ...(lo[id] ? fecha(lo[id]) : { vendas: 0, kits: 0, sobraFinal: null, margemFinal: null }), nome: id, ...infoLoja[id], vendido: r2(infoLoja[id].vendido), tams: Object.values(tamLoja[id] || {}).sort((a, b) => b.kits - a.kits).map(fecha) })).sort((a, b) => b.vendas - a.vendas),
      diario: Object.values(di).sort((a, b) => a.data.localeCompare(b.data)).map((x) => ({ data: x.data, kits: x.kits, pedidos: x.ids.size, vendas: r2(x.vendas) })),
      horas: comHora && comHora === T.pedidos ? horas.map(r2) : null, canais: Object.values(canal).map((x) => ({ ...x, vendas: r2(x.vendas) })),
      despesas: Object.fromEntries(Object.entries(cat).map(([k, v]) => [k, r2(v)])),
      semCusto: Object.values(falta).sort((a, b) => b.vendas - a.vendas).slice(0, 60),
      adsSemVenda: soltos.sort((a, b) => b.gasto - a.gasto).slice(0, 60),
      ...(o.detalhar ? { ordens: ordens.map((x) => {
        const v = r2(x.itens.reduce((a, i) => a + i.l.v, 0)), s = x.itens.some((i) => i.sobra === null) ? null : r2(x.itens.reduce((a, i) => a + i.sobra - i.ads, 0));
        return { ...x, itens: x.itens.map((i) => ({ a: i.l.a, r: rotulo(i.l), q: i.l.q })), valor: v, incentivo: soma(x.itens, 'incentivo'), custo: s === null ? null : soma(x.itens, 'custo'), ...Object.fromEntries(PARTES.map((c) => [c, soma(x.itens, c)])), sobra: s, margem: s === null ? null : pct(s, v) };
      }).sort((a, b) => b.data.localeCompare(a.data) || String(b.id).localeCompare(String(a.id))) } : {}),
    };
  }

  // ---------- regras de preco para os agentes ----------
  // ROAS que deixa a margem 'alvo' depois do Ads. null = nao ha espaco.
  const roasPara = (preco, sobra, alvo) => { const livre = sobra - (preco * alvo) / 100; return preco > 0 && livre > 0.005 ? Math.ceil((preco / livre) * 10 - 1e-9) / 10 : null; };
  // O mesmo anuncio vale para todas as lojas: o que muda e a taxa de cada marketplace.
  // Preco 'por' = menor preco que deixa a margem liquida do tamanho depois de TODOS os custos, Ads e afiliado planejados.
  // Preco 'de' = um so por quantidade de pecas, para o desconto medio dos tamanhos ficar no combinado.
  // o: { catalogo, r, regra, custos, skus, taxas, canais (loja: canal), lojas [ids], loja, plano, curvas, operacao, isca, data }
  function planoPrecos(o) {
    const { catalogo = [], r, regra: rg = {}, skus = {}, taxas = {}, canais = {}, lojas = [], loja, plano = {}, curvas = {}, operacao = 0, isca } = o, custoDe = custosEm(o.custos || []), g = {};
    const an = (nome) => (g[chave(nome)] ||= { chave: chave(nome), nome, lojas: new Set(), vars: {} });
    for (const c of catalogo) { const a = an(c.nome); a.lojas.add(c.loja); if (c.produtos && +c.pecas && c.tamanho !== '?') { const v = (a.vars[c.produtos + '|' + c.pecas + '|' + c.tamanho] ||= { p: c.produtos, n: +c.pecas, t: c.tamanho, k: c.sku }); if (c.loja === loja) v.cadastro = +c.preco; } }
    for (const x of r.anuncios) { const a = an(x.nome); a.lojas.add(x.loja); if (x.loja === loja) a.venda = x; for (const v of x.tams) if (v.p && v.n && v.t !== '?') { const y = (a.vars[v.p + '|' + v.n + '|' + v.t] ||= { p: v.p, n: v.n, t: v.t, k: '' }); if (x.loja === loja) y.venda = v; } }
    const media = (l, f) => l.reduce((a, x) => a + f(x), 0) / l.length, dm = +(rg.desconto_medio ?? 27);
    return Object.values(g).map((a) => {
      const pl = plano[a.chave] || {}, ads = +(pl.ads ?? rg.ads_pct ?? 0), afiliado = +(pl.afiliado ?? rg.afiliado_pct ?? 0), curva = curvas[loja + ':' + a.chave] || (a.venda ? a.venda.curva : 'C'), porN = {};
      const op = (id, custo) => ({ custo, faixas: taxas[canais[id]] || [], imposto: +rg.imposto || 0, antecipa: canais[id] === 'shopee' ? +rg.antecipa || 0 : 0, destaque: canais[id] === 'shopee' ? +rg.destaque || 0 : 0, ads, afiliado, embalagem: (+rg.embalagem || 0) + operacao });
      for (const v of Object.values(a.vars)) (porN[v.p + '|' + v.n] ||= []).push(v);
      const opcoes = Object.values(porN).sort((x, y) => x[0].n - y[0].n).map((l) => {
        const vs = l.sort((x, y) => x.t.localeCompare(y.t)).map((v) => {
          const custo = custoKit(v, o.data, custoDe, skus) ?? (v.venda ? v.venda.custoKit : null), margem = v.t === isca ? 0 : minimaDe(rg, curva, v.t), por = {};
          if (custo !== null) for (const id of lojas) por[id] = (taxas[canais[id]] || []).length ? precoPara(margem, op(id, custo)) : null;
          return { ...v, custo, margem, por };
        }), ok = vs.filter((v) => v.por[loja]), cheio = ok.length ? r2(media(ok, (v) => v.por[loja]) / (1 - dm / 100)) : null, grupos = [];
        for (const v of vs) {
          const p = v.por[loja] ?? null, id = v.margem + '|' + v.custo; let x = grupos.find((y) => y.id === id);
          if (!x) { const c = p ? simular(p, op(loja, v.custo)) : null; grupos.push((x = { id, tams: [], isca: v.t === isca, custo: v.custo, margem: v.margem, por: p, porLoja: v.por, desconto: p && cheio > p ? Math.floor((1 - p / cheio) * 1000) / 10 : null, conta: c, sobra: c ? c.sobra : null, cadastro: [], kits: 0, vendas: 0, sobraReal: 0, kitsReal: 0 })); }
          x.tams.push(v.t); if (v.cadastro) x.cadastro.push(v.cadastro);
          if (v.venda) { x.kits += v.venda.kits; x.vendas += v.venda.vendas; if (v.venda.sobraPorVenda !== null) { x.sobraReal += v.venda.sobra + v.venda.afiliado; x.kitsReal += v.venda.kits; } }
        }
        return { p: l[0].p, n: l[0].n, nome: `${l[0].n} peças: ${l[0].p.split('+').map((q) => (PRODUTOS.find((y) => y.id === q) || { nome: q }).nome.toLowerCase()).join(' + ')}`, cheio, grupos: grupos.map(({ id, sobraReal, kitsReal, cadastro, ...x }) => {
          // Margem de hoje: preco vendido de verdade menos operacao, Ads e afiliado planejados. Afiliado real sai da conta para nao descontar duas vezes.
          const hoje = x.kits ? r2(x.vendas / x.kits) : null, antes = kitsReal ? sobraReal / kitsReal - operacao - (hoje * afiliado) / 100 : null, sobraHoje = antes === null ? null : r2(antes - (hoje * ads) / 100), margemHoje = sobraHoje === null ? null : r2((sobraHoje / hoje) * 100);
          return { ...x, vendas: r2(x.vendas), hoje, sobraHoje, margemHoje, antesDeAds: antes === null ? null : r2(antes), cadastro: cadastro.length ? [Math.min(...cadastro), Math.max(...cadastro)] : null, status: x.por === null ? 'sem custo' : margemHoje === null ? 'sem venda' : margemHoje < x.margem - 0.05 ? 'abaixo' : 'certo' };
        }) };
      });
      const gs = opcoes.flatMap((x) => x.grupos), v = gs.filter((x) => x.antesDeAds !== null), K = v.reduce((x, y) => x + y.kits, 0), P0 = v.reduce((x, y) => x + y.vendas, 0), S0 = v.reduce((x, y) => x + y.antesDeAds * y.kits, 0), ps = gs.map((x) => x.por).filter(Boolean);
      return { chave: a.chave, id: loja + ':' + a.chave, nome: a.nome, lojas: [...a.lojas], curva, ads, afiliado, proprio: { ads: pl.ads ?? null, afiliado: pl.afiliado ?? null }, por: ps.length ? [Math.min(...ps), Math.max(...ps)] : null, kits: a.venda ? a.venda.kits : 0, vendas: a.venda ? a.venda.vendas : 0, margemHoje: P0 ? r2((S0 / P0) * 100 - ads) : null, margem: P0 ? r2(v.reduce((x, y) => x + y.margem * y.vendas, 0) / P0) : null, roasMin: K ? roasPara(P0 / K, S0 / K, +rg.sobra_min || 0) : null, roasIdeal: K ? roasPara(P0 / K, S0 / K, +rg.sobra_ideal || 0) : null, roas: a.venda ? a.venda.roas : null, abaixo: gs.filter((x) => x.status === 'abaixo').length, opcoes };
    }).sort((x, y) => y.vendas - x.vendas || x.nome.localeCompare(y.nome));
  }

  // ---------- cadastro de anuncios ----------
  function alertasCatalogo(catalogo) {
    const out = [], g = {}, moda = (l) => { const c = {}; for (const x of l) c[x] = (c[x] || 0) + 1; return +Object.entries(c).sort((a, b) => b[1] - a[1])[0][0]; }, din = (v) => 'R$ ' + v.toFixed(2).replace('.', ',');
    for (const c of catalogo) (g[c.loja + '|' + c.anuncio_id] ||= []).push(c);
    for (const l of Object.values(g)) {
      const poe = (tipo, texto) => out.push({ loja: l[0].loja, anuncio_id: l[0].anuncio_id, nome: l[0].nome, tipo, texto }), sem = l.filter((c) => !c.sku);
      if (sem.length) poe('SKU', `Sem SKU: ${sem.map((c) => c.variacao || c.variacao_id).join('; ')}`);
      const rep = {}; for (const c of l) if (c.sku) (rep[c.sku] ||= []).push(c);
      for (const [k, v] of Object.entries(rep)) if (v.length > 1) poe('SKU', `${k} está em ${v.length} variações: ${v.map((c) => c.variacao).join('; ')}`);
      for (const c of l) if (c.sku) { const n = lerSku('', c.variacao, ''), s = lerSku(c.sku, '', ''); if (s.n && ((n.t !== '?' && n.t !== s.t) || (n.n && n.n !== s.n))) poe('SKU', `"${c.variacao}" usa o SKU ${c.sku}`); }
      const ok = l.filter((c) => +c.pecas && c.tamanho !== '?' && +c.preco > 0), ns = [...new Set(ok.map((c) => +c.pecas))].sort((a, b) => a - b), preco = (n, t) => (ok.find((c) => +c.pecas === n && c.tamanho === t) || {}).preco, tipico = {};
      for (const n of ns) tipico[n] = moda(ok.filter((c) => +c.pecas === n).map((c) => +c.preco));
      const foraDoNormal = (n, t) => t !== '01' && Math.abs(+preco(n, t) / tipico[n] - 1) > 0.15;
      for (let i = 1; i < ns.length; i++) {
        const a = ns[i - 1], b = ns[i], ts = TAMANHOS.filter((t) => preco(a, t) && preco(b, t) && +preco(b, t) <= +preco(a, t) && !foraDoNormal(a, t) && !foraDoNormal(b, t));
        if (ts.length) poe('Preço', `${b} peças custam o mesmo ou menos que ${a}, ${ts.length > 5 ? 'na maioria dos tamanhos' : `tamanho ${ts.join(', ')}`} (${din(+preco(b, ts[ts.length - 1]))})`);
      }
      for (const c of ok) if (foraDoNormal(+c.pecas, c.tamanho)) poe('Preço', `${rotulo({ n: +c.pecas, t: c.tamanho })} custa ${din(+c.preco)}; os outros tamanhos, ${din(tipico[+c.pecas])}`);
      if (l.some((c) => !c.produtos)) poe('Produto', 'Não reconheci o produto. Confira o SKU.');
    }
    return out;
  }
  // O mesmo kit em varios anuncios: qual vende mais.
  function testeKits(catalogo, r) {
    const g = {}, an = (p, n, id, nome, loja) => ((g[p + '|' + n] ||= { p, n, ofertas: {} }).ofertas[id] ||= { id, nome, loja, kits: 0, vendas: 0, sobra: 0, base: 0 });
    for (const c of catalogo) if (c.produtos && +c.pecas) an(c.produtos, +c.pecas, c.loja + ':' + chave(c.nome), c.nome, c.loja);
    for (const a of r.anuncios) for (const v of a.tams) if (v.p && v.n) { const x = an(v.p, v.n, a.id, a.nome, a.loja); x.kits += v.kits; x.vendas += v.vendas; if (v.sobraFinal !== null) { x.sobra += v.sobraFinal; x.base += v.vendas; } }
    return Object.values(g).map((k) => ({ ...k, nome: `${k.n} peças: ${k.p.split('+').map((p) => (PRODUTOS.find((y) => y.id === p) || { nome: p }).nome.toLowerCase()).join(' + ')}`, ofertas: Object.values(k.ofertas).map((x) => ({ id: x.id, nome: x.nome, loja: x.loja, kits: x.kits, vendas: r2(x.vendas), margem: x.base > 0 ? r2((x.sobra / x.base) * 100) : null })).sort((a, b) => b.kits - a.kits) })).filter((k) => k.ofertas.length > 1).sort((a, b) => b.ofertas.reduce((s, x) => s + x.vendas, 0) - a.ofertas.reduce((s, x) => s + x.vendas, 0));
  }

  // ---------- comparacoes ----------
  const menosMes = (x) => { const [a, m, q] = x.split('-').map(Number), p = iso(new Date(a, m - 2, 1, 12)).slice(0, 7), f = fimMes(p); return p + '-' + dois(Math.min(q, +f.slice(8))); };
  // Cada bloco compara dias iguais. O mes em andamento e comparado com os mesmos dias do mes passado.
  function comparacoes(diario, u, primeiro) {
    const m = new Map(diario.map((x) => [x.data, x.vendas])), soma = (a, b) => { let v = 0; for (let x = a; x <= b; x = somaDias(x, 1)) v += m.get(x) || 0; return r2(v); };
    const bloco = (nome, contra, a, b, c, e) => ({ nome, contra, de: a, ate: b, deAntes: c, ateAntes: e, atual: soma(a, b), antes: soma(c, e), ok: !!primeiro && primeiro <= c });
    const jan = (n) => [somaDias(u, 1 - n), u, somaDias(u, 1 - 2 * n), somaDias(u, -n)], ini = u.slice(0, 7) + '-01';
    return [bloco('Último dia', 'dia anterior', ...jan(1)), bloco('7 dias', '7 dias anteriores', ...jan(7)), bloco('Quinzena', 'quinzena anterior', ...jan(15)), bloco('30 dias', '30 dias anteriores', ...jan(30)), bloco('Mês até o dia ' + +u.slice(8), 'mesmos dias do mês passado', ini, u, menosMes(ini), menosMes(u))];
  }
  // Relatorio de canais do marketplace, proporcional aos dias. Sem ele, usa o que os pedidos marcam.
  function porCanal(r, relatorios) {
    const g = {}, l = relatorios.filter((x) => (r.loja === 'todas' || x.loja === r.loja) && sobrepoe(r.de, r.ate, x.de, x.ate)), poe = (c, v, p, vi) => { const x = (g[c] ||= { canal: c, vendas: 0, pedidos: 0, visitantes: 0 }); x.vendas += v; x.pedidos += p; x.visitantes += vi; };
    for (const x of l) { const f = sobrepoe(r.de, r.ate, x.de, x.ate) / nDias(x.de, x.ate); poe(x.canal, x.vendas * f, x.pedidos * f, x.visitantes * f); }
    if (!l.length) for (const x of r.canais) if (x.canal) poe(x.canal, x.vendas, x.pedidos, 0);
    const T = r.totais, custo = { 'Shopee Ads': T.ads, Afiliados: T.afiliados };
    const linhas = Object.values(g).map((x) => ({ canal: x.canal, vendas: r2(x.vendas), pedidos: Math.round(x.pedidos), visitantes: Math.round(x.visitantes), parte: T.faturamento ? r2((x.vendas / T.faturamento) * 100) : null, custo: r2(custo[x.canal] || 0), retorno: custo[x.canal] ? r2(x.vendas / custo[x.canal]) : null })).sort((a, b) => b.vendas - a.vendas);
    const soma = linhas.reduce((a, x) => a + x.vendas, 0);
    return { fonte: l.length ? 'relatorio' : linhas.length ? 'pedidos' : '', linhas, resto: r2(Math.max(0, T.faturamento - soma)), repetido: soma > T.faturamento * 1.005, parcial: l.some((x) => x.de < r.de || x.ate > r.ate) };
  }

  // ---------- estoque ----------
  // Restante = contagem menos as pecas vendidas depois do dia da contagem, somando todas as lojas.
  function cobertura(estoque, pedidos, r) {
    const m = {}, g = (p, t) => (m[`${p}|${t}`] ||= { produto: p, tamanho: t, contado: null, em: '', restante: null, porDia: 0, dias: null, repor30: null });
    for (const x of r.produtos) for (const [t, n] of Object.entries(x.tams)) g(x.id, t).porDia = r2(n / r.dias);
    for (const e of estoque) Object.assign(g(e.produto, e.tamanho), { contado: +e.qtd, em: e.contado_em, restante: +e.qtd });
    for (const p of pedidos) if (p.status === 'valido') for (const l of p.itens) {
      const ps = l.p ? l.p.split('+') : [];
      for (const q of ps) { const x = m[`${q}|${l.t}`]; if (x && x.contado !== null && p.data > x.em) x.restante -= (l.q * l.n) / ps.length; }
    }
    for (const x of Object.values(m)) if (x.restante !== null) {
      x.restante = Math.max(0, Math.round(x.restante));
      if (x.porDia > 0) { x.dias = Math.floor(x.restante / x.porDia); x.repor30 = Math.max(0, Math.ceil(x.porDia * 30 - x.restante)); }
    }
    return m;
  }
  // Uma variacao dura ate acabar a primeira peca do kit.
  function estoqueDaVariacao(v, m) {
    const ps = v.p ? v.p.split('+') : [], l = ps.map((p) => m[`${p}|${v.t}`]);
    if (!ps.length || !v.n || l.some((x) => !x || x.restante === null)) return null;
    const ds = l.map((x) => x.dias).filter((x) => x !== null);
    return { kits: Math.min(...l.map((x) => Math.floor(x.restante / (v.n / ps.length)))), dias: ds.length ? Math.min(...ds) : null };
  }

  // DRE gerencial: uma coluna por periodo recebido de analisar().
  function dre(colunas) {
    const c = colunas.map(({ totais: t, despesas: d }) => {
      const v = Object.fromEntries(VARIAVEIS.map((k) => [k, d[k] || 0]));
      const f = Object.fromEntries(CATEGORIAS.filter((k) => !VARIAVEIS.includes(k)).map((k) => [k, d[k] || 0]));
      const bruta = t.faturamento + t.devolucoes, liquida = t.faturamento + t.incentivos - t.cupons - t.campanhas - t.imposto, bruto = liquida - t.custo;
      const contrib = bruto - t.taxas - t.antecipa - t.afiliados - t.embalagem - t.ads - Object.values(v).reduce((a, b) => a + b, 0);
      return { bruta, dev: t.devolucoes, cupons: t.cupons, campanhas: t.campanhas, incentivos: t.incentivos, imposto: t.imposto, liquida, custo: t.custo, bruto, taxas: t.taxas, antecipa: t.antecipa, afil: t.afiliados, emb: t.embalagem, ads: t.ads, v, contrib, f, res: contrib - Object.values(f).reduce((a, b) => a + b, 0) };
    });
    const L = (nome, pega, tipo = 'menos') => { const vs = c.map((x) => r2(pega(x))); return { nome, tipo, valores: vs, total: r2(vs.reduce((a, b) => a + b, 0)) }; };
    return [L('Receita bruta', (x) => x.bruta, 'soma'), L('Devoluções', (x) => x.dev), L('Incentivos da plataforma', (x) => x.incentivos, 'mais'), L('Cupons', (x) => x.cupons), L('Campanhas', (x) => x.campanhas), L('Impostos sobre vendas', (x) => x.imposto), L('Receita líquida', (x) => x.liquida, 'total'), L('Custo das peças', (x) => x.custo), L('Lucro bruto', (x) => x.bruto, 'total'), L('Taxas dos marketplaces', (x) => x.taxas), L('Recebimento antecipado (Acelera)', (x) => x.antecipa), L('Embalagem por pedido', (x) => x.emb), L('Ads', (x) => x.ads),
      ...VARIAVEIS.map((k) => L(k === 'Embalagem' ? 'Embalagem (compras avulsas)' : k, (x) => x.v[k] + (k === VARIAVEIS[0] ? x.afil : 0))), L('Margem de contribuição', (x) => x.contrib, 'total'),
      ...Object.keys((c[0] || { f: {} }).f).map((k) => L(k, (x) => x.f[k])), L('Resultado', (x) => x.res, 'final')].filter((l) => !['menos', 'mais'].includes(l.tipo) || l.total);
  }

  const limparTexto = (t) => String(t).replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '[e-mail]').replace(/\+?\d[\d\s().-]{7,}\d/g, '[número]').trim().slice(0, 300);

  // resumos: linhas de resumo_mensal { loja, mes, vendas }
  function meta(resumos, config) {
    const alvo = +config.meta, meses = MESES.map((nome, i) => { const mes = `${config.ano}-${dois(i + 1)}`; return { mes, nome, valor: r2(resumos.filter((r) => r.mes === mes).reduce((a, r) => a + +r.vendas, 0)) }; });
    const total = meses.reduce((a, x) => a + x.valor, 0), usados = meses.reduce((a, x, i) => (x.valor ? i + 1 : a), 0);
    return { ano: config.ano, alvo, meses, total: r2(total), media: usados ? r2(total / usados) : 0, usados, faltaPorMes: usados < 12 ? r2(Math.max(0, alvo * 12 - total) / (12 - usados)) : 0 };
  }

  const PK = { PRODUTOS, TAMANHOS, MESES, CATEGORIAS, CAMPOS, norm, num, data, chave, r2, iso, dia, somaDias, nDias, fimMes, mesesEntre, lerCabecalho, detectarTipo, lerSku, lerPedidos, lerAds, vigente, custosEm, taxaEstimada, simular, precoPara, despesaNoPeriodo, variacao, analisar, cobertura, estoqueDaVariacao, dre, limparTexto, meta, TIPOS, TRANSFERENCIA, CAT_ENTRADA, CAT_SAIDA, camposFaltando, lerCatalogo, lerEstoque, lerRepasses, lerExtrato, lerOfx, chaveExtrato, classificar, fluxo, despesasDoExtrato, minimaDe, roasPara, planoPrecos, comparacoes, porCanal, menosMes, CANAIS_VENDA, nomeCanal, lerAfiliados, lerCanais, codigo, hora, alertasCatalogo, testeKits };
  raiz.PK = PK;
  if (typeof module !== 'undefined' && module.exports) module.exports = PK;
})(typeof globalThis !== 'undefined' ? globalThis : this);
