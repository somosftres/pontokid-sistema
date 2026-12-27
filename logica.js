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
      { id: 'uf', nome: 'Estado do comprador', alias: ['uf', 'estado do comprador', 'estado 1', 'state'] },
      { id: 'cidade', nome: 'Cidade do comprador', alias: ['cidade', 'city'] },
    ],
    ads: [
      { id: 'nome', nome: 'Nome do anúncio', obrig: 1, alias: ['nome do anuncio', 'nome do produto', 'titulo do anuncio patrocinado', 'titulo', 'campanha', 'product name'] },
      { id: 'gasto', nome: 'Gasto', obrig: 1, alias: ['despesas', 'gasto', 'investimento', 'custo', 'cost', 'investimento moeda local'] },
      { id: 'vendas', nome: 'Vendas geradas', alias: ['gmv', 'vendas', 'receita', 'gross revenue', 'receita moeda local'] },
      { id: 'cliques', nome: 'Cliques', alias: ['cliques', 'clicks'] },
      { id: 'impressoes', nome: 'Impressões', alias: ['impressoes', 'impressions'] },
    ],
  };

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
  function detectarTipo(linhas) {
    const falta = (t) => CAMPOS[t].filter((c) => c.obrig && !(c.id in lerCabecalho(linhas, t).mapa)).length;
    return falta('ads') === 0 && falta('pedidos') > 0 ? 'ads' : 'pedidos';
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
      const uf = norm(ls[0][mapa.uf]);
      pedidos.push({
        id, data: dt, status, taxa: partes.every((x) => x === null) ? null : r2(partes.reduce((a, x) => a + (x || 0), 0)),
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
    return linhas.slice(cab + 1).map((l = []) => ({ nome: String(l[mapa.nome] ?? '').trim(), gasto: g(l, 'gasto'), vendas: g(l, 'vendas'), cliques: g(l, 'cliques'), impressoes: g(l, 'impressoes') }))
      .filter((x) => x.nome && !/^total/i.test(x.nome) && (x.gasto || x.impressoes));
  }

  // ---------- custos, regras e taxas ----------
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
    const x = { taxa, imposto: pct(o.imposto), ads: pct(o.ads), afiliado: pct(o.afiliado), embalagem: o.embalagem || 0, custo: o.custo };
    const sobra = preco - Object.values(x).reduce((a, b) => a + b, 0);
    return { preco, ...Object.fromEntries(Object.entries(x).map(([k, v]) => [k, r2(v)])), sobra: r2(sobra), margem: preco > 0 ? r2((sobra / preco) * 100) : 0 };
  }
  // Menor preco que atinge a margem, respeitando cada faixa de taxa.
  function precoPara(margem, o) {
    let ini = 0.01;
    for (const f of o.faixas) {
      const livre = 1 - (f.pct + (o.imposto || 0) + (o.ads || 0) + (o.afiliado || 0) + margem) / 100;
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
  function analisar(pedidos, o) {
    const { de, ate, loja = '', config = {}, regras = [], custos = [], skus = {}, curvas = {}, taxas = {}, canais = {}, ads = [], despesas = [] } = o;
    const dias = nDias(de, ate), custoDe = custosEm(custos), regra = vigente(regras, ate) || {};
    const min = { A: regra.min_a, B: regra.min_b, C: regra.min_c };
    const T = { faturamento: 0, devolucoes: 0, pedidos: 0, kits: 0, pecas: 0, taxas: 0, cupons: 0, imposto: 0, custo: 0, embalagem: 0, cancelados: 0, devolvidos: 0, naoPagos: 0, semCusto: 0, taxaEstimada: 0 };
    const an = {}, pr = {}, ta = {}, uf = {}, ci = {}, di = {}, lo = {}, falta = {}, sem = Array(7).fill(0);
    const poe = (g, k, nome, l, r, cu) => {
      const x = (g[k] ||= { nome, vendas: 0, kits: 0, pecas: 0, sobra: 0, base: 0, custo: 0, kitsCusto: 0 });
      x.vendas += l.v; x.kits += l.q; x.pecas += l.q * l.n;
      if (r !== null) { x.sobra += r; x.base += l.v; x.custo += cu * l.q; x.kitsCusto += l.q; }
      return x;
    };
    const lugar = (g, k, nome, v) => { const x = (g[k] ||= { nome, pedidos: 0, vendas: 0 }); x.pedidos++; x.vendas += v; };
    const perdas = {};
    for (const p of pedidos) {
      if (p.data < de || p.data > ate || (loja && p.loja !== loja)) continue;
      const total = p.itens.reduce((a, l) => a + l.v, 0);
      if (p.status !== 'valido') {
        T[{ cancelado: 'cancelados', devolvido: 'devolvidos', nao_pago: 'naoPagos' }[p.status]]++;
        if (p.status === 'devolvido') T.devolucoes += total;
        for (const id of new Set(p.itens.map((l) => `${p.loja}:${chave(l.a)}`))) (perdas[id] ||= { cancelado: 0, devolvido: 0, nao_pago: 0 })[p.status]++;
        continue;
      }
      const rg = vigente(regras, p.data) || {}, faixas = taxas[canais[p.loja]];
      T.pedidos++;
      lugar(uf, p.uf || '?', p.uf || 'Não informado', total);
      if (p.cidade) lugar(ci, norm(p.cidade) + p.uf, p.cidade + (p.uf ? ', ' + p.uf : ''), total);
      sem[dia(p.data).getDay()] += total;
      for (const l of p.itens) {
        const parte = total > 0 ? l.v / total : 1 / p.itens.length, est = p.taxa === null || p.taxa === undefined;
        const taxa = est ? taxaEstimada(faixas, l.v / l.q) * l.q : p.taxa * parte;
        const cupom = (p.cupom || 0) * parte, imposto = (l.v * (rg.imposto || 0)) / 100, em = (rg.embalagem || 0) * parte;
        const cu = custoKit(l, p.data, custoDe, skus), sobra = cu === null ? null : l.v - taxa - cupom - imposto - em - cu * l.q;
        T.faturamento += l.v; T.kits += l.q; T.pecas += l.q * l.n; T.taxas += taxa; T.cupons += cupom; T.imposto += imposto; T.embalagem += em;
        if (est) T.taxaEstimada += l.v;
        if (cu === null) { T.semCusto += l.v; (falta[l.k || l.a + l.t] ||= { sku: l.k, nome: l.a, vendas: 0 }).vendas += l.v; } else T.custo += cu * l.q;
        const a = poe(an, `${p.loja}:${chave(l.a)}`, l.a, l, sobra, cu);
        a.loja = p.loja;
        poe((a.tams ||= {}), l.t, l.t, l, sobra, cu); poe(ta, l.t, l.t, l, sobra, cu); poe(lo, p.loja, p.loja, l, sobra, cu);
        const x = (di[p.data] ||= { data: p.data, vendas: 0, kits: 0 });
        x.vendas += l.v; x.kits += l.q;
        const ps = l.p ? l.p.split('+') : [];
        for (const q of ps) {
          const y = (pr[q] ||= { id: q, nome: (PRODUTOS.find((z) => z.id === q) || {}).nome || q, pecas: 0, vendas: 0, sobra: 0, base: 0, tams: {} });
          const n = (l.q * l.n) / ps.length;
          y.pecas += n; y.vendas += l.v / ps.length; y.tams[l.t] = (y.tams[l.t] || 0) + n;
          if (sobra !== null) { y.sobra += sobra / ps.length; y.base += l.v / ps.length; }
        }
      }
    }
    // Ads: proporcional aos dias do relatorio que caem no periodo.
    let gastoAds = 0, vendasAds = 0;
    for (const x of ads) {
      const f = loja && x.loja !== loja ? 0 : sobrepoe(de, ate, x.de, x.ate) / nDias(x.de, x.ate);
      gastoAds += x.gasto * f; vendasAds += (x.vendas || 0) * f;
      const a = x.nome && f ? an[`${x.loja}:${chave(x.nome)}`] : null;
      if (a) { a.ads = (a.ads || 0) + x.gasto * f; a.vendasAds = (a.vendasAds || 0) + (x.vendas || 0) * f; }
    }
    const cat = {};
    for (const x of despesas) if (!loja || x.loja === loja) { const v = despesaNoPeriodo(x, de, ate); if (v) cat[x.categoria] = (cat[x.categoria] || 0) + v; }
    const totalDesp = Object.values(cat).reduce((a, x) => a + x, 0);
    const margem = (x) => (x.base > 0 ? r2((x.sobra / x.base) * 100) : null);
    const fecha = (x) => ({ nome: x.nome, vendas: r2(x.vendas), kits: x.kits, pecas: r2(x.pecas), porDia: r2(x.kits / dias), porQuinzena: r2((x.kits / dias) * 15), porMes: r2((x.kits / dias) * 30), sobra: x.base > 0 ? r2(x.sobra) : null, sobraPorVenda: x.kitsCusto ? r2(x.sobra / x.kitsCusto) : null, custoKit: x.kitsCusto ? r2(x.custo / x.kitsCusto) : null, margem: margem(x), precoMedio: x.kits ? r2(x.vendas / x.kits) : 0 });
    let acum = 0;
    const anuncios = Object.entries(an).sort((a, b) => b[1].vendas - a[1].vendas).map(([id, x]) => {
      const antes = T.faturamento ? (acum / T.faturamento) * 100 : 0;
      acum += x.vendas;
      const curva = curvas[id] || (antes < (config.corte_a || 60) ? 'A' : antes < (config.corte_b || 90) ? 'B' : 'C');
      const tams = Object.values(x.tams).sort((a, b) => a.nome.localeCompare(b.nome)).map((t) => {
        const y = fecha(t), isca = y.nome === config.isca;
        const pmin = y.custoKit ? precoPara(isca ? 0 : min[curva] || 0, { custo: y.custoKit, faixas: taxas[canais[x.loja]] || [], imposto: regra.imposto, embalagem: regra.embalagem }) : null;
        return { ...y, isca, precoMinimo: pmin, abaixo: !isca && y.margem !== null && min[curva] > 0 && y.margem < min[curva] };
      });
      const pd = perdas[id] || {};
      return { id, loja: x.loja, ...fecha(x), participacao: T.faturamento ? r2((x.vendas / T.faturamento) * 100) : 0, curva, minima: min[curva] || null, ads: r2(x.ads || 0), roas: x.ads ? r2((x.vendasAds || 0) / x.ads) : null, cancelados: pd.cancelado || 0, devolvidos: pd.devolvido || 0, tams };
    });
    const lista = (g, n) => Object.values(g).sort((a, b) => b.vendas - a.vendas).slice(0, n).map((x) => ({ ...x, vendas: r2(x.vendas) }));
    const sobra = T.faturamento - T.taxas - T.cupons - T.imposto - T.embalagem - T.custo;
    return {
      de, ate, dias, loja: loja || 'todas',
      totais: { ...Object.fromEntries(Object.entries(T).map(([k, v]) => [k, r2(v)])), ticket: T.pedidos ? r2(T.faturamento / T.pedidos) : 0, porDia: r2(T.faturamento / dias), ads: r2(gastoAds), vendasAds: r2(vendasAds), roas: gastoAds ? r2(vendasAds / gastoAds) : null, tacos: gastoAds && T.faturamento ? r2((gastoAds / T.faturamento) * 100) : null, despesas: r2(totalDesp), sobraVendas: r2(sobra), lucro: r2(sobra - gastoAds - totalDesp) },
      anuncios,
      produtos: Object.values(pr).sort((a, b) => b.pecas - a.pecas).map((x) => ({ id: x.id, nome: x.nome, tams: x.tams, pecas: r2(x.pecas), vendas: r2(x.vendas), sobra: x.base > 0 ? r2(x.sobra) : null, margem: margem(x), porDia: r2(x.pecas / dias), porQuinzena: r2((x.pecas / dias) * 15), porMes: r2((x.pecas / dias) * 30) })),
      tamanhos: Object.values(ta).sort((a, b) => b.kits - a.kits).map(fecha),
      estados: lista(uf, 28), cidades: lista(ci, 15), semana: sem.map(r2),
      lojas: Object.values(lo).sort((a, b) => b.vendas - a.vendas).map(fecha),
      diario: Object.values(di).sort((a, b) => a.data.localeCompare(b.data)).map((x) => ({ ...x, vendas: r2(x.vendas) })),
      despesas: Object.fromEntries(Object.entries(cat).map(([k, v]) => [k, r2(v)])),
      semCusto: Object.values(falta).sort((a, b) => b.vendas - a.vendas).slice(0, 60),
    };
  }

  // DRE gerencial: uma coluna por periodo recebido de analisar().
  function dre(colunas) {
    const c = colunas.map(({ totais: t, despesas: d }) => {
      const v = Object.fromEntries(VARIAVEIS.map((k) => [k, d[k] || 0]));
      const f = Object.fromEntries(CATEGORIAS.filter((k) => !VARIAVEIS.includes(k)).map((k) => [k, d[k] || 0]));
      const bruta = t.faturamento + t.devolucoes, liquida = t.faturamento - t.cupons - t.imposto, bruto = liquida - t.custo;
      const contrib = bruto - t.taxas - t.embalagem - t.ads - Object.values(v).reduce((a, b) => a + b, 0);
      return { bruta, dev: t.devolucoes, cupons: t.cupons, imposto: t.imposto, liquida, custo: t.custo, bruto, taxas: t.taxas, emb: t.embalagem, ads: t.ads, v, contrib, f, res: contrib - Object.values(f).reduce((a, b) => a + b, 0) };
    });
    const L = (nome, pega, tipo = 'menos') => { const vs = c.map((x) => r2(pega(x))); return { nome, tipo, valores: vs, total: r2(vs.reduce((a, b) => a + b, 0)) }; };
    return [L('Receita bruta', (x) => x.bruta, 'soma'), L('Devoluções', (x) => x.dev), L('Cupons', (x) => x.cupons), L('Impostos sobre vendas', (x) => x.imposto), L('Receita líquida', (x) => x.liquida, 'total'), L('Custo das peças', (x) => x.custo), L('Lucro bruto', (x) => x.bruto, 'total'), L('Taxas dos marketplaces', (x) => x.taxas), L('Embalagem por pedido', (x) => x.emb), L('Ads', (x) => x.ads),
      ...VARIAVEIS.map((k) => L(k === 'Embalagem' ? 'Embalagem (compras avulsas)' : k, (x) => x.v[k])), L('Margem de contribuição', (x) => x.contrib, 'total'),
      ...Object.keys((c[0] || { f: {} }).f).map((k) => L(k, (x) => x.f[k])), L('Resultado', (x) => x.res, 'final')].filter((l) => l.tipo !== 'menos' || l.total);
  }

  const TEMAS = [
    ['Tamanho e medidas', /tamanho|\btam\b|medida|veste|serve|\banos?\b|\bmeses\b|grande|pequen|numeracao|forma/],
    ['Cor e estampa', /\bcor\b|\bcores\b|estampa|sortid|escolher|branc|pret|azul/],
    ['Prazo e entrega', /prazo|chega|entrega|envio|enviad|postad|rastre|demora|quando/],
    ['Tecido e qualidade', /tecido|algodao|qualidade|transparent|gross|\bfino\b|encolhe|desbota|material/],
    ['Troca e devolução', /troca|trocar|devol|reembols|defeito|rasgad|errad|faltand|faltou|veio/],
    ['Preço e desconto', /preco|desconto|cupom|frete|promocao|valor|atacado/],
    ['Kit e quantidade', /\bkit\b|quantas|pecas|\bvem\b|conjunto|unidade/],
    ['Estoque', /estoque|disponivel|repor|esgotad|\btem\b/],
  ];
  const tema = (t) => (TEMAS.find(([, re]) => re.test(norm(t))) || ['Outros'])[0];
  const limparTexto = (t) => String(t).replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '[e-mail]').replace(/\+?\d[\d\s().-]{7,}\d/g, '[número]').trim().slice(0, 300);

  // resumos: linhas de resumo_mensal { loja, mes, vendas }
  function meta(resumos, config) {
    const alvo = +config.meta, meses = MESES.map((nome, i) => { const mes = `${config.ano}-${dois(i + 1)}`; return { mes, nome, valor: r2(resumos.filter((r) => r.mes === mes).reduce((a, r) => a + +r.vendas, 0)) }; });
    const total = meses.reduce((a, x) => a + x.valor, 0), usados = meses.reduce((a, x, i) => (x.valor ? i + 1 : a), 0);
    return { ano: config.ano, alvo, meses, total: r2(total), media: usados ? r2(total / usados) : 0, usados, faltaPorMes: usados < 12 ? r2(Math.max(0, alvo * 12 - total) / (12 - usados)) : 0 };
  }

  const PK = { PRODUTOS, TAMANHOS, MESES, CATEGORIAS, CAMPOS, norm, num, data, chave, r2, iso, dia, somaDias, nDias, fimMes, mesesEntre, lerCabecalho, detectarTipo, lerSku, lerPedidos, lerAds, vigente, custosEm, taxaEstimada, simular, precoPara, despesaNoPeriodo, analisar, dre, tema, limparTexto, meta };
  raiz.PK = PK;
  if (typeof module !== 'undefined' && module.exports) module.exports = PK;
})(typeof globalThis !== 'undefined' ? globalThis : this);
