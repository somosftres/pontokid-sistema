// Telas do sistema pontokid. Calculos em logica.js, banco em banco.js.
{
  const P = globalThis.PK, B = globalThis.Banco;
  const $ = (s, e = document) => e.querySelector(s);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const rs = (n, c = 2) => (n === null || n === undefined ? '–' : Number(n).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: c, maximumFractionDigits: c }));
  const rs0 = (n) => rs(n, 0);
  const nu = (n, c = 0) => Number(n ?? 0).toLocaleString('pt-BR', { maximumFractionDigits: c });
  const pc = (n) => (n === null || n === undefined ? '–' : nu(n, 1) + '%');
  const dt = (s) => (s ? s.slice(0, 10).split('-').reverse().join('/') : '');
  const mesNome = (m) => `${P.MESES[+m.slice(5, 7) - 1]} ${m.slice(0, 4)}`;
  const cor = (x, f = rs) => (x === null || x === undefined ? '–' : `<span class="${x < 0 ? 'ruim' : 'bom'}">${f(x)}</span>`);
  const opts = (l, sel) => l.map(([v, t]) => `<option value="${esc(v)}"${String(v) === String(sel) ? ' selected' : ''}>${esc(t)}</option>`).join('');
  const tabela = (cab, linhas) => `<div class="scroll"><table><thead><tr>${cab.map((c, i) => `<th${i ? '' : ' class="name"'}>${c}</th>`).join('')}</tr></thead><tbody>${linhas.join('')}</tbody></table></div>`;
  const linha = (cs, cls = '') => `<tr${cls ? ` class="${cls}"` : ''}>${cs.map((c, i) => `<td${i ? '' : ' class="name"'}>${c}</td>`).join('')}</tr>`;
  const barras = (l, max, fmt, cls = '') => l.map(([n, v]) => `<div class="barra ${cls}"><span>${esc(n)}</span><i style="width:${Math.max(0, (v / (max || 1)) * 100)}%"></i><b>${fmt(v)}</b></div>`).join('');

  const ABAS = [['painel', 'Painel'], ['vendas', 'Vendas'], ['regioes', 'Regiões'], ['dre', 'DRE'], ['precos', 'Precificação'], ['custos', 'Custos e despesas'], ['estoque', 'Estoque'], ['duvidas', 'Dúvidas'], ['importar', 'Importar']];
  const TABELAS = { lojas: 'id', taxas: 'canal', produtos: 'id', config: 'id', regras: 'desde', custos: 'produto', skus: 'sku', anuncios: 'chave', importacoes: 'criado_em', ads: 'de', despesas: 'nome', estoque: 'produto', duvidas: 'data', precos: 'criado_em', resumo_mensal: 'mes' };
  const CANAIS = { shopee: 'Shopee', ml: 'Mercado Livre', tiktok: 'TikTok Shop' };
  const SEMPRE = '2020-01-01', hoje = () => P.iso(new Date());
  const S = Object.fromEntries(Object.keys(TABELAS).map((t) => [t, []]));
  const meses = new Map();
  const E = { aba: 'painel', loja: '', periodo: '30', de: '', ate: '', ano: '', aberto: '', busca: '', desde: SEMPRE, logado: false, pronto: false, preco: { canal: 'shopee', kit: { REG: 0, BAS: 3, LIN: 3, MOL: 0 }, tam: '02', margem: null, ads: 0, afiliado: 0, preco: 0 } };
  let arquivo = null;

  const nomeLoja = (id) => (S.lojas.find((l) => l.id === id) || { nome: 'Todas as lojas' }).nome;
  const lojasOpt = (sel, todas) => opts([...(todas ? [['', todas]] : []), ...S.lojas.map((l) => [l.id, l.nome])], sel);
  const conf = () => S.config[0] || { meta: 0, ano: +hoje().slice(0, 4), corte_a: 60, corte_b: 90, isca: '01' };
  const regra = (d = hoje()) => P.vigente(S.regras, d) || { imposto: 0, embalagem: 0, min_a: 0, min_b: 0, min_c: 0 };
  let relogio;
  const avisar = (t, ms = 4000) => { $('#aviso').textContent = t; clearTimeout(relogio); relogio = setTimeout(() => ($('#aviso').textContent = ''), ms); };
  const erro = (e) => { console.error(e); avisar(/row-level|JWT|permission/i.test(e?.message || '') ? 'Sua conta não tem acesso para salvar.' : 'Não consegui salvar. Verifique a internet e tente de novo.', 8000); };

  const ler = async (...ts) => { await Promise.all(ts.map(async (t) => (S[t] = await B.todos(t, TABELAS[t])))); };
  async function mudar(faz, tabelas, msg = 'Salvo') {
    try { await faz(); await ler(...tabelas); publicar(); avisar(msg); return true; } catch (e) { erro(e); return false; }
  }

  function limites() {
    const l = S.resumo_mensal.filter((x) => !E.loja || x.loja === E.loja);
    return { min: l.map((x) => x.de).sort()[0] || '', max: l.map((x) => x.ate).sort().pop() || '' };
  }
  function periodo() {
    const fim = limites().max || hoje();
    if (E.periodo === 'livre' && E.de && E.ate && E.de <= E.ate) return { de: E.de, ate: E.ate };
    if (/^\d{4}-\d\d$/.test(E.periodo)) return { de: `${E.periodo}-01`, ate: P.fimMes(E.periodo) };
    return { de: P.somaDias(fim, 1 - (Number(E.periodo) || 30)), ate: fim };
  }
  async function garantir(de, ate) {
    const tem = new Set(S.resumo_mensal.map((x) => x.mes));
    const falta = P.mesesEntre(de, ate).filter((m) => tem.has(m) && !meses.has(m));
    for (let i = 0; i < falta.length; i += 4) await Promise.all(falta.slice(i, i + 4).map(async (m) => meses.set(m, await B.rpc('pedidos_do_mes', { p_mes: `${m}-01` }))));
  }
  function calcular(de, ate, loja = E.loja) {
    return P.analisar(P.mesesEntre(de, ate).flatMap((m) => meses.get(m) || []), { de, ate, loja, config: conf(), regras: S.regras, custos: S.custos, skus: Object.fromEntries(S.skus.map((x) => [x.sku, x.custo])), curvas: Object.fromEntries(S.anuncios.filter((x) => x.curva).map((x) => [x.chave, x.curva])), taxas: Object.fromEntries(S.taxas.map((x) => [x.canal, x.faixas])), canais: Object.fromEntries(S.lojas.map((x) => [x.id, x.canal])), ads: S.ads, despesas: S.despesas });
  }
  // DRE: meses do ano com venda ou despesa, ate o mes atual.
  function mesesDre(ano, loja) {
    const lim = [hoje().slice(0, 7), ...S.resumo_mensal.map((x) => x.mes)].sort().pop();
    return P.mesesEntre(`${ano}-01-01`, `${ano}-12-31`).filter((m) => m <= lim && (S.resumo_mensal.some((x) => x.mes === m && (!loja || x.loja === loja)) || S.despesas.some((d) => (!loja || d.loja === loja) && P.despesaNoPeriodo(d, `${m}-01`, P.fimMes(m)) > 0)));
  }
  const montarDre = (ano, loja) => { const ms = mesesDre(ano, loja); return { meses: ms, linhas: P.dre(ms.map((m) => calcular(`${m}-01`, P.fimMes(m), loja))) }; };

  // Resultado pronto para os agentes consultarem no banco.
  let espera;
  function publicar() {
    clearTimeout(espera);
    espera = setTimeout(async () => {
      try {
        const max = S.resumo_mensal.map((x) => x.ate).sort().pop();
        if (!max) { for (const x of await B.todos('analises', 'id')) await B.apagar('analises', { id: x.id }); return; }
        const ano = max.slice(0, 4), linhas = [];
        await garantir(`${ano}-01-01`, max); await garantir(P.somaDias(max, -29), max);
        for (const n of [7, 15, 30]) linhas.push([`${n}d`, calcular(P.somaDias(max, 1 - n), max, '')]);
        const m = max.slice(0, 7); linhas.push([`mes-${m}`, calcular(`${m}-01`, P.fimMes(m), '')], [`dre-${ano}`, montarDre(ano, '')]);
        await B.gravar('analises', linhas.map(([id, dados]) => ({ id, dados, atualizado: new Date().toISOString() })));
      } catch (e) { console.error(e); }
    }, 2000);
  }

  // ---------- telas ----------
  function topo() {
    const lm = [...new Set(S.resumo_mensal.map((x) => x.mes))].sort().reverse(), a = E.aba;
    const anos = [...new Set([hoje().slice(0, 4), ...lm.map((m) => m.slice(0, 4)), ...S.despesas.map((d) => d.data.slice(0, 4))])].sort().reverse();
    E.ano ||= (lm[0] || hoje()).slice(0, 4);
    $('#filtros').innerHTML = !E.pronto ? '' : `${a === 'importar' ? '' : `<label>Loja<select id="f-loja">${lojasOpt(E.loja, 'Todas as lojas')}</select></label>`}
      ${a === 'dre' ? `<label>Ano<select id="f-ano">${opts(anos.map((x) => [x, x]), E.ano)}</select></label>` : a === 'importar' ? '' : `<label>Período<select id="f-per">${opts([['7', 'Últimos 7 dias'], ['15', 'Últimos 15 dias'], ['30', 'Últimos 30 dias'], ...lm.map((m) => [m, mesNome(m)]), ['livre', 'Escolher datas']], E.periodo)}</select></label>`}
      ${E.periodo === 'livre' && a !== 'dre' && a !== 'importar' ? `<label>De<input type="date" id="f-de" value="${esc(E.de)}"></label><label>Até<input type="date" id="f-ate" value="${esc(E.ate)}"></label>` : ''}<button class="leve" id="sair">Sair</button>`;
    $('#abas').innerHTML = E.pronto ? ABAS.map(([id, t]) => `<a href="#${id}"${a === id ? ' aria-current="page"' : ''}>${t}</a>`).join('') : '';
  }
  const vazio = () => '<div class="vazio"><h2>Nenhuma venda neste período</h2><p>Importe o relatório de pedidos do marketplace ou escolha outro período.</p><button class="forte" data-ir="importar">Importar relatório</button></div>';
  function alertas(r) {
    const t = r.totais, a = [];
    if (t.semCusto > 0) a.push(`${rs(t.semCusto)} em vendas estão sem custo cadastrado, e o lucro total aparece maior do que é. <a href="#custos">Completar custos</a>`);
    if (t.taxaEstimada > 0) a.push(`As taxas de ${rs(t.taxaEstimada)} em vendas são estimadas, porque o arquivo não trouxe os valores cobrados.`);
    if (!regra(r.ate).embalagem) a.push('O custo de embalagem por pedido está zerado. <a href="#custos">Preencher</a>');
    if (E.loja && S.despesas.some((d) => !d.loja)) a.push('Despesas gerais, sem loja definida, só entram em Todas as lojas.');
    return a.length ? `<div class="aviso">${a.join('<br>')}</div>` : '';
  }
  const TELAS = {
    painel() {
      const { de, ate } = periodo(), r = calcular(de, ate), t = r.totais, m = P.meta(S.resumo_mensal, conf()), n = r.dias;
      const ant = calcular(P.somaDias(de, -n), P.somaDias(de, -1)).totais, min = limites().min;
      const dif = ant.faturamento && min <= P.somaDias(de, -n) ? (t.faturamento / ant.faturamento - 1) * 100 : null;
      const teto = Math.max(m.alvo, ...m.meses.map((x) => x.valor));
      const metaH = `<section><h2>Meta de ${m.ano}: média de ${rs0(m.alvo)} por mês</h2><p class="sub">${m.usados ? `Média até agora: ${rs(m.media)}, somando as lojas e contando o mês em andamento. ${m.faltaPorMes ? `Para fechar o ano na meta, faltam ${rs(m.faltaPorMes)} por mês.` : 'Meta do ano garantida.'}` : `Ainda não há vendas de ${m.ano} importadas.`} Amarelo indica mês que bateu a meta.</p><div class="meses">${m.meses.map((x) => `<div class="${x.valor >= m.alvo ? 'bateu' : ''}" title="${x.nome}: ${rs(x.valor)}"><i style="height:${(x.valor / teto) * 110}px"></i>${x.nome}</div>`).join('')}</div></section>`;
      if (!t.pedidos) return vazio() + metaH;
      const mx = Math.max(...r.diario.map((x) => x.vendas)), mapa = new Map(r.diario.map((x) => [x.data, x.vendas])), todos = Array.from({ length: n }, (_, i) => P.somaDias(de, i));
      const passos = [['Faturamento', t.faturamento, 'topo'], ['Taxas do marketplace', t.taxas, 'menos'], ['Cupons', t.cupons, 'menos'], ['Imposto', t.imposto, 'menos'], ['Custo das peças', t.custo, 'menos'], ['Embalagem', t.embalagem, 'menos'], ['Ads', t.ads, 'menos'], ['Despesas', t.despesas, 'menos'], ['Lucro', t.lucro, 'fim']];
      const num = (b, s) => `<div><b>${b}</b><span>${s}</span></div>`, ms = Math.max(...r.semana);
      return `${alertas(r)}<section class="heroi"><div><p class="sub">Lucro de ${dt(de)} a ${dt(ate)}, ${esc(nomeLoja(E.loja))}</p><p class="grande ${t.lucro < 0 ? 'ruim' : ''}">${rs(t.lucro)}</p><p>${pc((t.lucro / t.faturamento) * 100)} do faturamento de ${rs(t.faturamento)}${dif === null ? '.' : `, que ${dif >= 0 ? 'subiu' : 'caiu'} ${pc(Math.abs(dif))} sobre o período anterior.`}</p></div>
        <div>${passos.filter((x) => x[1] || x[2] !== 'menos').map(([a, v, c]) => barras([[a, v]], t.faturamento, (x) => (c === 'menos' ? '−' : '') + rs0(x), c)).join('')}</div></section>
        <section class="nums">${num(nu(t.pedidos), 'pedidos')}${num(rs(t.ticket), 'por pedido')}${num(rs(t.porDia), 'vendidos por dia')}${num(nu(t.pecas), 'peças vendidas')}${num(t.roas === null ? '–' : nu(t.roas, 1), 'ROAS (vendas ÷ Ads)')}${num(pc(t.tacos), 'TACOS (Ads ÷ faturamento)')}${num(nu(t.cancelados), 'cancelados')}${num(nu(t.devolvidos), 'devolvidos')}</section>
        <section><h2>Vendas por dia</h2><div class="dias">${todos.map((d) => `<i title="${dt(d)}: ${rs(mapa.get(d) || 0)}" style="height:${((mapa.get(d) || 0) / mx) * 100}%"></i>`).join('')}</div><div class="eixo"><span>${dt(de)}</span><span>maior dia: ${rs(mx)}</span><span>${dt(ate)}</span></div></section>
        <div class="duas"><section><h2>Por loja</h2>${tabela(['Loja', 'Vendas', 'Sobra', 'Margem'], r.lojas.map((x) => linha([esc(nomeLoja(x.nome)), rs(x.vendas), cor(x.sobra), pc(x.margem)])))}<p class="sub">Antes de Ads e despesas.</p></section><section><h2>Por dia da semana</h2>${barras(['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'].map((d, i) => [d, r.semana[i]]), ms, rs0)}</section></div>${metaH}`;
    },
    vendas() {
      const { de, ate } = periodo(), r = calcular(de, ate);
      if (!r.totais.pedidos) return vazio();
      const top = r.anuncios.filter((x) => x.curva === 'A'), mt = Math.max(...r.tamanhos.map((x) => x.kits));
      return `${alertas(r)}<section><h2>${top.length === 1 ? '1 anúncio faz' : `${top.length} anúncios fazem`} ${pc(top.reduce((a, x) => a + x.participacao, 0))} das vendas</h2><p class="sub">Médias sobre ${r.dias} dias. A margem é antes de Ads e despesas. Toque em um anúncio para ver os tamanhos.</p>
        <div class="form"><label>Buscar anúncio<input id="busca" type="search" value="${esc(E.busca)}"></label><button data-baixar="vendas">Baixar planilha</button></div><div class="scroll"><table><thead><tr><th class="name">Anúncio</th>${['Curva', 'Kits', 'Por dia', 'Por quinzena', 'Por mês', 'Vendas', 'Preço médio', 'Sobra total', 'Sobra por venda', 'Margem', 'Mínima', 'Ads', 'Cancelados', 'Devolvidos'].map((x) => `<th>${x}</th>`).join('')}</tr></thead><tbody id="tab-an">${linhasAnuncios(r)}</tbody></table></div></section>
        <div class="duas"><section><h2>Tamanho que mais vende: ${esc(r.tamanhos[0].nome === '?' ? 'não identificado' : r.tamanhos[0].nome)}</h2><p class="sub">Kits vendidos por tamanho</p>${barras(r.tamanhos.map((x) => [x.nome === '?' ? 'Não identificado' : 'Tamanho ' + x.nome, x.kits]), mt, nu)}</section>
        <section><h2>Peças vendidas por produto</h2>${tabela(['Produto', 'Peças', 'Por dia', 'Por quinzena', 'Por mês', 'Vendas', 'Sobra', 'Margem'], r.produtos.map((x) => linha([esc(x.nome), nu(x.pecas), nu(x.porDia, 1), nu(x.porQuinzena), nu(x.porMes), rs(x.vendas), cor(x.sobra), pc(x.margem)])))}<p class="sub">Kit misto divide peças, vendas e sobra por igual entre os produtos.</p></section></div>`;
    },
    regioes() {
      const { de, ate } = periodo(), r = calcular(de, ate), s = r.estados.filter((x) => x.nome !== 'Não informado');
      if (!r.totais.pedidos) return vazio();
      if (!s.length) return '<div class="vazio"><h2>Sem estado nos dados</h2><p>O arquivo não trouxe o estado do comprador. Na importação, ligue o campo "Estado do comprador" à coluna certa.</p></div>';
      return `<section><h2>${esc(s[0].nome)} concentra ${pc((s[0].vendas / r.totais.faturamento) * 100)} das vendas</h2><p class="sub">${dt(de)} a ${dt(ate)}</p><div class="duas"><div><h3>Estados</h3>${barras(r.estados.map((x) => [x.nome, x.vendas]), r.estados[0].vendas, rs0)}</div><div><h3>Cidades com mais vendas</h3>${tabela(['Cidade', 'Pedidos', 'Vendas'], r.cidades.map((x) => linha([esc(x.nome), nu(x.pedidos), rs(x.vendas)])))}</div></div></section>`;
    },
    dre() {
      const d = montarDre(E.ano, E.loja);
      if (!d.meses.length) return `<div class="vazio"><h2>Sem dados em ${esc(E.ano)}</h2><p>Importe os pedidos ou cadastre despesas para montar a DRE.</p><button class="forte" data-ir="importar">Importar relatório</button></div>`;
      const base = d.linhas[0].total, f = d.linhas.at(-1), i = f.valores.indexOf(Math.max(...f.valores));
      return `<section><h2>Resultado de ${esc(E.ano)}: ${rs(f.total)}</h2><p>${d.meses.length > 1 ? `Melhor mês: ${mesNome(d.meses[i])}, com ${rs(f.valores[i])}. ` : ''}${esc(nomeLoja(E.loja))}${E.loja ? '. Despesas gerais, sem loja definida, não entram nesta visão.' : ''}</p><div class="form"><button data-baixar="dre">Baixar planilha</button></div>
        <div class="scroll"><table><thead><tr><th class="name">DRE gerencial</th>${d.meses.map((m) => `<th>${mesNome(m)}</th>`).join('')}<th>Total</th><th>% da receita</th></tr></thead><tbody>${d.linhas.map((l) => { const v = (x) => (l.tipo === 'menos' ? (x ? '−' + rs(x) : '–') : x < 0 ? `<span class="ruim">${rs(x)}</span>` : rs(x)); return linha([esc(l.nome), ...l.valores.map(v), v(l.total), base ? pc((l.total / base) * 100) : '–'], l.tipo === 'menos' ? '' : l.tipo === 'final' ? 'final' : 'total'); }).join('')}</tbody></table></div>
        <p class="sub">A venda entra no mês em que o pedido foi feito, e a despesa no mês da data informada. É uma visão gerencial; não substitui a contabilidade.</p></section>`;
    },
    precos() {
      const { de, ate } = periodo(), r = calcular(de, ate), x = E.preco, rg = regra(), abaixo = r.anuncios.flatMap((a) => a.tams.filter((t) => t.abaixo).map((t) => ({ ...t, anuncio: a.nome, loja: a.loja, minima: a.minima })));
      x.margem ??= rg.min_a;
      const campo = (id, t, v) => `<label>${t}<input data-sim="${id}" inputmode="decimal" value="${esc(v ? nu(v, 2) : '')}"></label>`;
      return `<section><h2>Calcular preço de um kit</h2><p>Monte o kit e veja o menor preço que atinge a margem, já com taxas, imposto de ${pc(rg.imposto)} e embalagem de ${rs(rg.embalagem)}.</p>
        <div class="form">${P.PRODUTOS.map((p) => campo('kit.' + p.id, `${p.nome} (peças)`, x.kit[p.id])).join('')}<label>Tamanho<select data-sim="tam">${opts(P.TAMANHOS.map((t) => [t, t]), x.tam)}</select></label><label>Onde vai vender<select data-sim="canal">${opts(Object.entries(CANAIS), x.canal)}</select></label>${campo('margem', 'Margem desejada (%)', x.margem)}${campo('ads', 'Ads (% do preço)', x.ads)}${campo('afiliado', 'Afiliado (% do preço)', x.afiliado)}${campo('preco', 'Testar um preço (R$)', x.preco)}</div><div id="sim">${simulacao()}</div></section>
        ${S.precos.length ? `<section><h2>Preços salvos</h2>${tabela(['Kit', 'Canal', 'Tamanho', 'Preço', 'Sobra', 'Margem', 'Data', ''], [...S.precos].reverse().map((p) => linha([esc(p.nome), esc(CANAIS[p.canal]), esc(p.tamanho), rs(p.preco), cor(p.sobra), pc(p.margem), dt(p.criado_em), `<button class="leve" data-apaga="precos/${esc(p.id)}">Apagar</button>`])))}</section>` : ''}
        <section><h2>${abaixo.length ? `${abaixo.length} ${abaixo.length === 1 ? 'variação' : 'variações'} abaixo da margem mínima` : 'Variações abaixo da margem mínima'}</h2>${abaixo.length ? `<p class="sub">Vendas de ${dt(de)} a ${dt(ate)}, antes de Ads. O tamanho isca fica de fora.</p>${tabela(['Anúncio', 'Loja', 'Tamanho', 'Kits', 'Preço médio', 'Margem', 'Mínima', 'Preço para a mínima'], abaixo.slice(0, 100).map((t) => linha([esc(t.anuncio), esc(nomeLoja(t.loja)), esc(t.nome), nu(t.kits), rs(t.precoMedio), `<span class="ruim">${pc(t.margem)}</span>`, pc(t.minima), rs(t.precoMinimo)])))}` : `<p>${r.totais.pedidos ? 'Nenhuma no período.' : 'Importe vendas para comparar os preços praticados.'}</p>`}</section>`;
    },
    custos() {
      const c = conf(), dRef = E.desde === SEMPRE ? SEMPRE : E.desde, g = regra(dRef), { de, ate } = periodo(), sem = calcular(de, ate).semCusto;
      const val = (p, t) => { const x = P.vigente(S.custos.filter((k) => k.produto === p && k.tamanho === t), dRef); return x ? nu(x.valor, 2) : ''; };
      const campo = (k, t, v) => `<label>${t}<input data-regra="${k}" inputmode="decimal" value="${esc(nu(v, 2))}"></label>`, cc = (k, t, v) => `<label>${t}<input data-conf="${k}" inputmode="decimal" value="${esc(v)}"></label>`;
      const hist = [...S.custos.filter((x) => x.desde !== SEMPRE).map((x) => ({ d: x.desde, t: `${(P.PRODUTOS.find((p) => p.id === x.produto) || {}).nome}${x.tamanho ? ' tamanho ' + x.tamanho : ''}: ${rs(x.valor)}`, k: `custos/${x.produto}/${x.tamanho}/${x.desde}` })), ...S.regras.filter((x) => x.desde !== SEMPRE).map((x) => ({ d: x.desde, t: `Imposto ${pc(x.imposto)}, embalagem ${rs(x.embalagem)}`, k: `regras/${x.desde}` }))].sort((a, b) => b.d.localeCompare(a.d));
      return `<section><h2>Custos e impostos</h2><p>Quando um custo mudar, escolha a data da mudança antes de digitar. As vendas anteriores continuam com o custo antigo. Cada campo salva ao sair.</p>
        <div class="form"><label>Os valores abaixo valem<select id="c-modo">${opts([['sempre', 'Desde sempre'], ['data', 'A partir de uma data']], E.desde === SEMPRE ? 'sempre' : 'data')}</select></label>${E.desde === SEMPRE ? '' : `<label>A partir de<input type="date" id="c-desde" value="${esc(E.desde)}"></label>`}</div>
        <div class="scroll"><table><thead><tr><th class="name">Custo por peça</th><th>Geral</th>${P.TAMANHOS.map((t) => `<th>Tam. ${t}</th>`).join('')}</tr></thead><tbody>${P.PRODUTOS.map((p) => linha([p.nome, ...['', ...P.TAMANHOS].map((t) => `<input aria-label="${p.nome} ${t || 'geral'}" data-custo="${p.id}" data-tam="${t}" inputmode="decimal" value="${val(p.id, t)}">`)])).join('')}</tbody></table></div><p class="sub">Tamanho em branco usa o custo geral.</p>
        <div class="form">${campo('imposto', 'Imposto (%)', g.imposto)}${campo('embalagem', 'Embalagem por pedido (R$)', g.embalagem)}${campo('min_a', 'Margem mínima A (%)', g.min_a)}${campo('min_b', 'Margem mínima B (%)', g.min_b)}${campo('min_c', 'Margem mínima C (%)', g.min_c)}</div>
        ${hist.length ? `<details><summary>Mudanças registradas (${hist.length})</summary>${tabela(['Mudança', 'A partir de', ''], hist.map((h) => linha([esc(h.t), dt(h.d), `<button class="leve" data-apaga="${esc(h.k)}">Apagar</button>`])))}</details>` : ''}</section>
        <section><h2>Despesas</h2><p>Funcionários, aluguel, sistemas, afiliados e o que mais sair do caixa. Tudo aqui entra na DRE. Não repita Ads nem a embalagem já cobrada por pedido.</p>
        <form id="form-desp" class="form"><label>Nome<input id="x-nome" required maxlength="80"></label><label>Categoria<select id="x-cat">${opts(P.CATEGORIAS.map((k) => [k, k]))}</select></label><label>Valor (R$)<input id="x-valor" inputmode="decimal" required></label><label>Repete?<select id="x-tipo">${opts([['mensal', 'Todo mês'], ['unica', 'Uma vez']])}</select></label><label>Data ou início<input type="date" id="x-data" value="${hoje()}" required></label><label>Loja<select id="x-loja">${lojasOpt('', 'Geral, todas')}</select></label><button class="forte">Adicionar despesa</button></form>
        ${S.despesas.length ? tabela(['Despesa', 'Categoria', 'Valor', 'Quando', 'Loja', ''], S.despesas.map((x) => linha([esc(x.nome), esc(x.categoria), rs(x.valor), x.tipo === 'unica' ? dt(x.data) : `mensal, desde ${mesNome(x.data)}${x.ate ? ` até ${mesNome(x.ate)}` : ''}`, x.loja ? esc(nomeLoja(x.loja)) : 'Geral', `${x.tipo === 'mensal' && !x.ate ? `<button class="leve" data-encerra="${esc(x.id)}">Encerrar</button>` : ''}<button class="leve" data-apaga="despesas/${esc(x.id)}">Apagar</button>`]))) : '<p class="sub">Nenhuma despesa cadastrada.</p>'}</section>
        <section><h2>Gasto com Ads</h2><p>Preencha à mão ou importe o relatório de Ads. Não faça os dois para o mesmo período.</p><form id="form-ads" class="form"><label>Loja<select id="a-loja">${lojasOpt(E.loja || 'shopee1')}</select></label><label>De<input type="date" id="a-de" required></label><label>Até<input type="date" id="a-ate" required></label><label>Gasto (R$)<input id="a-gasto" inputmode="decimal" required></label><label>Vendas geradas (R$)<input id="a-vendas" inputmode="decimal"></label><button class="forte">Adicionar gasto</button></form>
        ${S.ads.length ? `<details><summary>${nu(S.ads.length)} lançamentos de Ads</summary>${tabela(['Anúncio', 'Período', 'Gasto', 'Loja', ''], [...S.ads].reverse().slice(0, 100).map((x) => linha([esc(x.nome || 'Loja inteira'), `${dt(x.de)} a ${dt(x.ate)}`, rs(x.gasto), esc(nomeLoja(x.loja)), `<button class="leve" data-apaga="ads/${esc(x.id)}">Apagar</button>`])))}</details>` : ''}</section>
        ${sem.length ? `<section><h2>Variações sem custo</h2><p>Não reconheci estes SKUs no período. Informe o custo total do kit.</p>${tabela(['Anúncio', 'SKU', 'Vendas', 'Custo do kit'], sem.map((x) => linha([esc(x.nome), esc(x.sku || 'sem SKU'), rs(x.vendas), x.sku ? `<input aria-label="Custo de ${esc(x.sku)}" data-sku="${esc(x.sku)}" inputmode="decimal">` : 'Cadastre um SKU na loja'])))}</section>` : ''}
        <section><h2>Taxas dos marketplaces</h2><p>Usadas na precificação e quando o relatório não traz a taxa cobrada. Vieram de guias de terceiros de dezembro de 2026: confira com a sua conta. No Mercado Livre, a taxa fixa considera anúncio Clássico e pacote de até 1 kg.</p>${S.taxas.map((x) => `<details><summary>${esc(CANAIS[x.canal])}</summary>${tabela(['Preço', 'Percentual (%)', 'Fixo (R$)'], x.faixas.map((f, i) => linha([`${i ? `de ${rs(x.faixas[i - 1].ate)} ` : ''}${f.ate === null ? 'em diante' : `até ${rs(f.ate - 0.01)}`}`, ...['pct', 'fixo'].map((k) => `<input aria-label="${CANAIS[x.canal]} faixa ${i + 1} ${k}" data-taxa="${x.canal}/${i}/${k}" inputmode="decimal" value="${nu(f[k], 2)}">`)])))}</details>`).join('')}</section>
        <section><h2>Metas e curva</h2><div class="form">${cc('meta', 'Meta média por mês (R$)', nu(c.meta))}${cc('ano', 'Ano da meta', c.ano)}${cc('corte_a', 'Curva A até (% das vendas)', c.corte_a)}${cc('corte_b', 'Curva B até (% das vendas)', c.corte_b)}${cc('isca', 'Tamanho isca', c.isca)}</div></section>`;
    },
    estoque() {
      const { de, ate } = periodo(), r = calcular(de, ate), v = Object.fromEntries(r.produtos.map((x) => [x.id, x.tams]));
      return `<section><h2>Estoque por peça e tamanho</h2><p>Informe as peças que você tem. Abaixo de cada campo aparece para quantos dias dura, no ritmo de ${dt(de)} a ${dt(ate)}.</p><div class="scroll"><table><thead><tr><th class="name">Produto</th>${P.TAMANHOS.map((t) => `<th>Tam. ${t}</th>`).join('')}</tr></thead><tbody>${P.PRODUTOS.map((p) => linha([p.nome, ...P.TAMANHOS.map((t) => { const e = S.estoque.find((x) => x.produto === p.id && x.tamanho === t), pd = (v[p.id]?.[t] || 0) / r.dias, d = e && pd ? Math.floor(e.qtd / pd) : null; return `<input aria-label="Estoque de ${p.nome} tamanho ${t}" data-est="${p.id}" data-tam="${t}" inputmode="numeric" value="${e ? e.qtd : ''}"><span class="sub ${d !== null && d < 15 ? 'ruim' : ''}">${d === null ? '–' : `${nu(d)} dias`}</span>`; })])).join('')}</tbody></table></div><p class="sub">Vermelho: menos de 15 dias. O estoque não baixa sozinho com as vendas; atualize a cada contagem.</p></section>`;
    },
    duvidas() {
      const { de, ate } = periodo(), l = S.duvidas.filter((d) => d.data >= de && d.data <= ate && (!E.loja || d.loja === E.loja)).reverse(), c = {};
      for (const d of l) c[d.tema] = (c[d.tema] || 0) + 1;
      const o = Object.entries(c).sort((a, b) => b[1] - a[1]);
      return `<section><h2>${o.length ? `Principal dúvida: ${esc(o[0][0].toLowerCase())}` : 'Dúvidas dos clientes'}</h2><p>Cole as perguntas do chat, uma por linha. O sistema separa por tema e remove telefones, documentos e e-mails.</p><form id="form-duv" class="form"><label>Loja<select id="d-loja">${lojasOpt(E.loja || 'shopee1')}</select></label><label>Data<input type="date" id="d-data" value="${hoje()}" required></label><label class="larga">Perguntas<textarea id="d-txt" rows="6" required></textarea></label><button class="forte">Salvar perguntas</button></form></section>
        ${o.length ? `<div class="duas"><section><h3>Por tema</h3>${barras(o, o[0][1], nu)}</section><section><h3>Perguntas recentes</h3>${tabela(['Pergunta', 'Tema', 'Data', ''], l.slice(0, 40).map((x) => linha([esc(x.texto), esc(x.tema), dt(x.data), `<button class="leve" data-apaga="duvidas/${esc(x.id)}">Apagar</button>`])))}</section></div>` : `<p class="sub">Nenhuma pergunta salva de ${dt(de)} a ${dt(ate)}.</p>`}`;
    },
    importar() {
      const ms = [...new Set(S.resumo_mensal.map((x) => x.mes))].sort().reverse();
      return `<section><h2>Importar relatório</h2><p>Exporte os pedidos do marketplace em Excel ou CSV e escolha o arquivo aqui. Pode ser uma semana, uma quinzena ou um mês. Pedido repetido é atualizado, não somado.</p><div class="form"><label>Loja<select id="i-loja">${lojasOpt(E.loja || 'shopee1')}</select></label><label>Arquivo<input type="file" id="i-arq" accept=".xlsx,.xls,.csv"></label></div><p class="sub">Nome, CPF, telefone e endereço dos compradores não são gravados. Ficam só o número do pedido, a cidade e o estado.</p><div id="i-previa"></div></section>
        ${ms.length ? `<section><h2>O que já está no sistema</h2>${tabela(['Mês', ...S.lojas.map((l) => esc(l.nome))], ms.map((m) => linha([mesNome(m), ...S.lojas.map((l) => { const x = S.resumo_mensal.find((y) => y.mes === m && y.loja === l.id); return x ? `${rs0(x.vendas)}<br><span class="sub">${nu(x.pedidos)} pedidos, dia ${+x.de.slice(8)} a ${+x.ate.slice(8)}</span>` : '–'; })])))}</section>` : ''}
        <section><h2>Arquivos importados</h2>${S.importacoes.length ? `<p class="sub">Apagar remove os pedidos que vieram por último daquele arquivo.</p>${tabela(['Arquivo', 'Loja', 'Tipo', 'Período', 'Registros', ''], [...S.importacoes].reverse().map((x) => linha([esc(x.arquivo), esc(nomeLoja(x.loja)), x.tipo === 'ads' ? 'Ads' : 'Pedidos', `${dt(x.de)} a ${dt(x.ate)}`, nu(x.registros), `<button class="leve" data-apaga="importacoes/${esc(x.id)}">Apagar dados</button>`])))}` : '<p class="sub">Nenhum arquivo importado ainda.</p>'}</section>`;
    },
  };
  function linhasAnuncios(r) {
    const q = P.norm(E.busca);
    return r.anuncios.filter((x) => !q || P.norm(x.nome).includes(q)).map((x) => {
      const n = (y) => [nu(y.kits), nu(y.porDia, 1), nu(y.porQuinzena, 1), nu(y.porMes), rs(y.vendas), rs(y.precoMedio), cor(y.sobra), cor(y.sobraPorVenda)], m = (v, ruim) => (ruim ? `<span class="ruim">${pc(v)}</span>` : pc(v));
      return linha([`<button class="leve" style="text-align:left" data-abre="${esc(x.id)}" aria-expanded="${E.aberto === x.id}">${esc(x.nome)}</button>${E.loja ? '' : `<br><span class="sub">${esc(nomeLoja(x.loja))}</span>`}`, `<span class="selo ${x.curva}">${x.curva}</span>`, ...n(x), m(x.margem, x.margem !== null && x.minima && x.margem < x.minima), pc(x.minima), x.ads ? rs(x.ads) : '–', nu(x.cancelados), nu(x.devolvidos)]) +
        (E.aberto === x.id ? x.tams.map((t) => linha([`Tamanho ${esc(t.nome)}${t.isca ? ' (isca)' : ''}`, '', ...n(t), m(t.margem, t.abaixo), '', '', '', ''])).join('') + `<tr><td class="name" colspan="15"><label>Curva deste anúncio<select data-curva="${esc(x.id)}" style="max-width:260px">${opts([['', 'Automática'], ['A', 'A'], ['B', 'B'], ['C', 'C']], S.anuncios.find((y) => y.chave === x.id)?.curva || '')}</select></label></td></tr>` : '');
    }).join('') || '<tr><td class="name" colspan="15">Nenhum anúncio com esse nome.</td></tr>';
  }

  // ---------- precificacao ----------
  function simulacao() {
    const x = E.preco, rg = regra(), custoDe = P.custosEm(S.custos), pecas = Object.entries(x.kit).filter(([, n]) => n > 0);
    if (!pecas.length) return '<p>Informe quantas peças tem o kit.</p>';
    const custo = (t) => pecas.reduce((a, [p, n]) => a + custoDe(p, t, hoje()) * n, 0);
    if (pecas.some(([p]) => !custoDe(p, x.tam, hoje()))) return '<p class="ruim">Falta o custo de uma das peças em Custos e despesas.</p>';
    const o = (canal, t) => ({ custo: custo(t), faixas: (S.taxas.find((f) => f.canal === canal) || {}).faixas || [], imposto: rg.imposto, embalagem: rg.embalagem, ads: x.ads, afiliado: x.afiliado });
    const min = P.precoPara(x.margem, o(x.canal, x.tam)), p = x.preco || min;
    const mostrado = p ? P.simular(p, o(x.canal, x.tam)) : null;
    E.simulado = mostrado;
    return `<div class="heroi"><div><p class="sub">Menor preço para ${pc(x.margem)} de margem, ${CANAIS[x.canal]}, tamanho ${x.tam}</p><p class="grande">${min ? rs(min) : 'Não atinge'}</p>${min ? '' : '<p>As taxas e percentuais não deixam espaço para essa margem.</p>'}${mostrado ? '<button class="forte" id="salva-preco">Salvar este preço</button>' : ''}</div>
      ${mostrado ? `<div><h3>Vendendo por ${rs(p)}</h3>${[['Custo das peças', mostrado.custo], ['Taxa do marketplace', mostrado.taxa], ['Imposto', mostrado.imposto], ['Embalagem', mostrado.embalagem], ['Ads', mostrado.ads], ['Afiliado', mostrado.afiliado]].filter((y) => y[1]).map((y) => barras([y], p, (v) => '−' + rs(v), 'menos')).join('')}${barras([['Sobra', mostrado.sobra]], p, (v) => `${rs(v)} (${pc(mostrado.margem)})`, 'fim')}</div>` : ''}</div>
      <div class="duas" style="margin-top:28px"><div><h3>O mesmo kit em cada canal</h3>${tabela(['Canal', 'Preço mínimo', 'Sobra'], Object.keys(CANAIS).map((c) => { const m = P.precoPara(x.margem, o(c, x.tam)); return linha([CANAIS[c], m ? rs(m) : 'Não atinge', m ? cor(P.simular(m, o(c, x.tam)).sobra) : '–']); }))}</div>
      <div><h3>Por tamanho</h3>${tabela(['Tamanho', 'Custo', 'Preço mínimo', p ? `Margem a ${rs(p)}` : 'Margem'], P.TAMANHOS.map((t) => { const isca = t === conf().isca, m = P.precoPara(isca ? 0 : x.margem, o(x.canal, t)), s = p ? P.simular(p, o(x.canal, t)) : null; return linha([t + (isca ? ' (isca, margem zero)' : ''), rs(custo(t)), m ? rs(m) : 'Não atinge', s ? cor(s.margem, pc) : '–']); }))}</div></div>`;
  }

  // ---------- planilhas ----------
  const csv = (nome, ls) => {
    const cel = (v) => { const s = typeof v === 'number' ? String(v).replace('.', ',') : String(v ?? '').replace(/^[=+@-]/, "'$&"); return `"${s.replace(/"/g, '""')}"`; };
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + ls.map((l) => l.map(cel).join(';')).join('\r\n')], { type: 'text/csv' })); a.download = nome; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  };
  function baixar(q) {
    if (q === 'dre') { const d = montarDre(E.ano, E.loja); return csv(`dre-${E.ano}.csv`, [['DRE gerencial', ...d.meses.map(mesNome), 'Total'], ...d.linhas.map((l) => [l.nome, ...[...l.valores, l.total].map((v) => (l.tipo === 'menos' && v ? -v : v))])]); }
    const { de, ate } = periodo(), r = calcular(de, ate);
    csv(`vendas-${de}-a-${ate}.csv`, [['Anúncio', 'Loja', 'Curva', 'Tamanho', 'Kits', 'Vendas', 'Preço médio', 'Sobra', 'Sobra por venda', 'Margem %'], ...r.anuncios.flatMap((x) => x.tams.map((t) => [x.nome, nomeLoja(x.loja), x.curva, t.nome, t.kits, t.vendas, t.precoMedio, t.sobra, t.sobraPorVenda, t.margem]))]);
  }

  // ---------- importacao ----------
  const carregarXlsx = () => (globalThis.XLSX ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js'; s.onload = ok; s.onerror = () => no(new Error('leitor')); document.head.append(s); }));
  async function abrirArquivo(f) {
    $('#i-previa').innerHTML = '<p>Lendo o arquivo…</p>';
    try {
      await carregarXlsx();
      const buf = await f.arrayBuffer();
      let wb, melhor = null;
      if (/\.csv$/i.test(f.name)) {
        let t; try { t = new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch { t = new TextDecoder('windows-1252').decode(buf); }
        wb = XLSX.read(t, { type: 'string', raw: true });
      } else wb = XLSX.read(buf, { type: 'array' });
      for (const n of wb.SheetNames) {
        const linhas = XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, raw: true, defval: '' }), tipo = P.detectarTipo(linhas), h = P.lerCabecalho(linhas, tipo);
        if (!melhor || h.pontos > melhor.h.pontos) melhor = { linhas, tipo, h };
      }
      if (!melhor || melhor.linhas.length < 2) throw new Error('vazio');
      arquivo = { nome: f.name, ...melhor };
      previa();
    } catch (e) {
      const m = String(e?.message);
      $('#i-previa').innerHTML = `<div class="aviso">${/password|encrypt/i.test(m) ? 'O arquivo tem senha. Abra no Excel, salve uma cópia sem senha e tente de novo.' : m === 'vazio' ? 'O arquivo não tem linhas de dados.' : m === 'leitor' ? 'Não consegui carregar o leitor de planilhas. Verifique a internet.' : 'Não consegui ler este arquivo. Exporte de novo em Excel ou CSV.'}</div>`;
    }
  }
  function previa() {
    const { linhas, tipo, h } = arquivo, campos = P.CAMPOS[tipo], falta = campos.filter((c) => c.obrig && h.mapa[c.id] === undefined);
    let res = '', ok = !falta.length;
    if (ok && tipo === 'pedidos') {
      const r = (arquivo.r = P.lerPedidos(linhas, h.linha, h.mapa)), v = r.pedidos.filter((p) => p.status === 'valido');
      ok = r.pedidos.length > 0;
      res = ok ? `<div class="aviso"><b>${nu(r.pedidos.length)} pedidos de ${dt(r.de)} a ${dt(r.ate)}</b><br>${nu(v.length)} válidos, somando ${rs(v.reduce((a, p) => a + p.itens.reduce((s, i) => s + i.v, 0), 0))}. Confira se bate com o marketplace antes de importar.${r.semData ? `<br>${nu(r.semData)} pedidos sem data legível ficam de fora.` : ''}</div>` : '<div class="aviso">Nenhum pedido legível. Confira as colunas de número e data.</div>';
    } else if (ok) {
      const l = (arquivo.r = P.lerAds(linhas, h.linha, h.mapa)); ok = l.length > 0;
      res = `<div class="aviso"><b>${nu(l.length)} anúncios, ${rs(l.reduce((s, x) => s + x.gasto, 0))} de gasto</b></div><div class="form"><label>Relatório de<input type="date" id="i-de"></label><label>até<input type="date" id="i-ate"></label></div>`;
    }
    $('#i-previa').innerHTML = `<div class="form"><label>Tipo de relatório<select id="i-tipo">${opts([['pedidos', 'Pedidos'], ['ads', 'Ads']], tipo)}</select></label></div>${falta.length ? `<div class="aviso ruim">Escolha a coluna de: ${falta.map((c) => c.nome.toLowerCase()).join(', ')}.</div>` : res}<details${falta.length ? ' open' : ''}><summary>Conferir colunas</summary><div class="form">${campos.map((c) => `<label>${c.nome}${c.obrig ? ' *' : ''}<select data-col="${c.id}">${opts([['', 'Não tem'], ...h.cab.map((x, i) => [i, x || `Coluna ${i + 1}`])], h.mapa[c.id] ?? '')}</select></label>`).join('')}</div></details><button class="forte" id="i-ok"${ok ? '' : ' disabled'}>Importar</button> <span id="i-prog"></span>`;
  }
  async function importar() {
    const a = arquivo, loja = $('#i-loja').value, ped = a.tipo === 'pedidos', de = ped ? a.r.de : $('#i-de').value, ate = ped ? a.r.ate : $('#i-ate').value, lista = ped ? a.r.pedidos : a.r;
    if (!de || !ate || de > ate) return avisar('Informe o período do relatório.');
    if (!ped && S.ads.some((x) => x.loja === loja && x.de <= ate && x.ate >= de) && !confirma($('#i-ok'), 'Já há Ads neste período. Somar mesmo assim?')) return;
    $('#i-ok').disabled = true;
    try {
      const [imp] = await B.gravar('importacoes', [{ arquivo: a.nome.slice(0, 120), loja, tipo: a.tipo, de, ate, registros: lista.length }]);
      for (let i = 0; i < lista.length; i += 300) {
        $('#i-prog').innerHTML = `<progress max="${lista.length}" value="${i}"></progress> ${nu(i)} de ${nu(lista.length)}`;
        const lote = lista.slice(i, i + 300);
        await (ped ? B.rpc('importar_pedidos', { p_loja: loja, p_importacao: imp.id, p_pedidos: lote }) : B.gravar('ads', lote.map((x) => ({ ...x, loja, de, ate, importacao: imp.id }))));
      }
      meses.clear(); await ler('importacoes', 'ads', 'resumo_mensal'); publicar();
      avisar(`${nu(lista.length)} registros importados`);
      E.loja = ''; if (E.periodo === 'livre') E.periodo = '30';
      location.hash = 'painel';
    } catch (e) { erro(e); $('#i-ok').disabled = false; $('#i-prog').textContent = ped ? 'A importação parou no meio. Importe de novo: nada será duplicado.' : 'A importação parou no meio. Apague este arquivo na lista antes de importar de novo.'; meses.clear(); ler('importacoes', 'ads', 'resumo_mensal').catch(console.error); }
  }

  // ---------- login ----------
  function porta(modo = 'entrar', msg = '') {
    E.pronto = false; topo();
    const T = { entrar: ['Entrar', 'Entrar'], criar: ['Criar meu acesso', 'Criar acesso'], esqueci: ['Recuperar senha', 'Enviar link'], nova: ['Escolher nova senha', 'Salvar senha'] }[modo];
    $('#tela').innerHTML = `<form class="porta" id="form-porta" data-modo="${modo}"><h2>${T[0]}</h2>${msg ? `<div class="aviso">${esc(msg)}</div>` : ''}${modo === 'nova' ? '' : '<label>E-mail<input type="email" id="p-email" autocomplete="username" required></label>'}${modo === 'esqueci' ? '' : `<label>Senha<input type="password" id="p-senha" minlength="8" autocomplete="${modo === 'entrar' ? 'current-password' : 'new-password'}" required></label>`}<button class="forte">${T[1]}</button><div>${modo === 'entrar' ? '<button type="button" class="leve" data-porta="criar">Primeiro acesso</button><button type="button" class="leve" data-porta="esqueci">Esqueci a senha</button>' : '<button type="button" class="leve" data-porta="entrar">Voltar</button>'}</div></form>`;
  }
  async function passar(f) {
    const m = f.dataset.modo, em = $('#p-email')?.value.trim(), se = $('#p-senha')?.value, b = $('.forte', f);
    b.disabled = true;
    try {
      if (m === 'entrar') await B.entrar(em, se);
      else if (m === 'criar') { const r = await B.criar(em, se); if (!r.session) porta('entrar', 'Enviamos um link para o seu e-mail. Abra o link para confirmar e depois entre com a senha.'); }
      else if (m === 'esqueci') { await B.esqueci(em); porta('entrar', 'Se este e-mail tiver acesso, o link de recuperação chega em instantes.'); }
      else { await B.novaSenha(se); avisar('Senha alterada'); abrir(); }
    } catch (e) {
      const c = e?.code || '';
      avisar({ invalid_credentials: 'E-mail ou senha incorretos.', email_not_confirmed: 'Confirme o e-mail pelo link que enviamos.', weak_password: 'Senha fraca. Use pelo menos 8 caracteres, com letras e números.', over_email_send_rate_limit: 'Muitos e-mails enviados. Espere uma hora e tente de novo.' }[c] || 'Não deu certo. Verifique a internet e tente de novo.', 8000);
      b.disabled = false;
    }
  }
  async function abrir() {
    $('#tela').innerHTML = '<p>Carregando os dados…</p>';
    try {
      await ler(...Object.keys(TABELAS));
      if (!S.lojas.length) { porta('entrar', 'Esta conta não tem acesso ao sistema.'); await B.sair(); return; }
      E.pronto = true; rota();
    } catch (e) { console.error(e); $('#tela').innerHTML = '<div class="vazio"><h2>Não consegui ler os dados</h2><p>Verifique a internet. Se o sistema ficou dias sem uso, o banco gratuito pode ter pausado.</p><button class="forte" data-tentar="1">Tentar de novo</button></div>'; }
  }
  let vez = 0;
  async function mostrar() {
    if (!E.pronto) return;
    topo();
    const minha = ++vez, { de, ate } = periodo();
    try { await (E.aba === 'dre' ? garantir(`${E.ano}-01-01`, `${E.ano}-12-31`) : garantir(P.somaDias(de, -P.nDias(de, ate)), ate)); } catch (e) { console.error(e); if (minha === vez) $('#tela').innerHTML = '<div class="vazio"><h2>Não consegui ler as vendas</h2><button class="forte" data-tentar="1">Tentar de novo</button></div>'; return; }
    if (minha !== vez) return;
    arquivo = null; $('#tela').innerHTML = TELAS[E.aba]();
  }
  const rota = () => { const h = location.hash.slice(1); E.aba = ABAS.some((a) => a[0] === h) ? h : 'painel'; mostrar(); };

  // ---------- eventos ----------
  function confirma(b, texto = 'Toque de novo para apagar') {
    if (b.dataset.certeza) return true;
    const t = b.textContent; b.dataset.certeza = 1; b.textContent = texto; b.classList.add('ruim');
    setTimeout(() => { delete b.dataset.certeza; b.textContent = t; b.classList.remove('ruim'); }, 4000);
    return false;
  }
  const refazTabela = () => { const { de, ate } = periodo(); $('#tab-an').innerHTML = linhasAnuncios(calcular(de, ate)); };
  document.addEventListener('click', async (ev) => {
    const b = ev.target.closest('button'); if (!b) return;
    const d = b.dataset;
    if (d.ir) location.hash = d.ir;
    else if (d.porta) porta(d.porta);
    else if (d.tentar) abrir();
    else if (d.baixar) baixar(d.baixar);
    else if (b.id === 'sair') B.sair();
    else if (d.abre) { E.aberto = E.aberto === d.abre ? '' : d.abre; refazTabela(); $(`[data-abre="${CSS.escape(d.abre)}"]`)?.focus(); }
    else if (d.apaga && confirma(b)) {
      const [t, ...k] = d.apaga.split('/'); b.disabled = true;
      const filtro = t === 'custos' ? { produto: k[0], tamanho: k[1], desde: k[2] } : t === 'regras' ? { desde: k[0] } : { id: k[0] };
      const ok = await mudar(async () => { await B.apagar(t, filtro); if (t === 'importacoes') meses.clear(); }, t === 'importacoes' ? ['importacoes', 'ads', 'resumo_mensal'] : [t], 'Apagado');
      ok ? mostrar() : (b.disabled = false);
    } else if (d.encerra) { const x = S.despesas.find((y) => y.id === d.encerra), f = P.fimMes(hoje().slice(0, 7)); if (await mudar(() => B.gravar('despesas', [{ ...x, ate: f > x.data ? f : x.data }]), ['despesas'], 'Encerrada no fim deste mês')) mostrar(); }
    else if (b.id === 'i-ok') importar();
    else if (b.id === 'salva-preco' && E.simulado) {
      const x = E.preco, s = E.simulado, kit = Object.fromEntries(Object.entries(x.kit).filter(([, n]) => n > 0)), nome = Object.entries(kit).map(([p, n]) => `${n} ${P.PRODUTOS.find((y) => y.id === p).nome.toLowerCase()}`).join(' + ');
      if (await mudar(() => B.gravar('precos', [{ nome, canal: x.canal, tamanho: x.tam, kit, preco: s.preco, sobra: s.sobra, margem: s.margem, parametros: { margem: x.margem, ...s } }]), ['precos'], 'Preço salvo')) mostrar();
    }
  });
  const lerNum = (el) => { const v = el.value.trim(), n = P.num(v), ok = !v || (/\d/.test(v) && n >= 0); el.setAttribute('aria-invalid', !ok); if (!ok) avisar('Digite um número válido.'); return ok ? (v ? n : undefined) : null; };
  document.addEventListener('change', async (ev) => {
    const e = ev.target, d = e.dataset;
    if (e.id === 'f-loja') { E.loja = e.value; mostrar(); }
    else if (e.id === 'f-ano') { E.ano = e.value; mostrar(); }
    else if (e.id === 'f-per') { if (e.value === 'livre') Object.assign(E, periodo()); E.periodo = e.value; mostrar(); }
    else if (e.id === 'f-de' || e.id === 'f-ate') { E[e.id.slice(2)] = e.value; if (E.de && E.ate && E.de <= E.ate) mostrar(); else avisar('A data inicial precisa vir antes da final.'); }
    else if (e.id === 'c-modo') { E.desde = e.value === 'sempre' ? SEMPRE : hoje().slice(0, 8) + '01'; mostrar(); }
    else if (e.id === 'c-desde') { if (e.value > SEMPRE) { E.desde = e.value; mostrar(); } }
    else if (e.id === 'i-arq' && e.files[0]) abrirArquivo(e.files[0]);
    else if (e.id === 'i-tipo') { arquivo.tipo = e.value; arquivo.h = P.lerCabecalho(arquivo.linhas, e.value); previa(); }
    else if (d.col) { if (e.value === '') delete arquivo.h.mapa[d.col]; else arquivo.h.mapa[d.col] = +e.value; previa(); $('#i-previa details').open = true; }
    else if (d.curva) { if (await mudar(() => B.gravar('anuncios', [{ chave: d.curva, curva: e.value }]), ['anuncios'])) mostrar(); }
    else if (d.sim) {
      const [a, b] = d.sim.split('.'); let v = e.value;
      if (e.tagName === 'INPUT') { v = lerNum(e); if (v === null) return; v = v || 0; if (b) v = Math.round(v); }
      if (b) E.preco[a][b] = v; else E.preco[a] = v;
      $('#sim').innerHTML = simulacao();
    } else if (d.custo || d.est) {
      const n = lerNum(e); if (n === null) return;
      if (d.est) { const k = { produto: d.est, tamanho: d.tam }; await mudar(() => (n === undefined ? B.apagar('estoque', k) : B.gravar('estoque', [{ ...k, qtd: Math.round(n), contado_em: hoje() }])), ['estoque']); return; }
      const k = { produto: d.custo, tamanho: d.tam, desde: E.desde };
      await mudar(() => (n ? B.gravar('custos', [{ ...k, valor: n }]) : B.apagar('custos', k)), ['custos']);
    } else if (d.regra) { const n = lerNum(e); if (n === null) return; await mudar(() => B.gravar('regras', [{ ...regra(E.desde), desde: E.desde, [d.regra]: n || 0 }]), ['regras']); }
    else if (d.conf) { let v = d.conf === 'isca' ? e.value.trim().padStart(2, '0') : lerNum(e); if (v === null) return; await mudar(() => B.gravar('config', [{ id: 'geral', ...conf(), [d.conf]: v || 0 }]), ['config']); }
    else if (d.taxa) { const n = lerNum(e); if (n === null) return; const [c, i, k] = d.taxa.split('/'), faixas = structuredClone(S.taxas.find((x) => x.canal === c).faixas); faixas[i][k] = n || 0; await mudar(() => B.gravar('taxas', [{ canal: c, faixas }]), ['taxas']); }
    else if (d.sku) { const n = lerNum(e); if (n) await mudar(() => B.gravar('skus', [{ sku: d.sku, custo: n }]), ['skus']); }
  });
  document.addEventListener('input', (ev) => { if (ev.target.id === 'busca') { E.busca = ev.target.value; refazTabela(); } });
  document.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const v = (i) => $('#' + i).value.trim(), f = ev.target; let ok = false;
    if (f.id === 'form-porta') return passar(f);
    if (f.id === 'form-desp') {
      const valor = P.num(v('x-valor')); if (!(valor > 0)) return avisar('Informe um valor maior que zero.');
      ok = await mudar(() => B.gravar('despesas', [{ nome: v('x-nome'), categoria: v('x-cat'), valor, tipo: v('x-tipo'), data: v('x-data'), loja: v('x-loja') || null }]), ['despesas'], 'Despesa adicionada');
    } else if (f.id === 'form-ads') {
      const gasto = P.num(v('a-gasto')); if (!(gasto > 0) || v('a-de') > v('a-ate')) return avisar('Confira o valor e as datas.');
      ok = await mudar(() => B.gravar('ads', [{ loja: v('a-loja'), de: v('a-de'), ate: v('a-ate'), gasto, vendas: P.num(v('a-vendas')) }]), ['ads'], 'Gasto adicionado');
    } else if (f.id === 'form-duv') {
      const l = v('d-txt').split('\n').map(P.limparTexto).filter((x) => x.length > 2).slice(0, 500).map((texto) => ({ data: v('d-data'), loja: v('d-loja'), texto, tema: P.tema(texto) }));
      if (!l.length) return avisar('Cole pelo menos uma pergunta.');
      ok = await mudar(() => B.gravar('duvidas', l), ['duvidas'], `${l.length} perguntas salvas`);
    }
    if (ok) mostrar();
  });
  addEventListener('hashchange', () => E.pronto && rota());
  B.aoMudar((ev, s) => {
    if (ev === 'PASSWORD_RECOVERY') { E.logado = true; porta('nova'); }
    else if (!s) { E.logado = false; Object.keys(S).forEach((t) => (S[t] = [])); meses.clear(); if (!$('#form-porta')) porta(); }
    else if (!E.logado) { E.logado = true; abrir(); }
  });
}
