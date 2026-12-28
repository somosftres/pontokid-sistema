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
  const delta = (a, b, ok = true) => { const v = ok ? P.variacao(a, b) : null; return v === null ? `<em class="delta">${ok && a ? 'antes era zero' : 'sem comparação'}</em>` : `<em class="delta ${v < 0 ? 'ruim' : v > 0 ? 'bom' : ''}">${v > 0 ? '▲ +' : v < 0 ? '▼ ' : ''}${pc(v)}</em>`; };
  const barras = (l, max, fmt, cls = '') => l.map(([n, v]) => `<div class="barra ${cls}"><span>${esc(n)}</span><i style="width:${Math.max(0, (v / (max || 1)) * 100)}%"></i><b>${fmt(v)}</b></div>`).join('');

  const ABAS = [['painel', 'Painel'], ['vendas', 'Vendas'], ['precos', 'Precificação'], ['anuncios', 'Anúncios'], ['estoque', 'Estoque'], ['financas', 'Finanças'], ['custos', 'Custos e despesas'], ['importar', 'Importar']];
  const TABELAS = { lojas: 'id', taxas: 'canal', produtos: 'id', config: 'id', regras: 'desde', custos: 'produto', skus: 'sku', anuncios: 'chave', importacoes: 'criado_em', ads: 'de,id', campanhas: 'de', despesas: 'nome', estoque: 'produto', precos: 'criado_em', resumo_mensal: 'mes', catalogo: 'loja,anuncio_id,variacao_id', extrato: 'data,conta,chave', regras_extrato: 'chave', resumo_repasses: 'data,loja' };
  const CANAIS = { shopee: 'Shopee', ml: 'Mercado Livre', tiktok: 'TikTok Shop' };
  const SEMPRE = '2020-01-01', hoje = () => P.iso(new Date());
  const S = Object.fromEntries(Object.keys(TABELAS).map((t) => [t, []]));
  const meses = new Map();
  const E = { fin: 'dre', mesCx: '', abertoP: '', buscaP: '', aba: 'painel', loja: '', periodo: '30', de: '', ate: '', ano: '', aberto: '', busca: '', buscaPed: '', nPed: 50, r: null, desde: SEMPRE, logado: false, pronto: false, preco: { canal: 'shopee', kit: { REG: 0, BAS: 3, LIN: 3, MOL: 0 }, tam: '02', margem: null, ads: 0, afiliado: 0, preco: 0 } };
  let arquivo = null;

  const nomeLoja = (id) => (S.lojas.find((l) => l.id === id) || { nome: 'Todas as lojas' }).nome;
  const lojasOpt = (sel, todas) => opts([...(todas ? [['', todas]] : []), ...S.lojas.map((l) => [l.id, l.nome])], sel);
  const conf = () => S.config[0] || { meta: 0, ano: +hoje().slice(0, 4), corte_a: 60, corte_b: 90, isca: '01' };
  const regra = (d = hoje()) => P.vigente(S.regras, d) || { imposto: 0, embalagem: 0, min_a: 0, min_b: 0, min_c: 0, margens: [], sobra_min: 0, sobra_ideal: 0 };
  let relogio;
  const avisar = (t, ms = 4000) => { $('#aviso').textContent = t; clearTimeout(relogio); relogio = setTimeout(() => ($('#aviso').textContent = ''), ms); };
  const erro = (e) => { console.error(e); avisar(/row-level|JWT|permission/i.test(e?.message || '') ? 'Sua conta não tem acesso para salvar.' : 'Não consegui salvar. Verifique a internet e tente de novo.', 8000); };

  const ler = async (...ts) => { await Promise.all(ts.map(async (t) => (S[t] = await B.todos(t, TABELAS[t])))); };
  async function mudar(faz, tabelas, msg = 'Salvo') {
    try { await faz(); await ler(...tabelas); publicar(); avisar(msg); return true; } catch (e) { erro(e); return false; }
  }

  function limites(loja = E.loja) {
    const l = S.resumo_mensal.filter((x) => !loja || x.loja === loja);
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
  function calcular(de, ate, loja = E.loja, detalhar = false) {
    return P.analisar(P.mesesEntre(de, ate).flatMap((m) => meses.get(m) || []), { de, ate, loja, detalhar, campanhas: S.campanhas, config: conf(), regras: S.regras, custos: S.custos, skus: Object.fromEntries(S.skus.map((x) => [x.sku, x.custo])), curvas: Object.fromEntries(S.anuncios.filter((x) => x.curva).map((x) => [x.chave, x.curva])), taxas: Object.fromEntries(S.taxas.map((x) => [x.canal, x.faixas])), canais: Object.fromEntries(S.lojas.map((x) => [x.id, x.canal])), ads: S.ads, despesas: [...S.despesas, ...doExtrato()] });
  }
  let memoExt = [null, []];
  const doExtrato = () => { if (memoExt[0] !== S.extrato) memoExt = [S.extrato, P.despesasDoExtrato(S.extrato)]; return memoExt[1]; };
  // Custo de operacao: despesas dos ultimos 30 dias divididas por todos os pedidos.
  function operacao() {
    const max = limites('').max; if (!max) return { valor: 0, despesas: 0, pedidos: 0 };
    const t = calcular(P.somaDias(max, -29), max, '').totais;
    return { valor: t.pedidos ? P.r2(t.despesas / t.pedidos) : 0, despesas: t.despesas, pedidos: t.pedidos };
  }
  const curvasFixas = () => Object.fromEntries(S.anuncios.filter((x) => x.curva).map((x) => [x.chave, x.curva]));
  const montarPrecos = (r, loja = '') => P.tabelaPrecos({ catalogo: S.catalogo.filter((c) => !loja || c.loja === loja), r, regra: regra(), custos: S.custos, skus: Object.fromEntries(S.skus.map((x) => [x.sku, x.custo])), taxas: Object.fromEntries(S.taxas.map((x) => [x.canal, x.faixas])), canais: Object.fromEntries(S.lojas.map((x) => [x.id, x.canal])), curvas: curvasFixas(), operacao: operacao().valor, isca: conf().isca, data: hoje() });
  const mesesCaixa = () => [...new Set([...S.extrato, ...S.resumo_repasses].map((x) => x.data.slice(0, 7)))].sort().reverse();
  const inicioEstoque = () => S.estoque.map((x) => x.contado_em).sort()[0] || '';
  function coberturaAtual(de, ate) {
    const ini = inicioEstoque(), fim = limites('').max;
    return P.cobertura(S.estoque, ini && fim >= ini ? P.mesesEntre(ini, fim).flatMap((m) => meses.get(m) || []) : [], calcular(de, ate, ''));
  }
  // DRE: meses do ano com venda ou despesa, ate o mes atual.
  function mesesDre(ano, loja) {
    const lim = [hoje().slice(0, 7), ...S.resumo_mensal.map((x) => x.mes)].sort().pop();
    return P.mesesEntre(`${ano}-01-01`, `${ano}-12-31`).filter((m) => m <= lim && (S.resumo_mensal.some((x) => x.mes === m && (!loja || x.loja === loja)) || [...S.despesas, ...doExtrato()].some((d) => (!loja || d.loja === loja) && P.despesaNoPeriodo(d, `${m}-01`, P.fimMes(m)) > 0)));
  }
  const montarDre = (ano, loja) => { const ms = mesesDre(ano, loja); return { meses: ms, linhas: P.dre(ms.map((m) => calcular(`${m}-01`, P.fimMes(m), loja))) }; };

  // Resultado pronto para os agentes consultarem no banco.
  let espera;
  function publicar() {
    clearTimeout(espera);
    espera = setTimeout(async () => {
      try {
        const max = S.resumo_mensal.map((x) => x.ate).sort().pop();
        const grava = (l) => B.gravar('analises', l.map(([id, dados]) => ({ id, dados, atualizado: new Date().toISOString() })));
        const regras = { regra: regra(), autonomia: 'Agentes apenas sugerem. Nenhum desconto passa do preco minimo, e o dono aprova.', margem: 'antes de Ads', operacao: operacao() };
        if (!max) { for (const x of await B.todos('analises', 'id')) await B.apagar('analises', { id: x.id }); if (S.catalogo.length) await grava([['precos', { ...regras, anuncios: montarPrecos(calcular(hoje(), hoje(), '')) }], ['catalogo', { alertas: P.alertasCatalogo(S.catalogo) }]]); return; }
        const ano = max.slice(0, 4), linhas = [];
        await garantir(`${ano}-01-01`, max); await garantir(P.somaDias(max, -29), max);
        for (const n of [1, 7, 15, 30]) linhas.push([`${n}d`, calcular(P.somaDias(max, 1 - n), max, '')]);
        const m = max.slice(0, 7); linhas.push([`mes-${m}`, calcular(`${m}-01`, P.fimMes(m), '')], [`dre-${ano}`, montarDre(ano, '')]);
        const r30 = calcular(P.somaDias(max, -29), max, '');
        linhas.push(['precos', { ...regras, operacao: operacao(), anuncios: montarPrecos(r30) }], ['catalogo', { alertas: P.alertasCatalogo(S.catalogo), kits: P.testeKits(S.catalogo, r30) }]);
        // Do extrato so vao totais por dia e categoria, nunca a descricao dos lancamentos.
        const mc = mesesCaixa()[0]; if (mc) linhas.push([`caixa-${mc}`, P.fluxo(S.extrato, S.resumo_repasses, `${mc}-01`, P.fimMes(mc))]);
        await grava(linhas);
      } catch (e) { console.error(e); }
    }, 2000);
  }

  // ---------- telas ----------
  function topo() {
    const lm = [...new Set(S.resumo_mensal.map((x) => x.mes))].sort().reverse(), a = E.aba === 'financas' ? E.fin : E.aba, mc = mesesCaixa(), semP = ['dre', 'caixa', 'extrato', 'importar'].includes(a);
    if (!mc.includes(E.mesCx)) E.mesCx = mc[0] || '';
    const anos = [...new Set([hoje().slice(0, 4), ...lm.map((m) => m.slice(0, 4)), ...S.despesas.map((d) => d.data.slice(0, 4))])].sort().reverse();
    E.ano ||= (lm[0] || hoje()).slice(0, 4);
    $('#filtros').innerHTML = !E.pronto ? '' : `${['importar', 'caixa', 'extrato'].includes(a) ? '' : `<label>Loja<select id="f-loja">${lojasOpt(E.loja, 'Todas as lojas')}</select></label>`}
      ${a === 'dre' ? `<label>Ano<select id="f-ano">${opts(anos.map((x) => [x, x]), E.ano)}</select></label>` : ['caixa', 'extrato'].includes(a) ? (mc.length ? `<label>Mês<select id="f-cx">${opts(mc.map((m) => [m, mesNome(m)]), E.mesCx)}</select></label>` : '') : semP ? '' : `<div class="seg" role="group" aria-label="Período">${[['1', 'Último dia'], ['7', '7 dias'], ['15', '15 dias'], ['30', '30 dias'], ['livre', 'Personalizado']].map(([v, t]) => `<button data-per="${v}" aria-pressed="${E.periodo === v}">${t}</button>`).join('')}</div>${lm.length ? `<label>Mês<select id="f-per">${opts([['', 'Escolher'], ...lm.map((m) => [m, mesNome(m)])], E.periodo)}</select></label>` : ''}`}
      ${E.periodo === 'livre' && !semP ? `<label>De<input type="date" id="f-de" value="${esc(E.de)}"></label><label>Até<input type="date" id="f-ate" value="${esc(E.ate)}"></label>` : ''}<button class="leve" id="sair">Sair</button>`;
    $('#abas').innerHTML = E.pronto ? ABAS.map(([id, t]) => `<a href="#${id}"${E.aba === id ? ' aria-current="page"' : ''}>${t}</a>`).join('') : '';
  }
  const vazio = () => '<div class="vazio"><h2>Nenhuma venda neste período</h2><p>Importe o relatório de pedidos do marketplace ou escolha outro período.</p><button class="forte" data-ir="importar">Importar relatório</button></div>';
  function alertas(r) {
    const t = r.totais, a = [];
    if (t.semCusto > 0) a.push(`${rs(t.semCusto)} em vendas estão sem custo cadastrado, e o lucro total aparece maior do que é. <a href="#custos">Completar custos</a>`);
    if (t.taxaEstimada > 0) a.push(`As taxas de ${rs(t.taxaEstimada)} em vendas são estimadas, porque o arquivo não trouxe os valores cobrados.`);
    const u = limites('').max, atras = E.loja ? [] : S.lojas.filter((l) => { const f = limites(l.id).max; return f && f < u; });
    if (atras.length) a.push(`${atras.map((l) => `${esc(l.nome)} só tem dados até ${dt(limites(l.id).max)}`).join('; ')}. Os dias mais recentes ficam sem essa loja. <a href="#importar">Importar</a>`);
    if (!regra(r.ate).embalagem) a.push('O custo de embalagem por pedido está zerado. <a href="#custos">Preencher</a>');
    if (E.loja && (S.despesas.some((d) => !d.loja) || doExtrato().length)) a.push('Despesas gerais, sem loja definida, só entram em Todas as lojas.');
    return a.length ? `<div class="aviso">${a.join('<br>')}</div>` : '';
  }
  const TELAS = {
    painel() {
      const { de, ate } = periodo(), n = P.nDias(de, ate), aDe = P.somaDias(de, -n), aAte = P.somaDias(de, -1), lim = limites(), m = P.meta(S.resumo_mensal, conf());
      const teto = Math.max(m.alvo, ...m.meses.map((x) => x.valor)) || 1;
      const metaH = `<section><h2>Meta de ${m.ano}: média de ${rs0(m.alvo)} por mês</h2><p class="sub">${m.usados ? `Média até agora: ${rs(m.media)}, somando as lojas e contando o mês em andamento. ${m.faltaPorMes ? `Para fechar o ano na meta, faltam ${rs(m.faltaPorMes)} por mês.` : 'Meta do ano garantida.'}` : `Ainda não há vendas de ${m.ano} importadas.`} Amarelo indica mês que bateu a meta.</p><div class="meses">${m.meses.map((x) => `<div class="${x.valor >= m.alvo ? 'bateu' : ''}" title="${x.nome}: ${rs(x.valor)}"><i style="height:${(x.valor / teto) * 110}px"></i>${x.nome}</div>`).join('')}</div></section>`;
      if (!lim.max) return vazio() + metaH;
      const u = lim.max, o = P.somaDias(u, -1), r = calcular(de, ate), t = r.totais, tem = (d, l = E.loja) => { const x = limites(l).min; return x && x <= d; };
      const quatro = (a, b, ok, contra) => `<div class="kpis">${[['Faturamento', 'faturamento', rs, 'sem cancelados e devolvidos'], ['Valor vendido', 'vendido', rs, 'tudo que foi vendido'], ['Vendas', 'kits', nu, 'unidades vendidas'], ['Pedidos', 'pedidos', nu, 'pedidos válidos']].map(([nome, k, f, s]) => `<div><span>${nome}</span><b>${f(a[k])}</b>${delta(a[k], b[k], ok)}<small>${ok ? `${contra}: ${f(b[k])}` : s}</small></div>`).join('')}</div>`;
      const h = hoje(), nomeDia = u === h ? 'Hoje, até agora' : u === P.somaDias(h, -1) ? 'Ontem' : `Último dia importado, ${dt(u)}`, contra = u === h ? 'ontem' : 'dia anterior';
      const diaH = `<section><h2>${nomeDia}</h2><p class="sub">Comparado com ${u === h ? 'ontem' : 'o dia anterior'}, ${dt(o)}.</p>${quatro(calcular(u, u).totais, calcular(o, o).totais, tem(o), contra)}</section>`;
      if (!t.pedidos) return diaH + vazio() + metaH;
      const geral = E.loja ? calcular(de, ate, '') : r, ant = calcular(aDe, aAte, ''), hojeL = calcular(u, u, ''), ontemL = calcular(o, o, ''), antT = E.loja ? calcular(aDe, aAte).totais : ant.totais;
      const pega = (x, id) => x.lojas.find((l) => l.nome === id) || { vendas: 0 };
      const lojasH = S.lojas.map((l) => ({ l, x: pega(geral, l.id), fim: limites(l.id).max })).sort((a, b) => b.x.vendas - a.x.vendas).map(({ l, x, fim }) => linha([`${esc(l.nome)}${fim ? '' : '<br><span class="sub">sem dados importados</span>'}`,
        ...(fim ? [rs(x.vendas), `<span class="parte"><i style="width:${geral.totais.faturamento ? (x.vendas / geral.totais.faturamento) * 100 : 0}%"></i></span>${pc(geral.totais.faturamento ? (x.vendas / geral.totais.faturamento) * 100 : 0)}`, delta(x.vendas, pega(ant, l.id).vendas, tem(aDe, l.id)), nu(x.pedidos), nu(x.kits), rs(x.vendido || 0), cor(x.sobraFinal), pc(x.margemFinal), fim < u ? '–' : rs(pega(hojeL, l.id).vendas), fim < u ? '–' : delta(pega(hojeL, l.id).vendas, pega(ontemL, l.id).vendas, tem(o, l.id)), dt(fim)] : Array(11).fill('–'))], l.id === E.loja ? 'total' : ''));
      const lider = geral.lojas[0], top = r.produtos[0], ta = r.anuncios.slice(0, 5), est = r.estados.filter((x) => x.nome !== 'Não informado');
      const mx = Math.max(...r.diario.map((x) => x.vendas)), mapa = new Map(r.diario.map((x) => [x.data, x.vendas])), todos = Array.from({ length: n }, (_, i) => P.somaDias(de, i));
      const passos = [['Faturamento', t.faturamento, 'ini'], ['Incentivos', t.incentivos, 'mais'], ['Taxas do marketplace', t.taxas, 'menos'], ['Cupons', t.cupons, 'menos'], ['Campanhas', t.campanhas, 'menos'], ['Imposto', t.imposto, 'menos'], ['Custo das peças', t.custo, 'menos'], ['Embalagem', t.embalagem, 'menos'], ['Ads', t.ads, 'menos'], ['Despesas', t.despesas, 'menos'], ['Lucro', t.lucro, 'fim']];
      const num = (b, s) => `<div><b>${b}</b><span>${s}</span></div>`;
      return `${alertas(r)}${n === 1 && de === u ? '' : diaH}
        <section><h2>${n === 1 && de === u ? nomeDia : `${dt(de)} a ${dt(ate)}`}</h2><p class="sub">${esc(nomeLoja(E.loja))}, comparado com ${n === 1 ? dt(aDe) : `os ${n} dias anteriores`}.</p>${quatro(t, antT, tem(aDe), 'antes')}</section>
        <section><h2>${lider ? `${esc(nomeLoja(lider.nome))} traz ${pc((lider.vendas / geral.totais.faturamento) * 100)} do faturamento` : 'Por loja'}</h2>${tabela(['Loja', 'Faturamento', 'Parte do total', 'Período anterior', 'Pedidos', 'Vendas', 'Valor vendido', 'Sobra', 'Margem', u === h ? 'Hoje' : dt(u).slice(0, 5), 'Dia anterior', 'Dados até'], lojasH)}<p class="sub">Sobra já desconta taxas, campanhas, imposto, custo das peças e Ads. Despesas fixas ficam de fora.</p></section>
        <section><h2>Faturamento por dia</h2><div class="dias">${todos.map((d) => `<i title="${dt(d)}: ${rs(mapa.get(d) || 0)}" style="height:${((mapa.get(d) || 0) / mx) * 100}%"></i>`).join('')}</div><div class="eixo"><span>${dt(de)}</span><span>maior dia: ${rs(mx)}</span><span>${dt(ate)}</span></div></section>
        <div class="duas"><section><h2>Mais vendido: ${esc(top ? top.nome : ta[0].nome)}</h2>${r.produtos.length ? `<p class="sub">Peças vendidas no período</p>${barras(r.produtos.map((x) => [x.nome, x.pecas]), top.pecas, nu)}` : ''}<h3 style="margin-top:18px">Anúncios campeões</h3>${tabela(['Anúncio', 'Vendas', 'Faturamento'], ta.map((x) => linha([`${esc(x.nome)}<br><span class="sub">${esc(nomeLoja(x.loja))}</span>`, nu(x.kits), rs(x.vendas)])))}</section>
        <section><h2>${est.length ? `Quem mais compra: ${esc(est[0].nome)}, ${pc((est[0].vendas / t.faturamento) * 100)}` : 'Regiões'}</h2>${est.length ? `<p class="sub">Faturamento por estado</p>${barras(r.estados.slice(0, 8).map((x) => [x.nome, x.vendas]), r.estados[0].vendas, rs0)}${r.cidades.length ? `<h3 style="margin-top:18px">Cidades</h3>${tabela(['Cidade', 'Pedidos', 'Faturamento'], r.cidades.slice(0, 6).map((x) => linha([esc(x.nome), nu(x.pedidos), rs(x.vendas)])))}` : ''}${r.estados.length > 8 ? `<details><summary>Ver todos os estados</summary>${barras(r.estados.slice(8).map((x) => [x.nome, x.vendas]), r.estados[0].vendas, rs0)}</details>` : ''}` : '<p>O arquivo não trouxe o estado do comprador. Na importação, ligue o campo "Estado do comprador" à coluna certa.</p>'}</section></div>
        <section class="heroi"><div><p class="sub">Lucro do período, já com despesas</p><p class="grande ${t.lucro < 0 ? 'ruim' : ''}">${rs(t.lucro)}</p><p>${pc((t.lucro / t.faturamento) * 100)} do faturamento.</p></div>
        <div>${passos.filter((x) => x[1] || !['menos', 'mais'].includes(x[2])).map(([a, v, c]) => barras([[a, v]], t.faturamento, (x) => (c === 'menos' ? '−' : c === 'mais' ? '+' : '') + rs0(x), c)).join('')}</div></section>
        <section class="nums">${num(rs(t.ticket), 'por pedido')}${num(rs(t.porDia), 'faturados por dia')}${num(nu(t.pecas), 'peças vendidas')}${num(t.roas === null ? '–' : nu(t.roas, 1), 'ROAS (vendas ÷ Ads)')}${num(pc(t.tacos), 'TACOS (Ads ÷ faturamento)')}${num(nu(t.cancelados), 'cancelados')}${num(nu(t.devolvidos), 'devolvidos')}</section>
        <section><h2>Por dia da semana</h2>${barras(['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'].map((d, i) => [d, r.semana[i]]), Math.max(...r.semana), rs0)}</section>${metaH}`;
    },
    vendas() {
      const { de, ate } = periodo(), r = (E.r = { ...calcular(de, ate, E.loja, true), cob: coberturaAtual(de, ate) }), t = r.totais;
      if (!t.pedidos) return vazio();
      const top = r.anuncios.filter((x) => x.curva === 'A'), mt = Math.max(...r.tamanhos.map((x) => x.kits)), solto = (id) => r.adsSemVenda.filter((x) => x.loja === id).reduce((a, x) => a + x.gasto, 0);
      const col = (nome, x) => ({ ...x, nome, sobra: x.fat + x.incentivo - x.comissao - x.servico - x.cupom - x.campanha - x.imposto - x.ads - x.custo - x.embalagem });
      const cols = r.lojas.filter((x) => x.kits).map((x) => col(nomeLoja(x.nome), { ...x, fat: x.vendas, ads: x.ads + solto(x.nome) }));
      if (cols.length > 1) cols.unshift(col('Todas', { fat: t.faturamento, kits: t.kits, incentivo: t.incentivos, comissao: t.comissao, servico: t.servico, cupom: t.cupons, campanha: t.campanhas, imposto: t.imposto, ads: t.ads, custo: t.custo, embalagem: t.embalagem }));
      const lin = (nome, k) => (cols.some((c) => c[k]) || ['comissao', 'ads'].includes(k) ? linha([nome, ...cols.map((c) => (c[k] ? `−${rs(c[k])}<br><span class="sub">${pc((c[k] / c.fat) * 100)}</span>` : '–'))]) : '');
      const c0 = cols[0], repor = Object.values(r.cob).filter((x) => x.dias !== null && x.dias < 15).sort((a, b) => a.dias - b.dias), semCont = !S.estoque.length, faltam = Object.values(r.cob).filter((x) => x.contado === null && x.tamanho !== '?').length;
      return `${alertas(r)}<section><h2>${c0.sobra < 0 ? 'Cada venda dá prejuízo de' : 'Sobram'} ${rs(Math.abs(c0.sobra / c0.kits))} por venda, em média</h2><p class="sub">De ${dt(de)} a ${dt(ate)}, depois de taxas, campanhas, imposto, Ads, peças e embalagem. Despesas fixas ficam na DRE.</p>
        ${tabela(['Para onde vai o dinheiro', ...cols.map((c) => esc(c.nome))], [linha(['Faturamento', ...cols.map((c) => rs(c.fat))], 'total'), cols.some((c) => c.incentivo) ? linha(['Incentivo pago pela plataforma', ...cols.map((c) => (c.incentivo ? '+' + rs(c.incentivo) : '–'))]) : '', lin('Comissão do marketplace', 'comissao'), lin('Taxa de serviço, fixa e envio', 'servico'), lin('Cupons seus', 'cupom'), lin('Campanhas', 'campanha'), lin('Ads', 'ads'), lin('Imposto', 'imposto'), lin('Custo das peças', 'custo'), lin('Embalagem', 'embalagem'), linha(['Sobra', ...cols.map((c) => `${cor(c.sobra)}<br><span class="sub">${pc((c.sobra / c.fat) * 100)}</span>`)], 'final'), linha(['Sobra por venda', ...cols.map((c) => cor(c.sobra / c.kits))], 'total')])}</section>
        <section><h2>${top.length === 1 ? '1 anúncio faz' : `${top.length} anúncios fazem`} ${pc(top.reduce((a, x) => a + x.participacao, 0))} das vendas</h2><p class="sub">Toque em um anúncio para ver as variações, o estoque e quanto sai de cada venda. A sobra já desconta Ads. A margem antes de Ads é a que se compara com a mínima; em vermelho, está abaixo dela.</p>
        <div class="form"><label>Buscar anúncio<input id="busca" type="search" value="${esc(E.busca)}"></label><button data-baixar="vendas">Baixar planilha</button></div><div class="scroll"><table><thead><tr><th class="name">Anúncio</th>${COLS_AN.map((x) => `<th>${x}</th>`).join('')}</tr></thead><tbody id="tab-an">${linhasAnuncios(r)}</tbody></table></div></section>
        <section><h2>${semCont ? 'Estoque ainda sem contagem' : repor.length ? `${repor.length} ${repor.length === 1 ? 'tamanho acaba' : 'tamanhos acabam'} em menos de 15 dias` : 'Nenhum tamanho acaba em menos de 15 dias'}</h2>${semCont ? '<p>Informe as peças que você tem na aba <a href="#estoque">Estoque</a> para ver quanto dura cada variação.</p>' : repor.length ? tabela(['Peça', 'Restam', 'Saem por dia', 'Duram', 'Produzir para 30 dias'], repor.map((x) => linha([`${esc(nomeProduto(x.produto))}, tamanho ${esc(x.tamanho)}`, nu(x.restante), nu(x.porDia, 1), `<span class="ruim">${nu(x.dias)} dias</span>`, `${nu(x.repor30)} peças`]))) : ''}<p class="sub">${faltam && !semCont ? `${faltam === 1 ? '1 tamanho vendido está' : `${nu(faltam)} tamanhos vendidos estão`} sem contagem na aba <a href="#estoque">Estoque</a>. ` : ''}O ritmo soma todas as lojas, porque o estoque é o mesmo.</p></section>
        <section><h2>Venda por venda</h2><p>${r.ordens.some((x) => x.via_ads !== null) ? 'Onde o relatório marca a venda como publicidade, só ela paga o Ads do anúncio. Nas outras lojas,' : 'O relatório não marca quais vendas vieram de Ads. Por isso,'} o gasto do anúncio é dividido entre todas as vendas dele no período.</p><div class="form"><label>Buscar pedido ou anúncio<input id="busca-ped" type="search" value="${esc(E.buscaPed)}"></label><button data-baixar="pedidos">Baixar planilha</button></div><div id="tab-ped">${tabelaPedidos(r)}</div></section>
        ${r.adsSemVenda.length ? `<section><h2>${rs(r.adsSemVenda.reduce((a, x) => a + x.gasto, 0))} em Ads sem venda ligada</h2><p>Estes anúncios gastaram e não venderam no período, ou estão com nome diferente no relatório de pedidos.</p>${tabela(['Anúncio', 'Loja', 'Gasto'], r.adsSemVenda.map((x) => linha([esc(x.nome || 'Loja inteira'), esc(nomeLoja(x.loja)), rs(x.gasto)])))}</section>` : ''}
        <div class="duas"><section><h2>Tamanho que mais vende: ${esc(r.tamanhos[0].nome === '?' ? 'não identificado' : r.tamanhos[0].nome)}</h2><p class="sub">Kits vendidos por tamanho</p>${barras(r.tamanhos.map((x) => [x.nome === '?' ? 'Não identificado' : 'Tamanho ' + x.nome, x.kits]), mt, nu)}</section>
        <section><h2>Peças vendidas por produto</h2>${tabela(['Produto', 'Peças', 'Por dia', 'Por quinzena', 'Por mês', 'Vendas', 'Sobra', 'Margem'], r.produtos.map((x) => linha([esc(x.nome), nu(x.pecas), nu(x.porDia, 1), nu(x.porQuinzena), nu(x.porMes), rs(x.vendas), cor(x.sobraFinal), pc(x.margemFinal)])))}<p class="sub">Kit misto divide peças, vendas e sobra por igual entre os produtos.</p></section></div>`;
    },
    financas() { return `<div class="seg" role="group" aria-label="Finanças">${[['dre', 'DRE'], ['caixa', 'Fluxo de caixa'], ['extrato', 'Extratos']].map(([v, n]) => `<button data-fin="${v}" aria-pressed="${E.fin === v}">${n}</button>`).join('')}</div>${TELAS[E.fin]()}`; },
    caixa() {
      if (!E.mesCx) return '<div class="vazio"><h2>Fluxo de caixa ainda vazio</h2><p>Importe o extrato do banco e o relatório de repasses da loja.</p><button class="forte" data-ir="importar">Importar</button></div>';
      const f = P.fluxo(S.extrato, S.resumo_repasses, `${E.mesCx}-01`, P.fimMes(E.mesCx)), t = f.totais, mapa = new Map(f.dias.map((x) => [x.data, x])), mx = Math.max(1, ...f.dias.flatMap((x) => [x.entrou, x.saiu])), dias = Array.from({ length: +P.fimMes(E.mesCx).slice(8) }, (_, i) => P.somaDias(`${E.mesCx}-01`, i)), num = (b, x) => `<div><b>${b}</b><span>${x}</span></div>`, dif = P.r2(t.repassado - t.doMarketplace);
      return `<section><h2>${t.saldo < 0 ? 'Saiu mais do que entrou' : 'Entrou mais do que saiu'} em ${mesNome(E.mesCx)}: ${rs(Math.abs(t.saldo))}</h2><div class="nums">${num(rs(t.entrou), 'entrou no banco')}${num(rs(t.saiu), 'saiu do banco')}${num(cor(t.saldo), 'resultado do mês')}${num(nu(t.semCategoria), 'lançamentos a classificar')}</div>${t.semCategoria ? '<p><button class="leve" data-fin="extrato">Classificar lançamentos</button></p>' : ''}</section>
        <section><h2>Dia a dia</h2><p class="sub">Azul para cima: entrou. Amarelo para baixo: saiu.</p><div class="fluxo">${dias.map((d) => { const x = mapa.get(d) || { entrou: 0, saiu: 0 }; return `<div title="${dt(d)}: entrou ${rs(x.entrou)}, saiu ${rs(x.saiu)}"><i style="height:${(x.entrou / mx) * 100}%"></i><i style="height:${(x.saiu / mx) * 100}%"></i></div>`; }).join('')}</div><div class="eixo"><span>dia 1</span><span>dia ${dias.length}</span></div>
        ${tabela(['Dia', 'Repassado pela loja', 'Entrou', 'Saiu', 'Resultado do dia', 'Acumulado no mês'], f.dias.map((x) => linha([dt(x.data), x.repassado ? rs(x.repassado) : '–', x.entrou ? rs(x.entrou) : '–', x.saiu ? '−' + rs(x.saiu) : '–', x.saldo ? cor(x.saldo) : '–', cor(x.acumulado)])))}<p class="sub">O acumulado começa em zero no dia 1. Não é o saldo da conta.</p></section>
        <section><h2>Marketplace e banco</h2><p>${!t.repassado ? 'Importe o relatório de repasses da loja para conferir se tudo caiu no banco.' : !t.doMarketplace ? `A loja repassou ${rs(t.repassado)}, mas nenhuma entrada do banco está classificada como repasse.` : `A loja repassou ${rs(t.repassado)} e entraram ${rs(t.doMarketplace)} no banco. ${Math.abs(dif) < 1 ? 'Os valores batem.' : `Diferença de ${rs(Math.abs(dif))}, que pode ser saldo ainda não sacado ou saque de outro mês.`}`}</p></section>
        <div class="duas"><section><h2>De onde veio</h2>${f.entradas.length ? barras(f.entradas, f.entradas[0][1], rs0) : '<p>Nenhuma entrada.</p>'}</section><section><h2>Para onde foi</h2>${f.saidas.length ? barras(f.saidas, f.saidas[0][1], rs0) : '<p>Nenhuma saída.</p>'}</section></div>`;
    },
    extrato() {
      if (!S.extrato.length) return '<div class="vazio"><h2>Nenhum extrato importado</h2><p>Baixe o extrato do banco em OFX ou CSV e importe aqui.</p><button class="forte" data-ir="importar">Importar extrato</button></div>';
      const g = {}, l = S.extrato.filter((x) => x.data.startsWith(E.mesCx)), cats = (v, sel) => opts([['', 'Escolher'], ...(v > 0 ? P.CAT_ENTRADA : P.CAT_SAIDA).concat(P.TRANSFERENCIA).map((c) => [c, c])], sel);
      for (const x of S.extrato) if (!x.categoria) { const k = P.chaveExtrato(x.descricao), y = (g[k + (x.valor > 0)] ||= { k, d: x.descricao, n: 0, v: 0 }); y.n++; y.v += +x.valor; }
      const falta = Object.values(g).sort((a, b) => Math.abs(b.v) - Math.abs(a.v)), rep = doExtrato().filter((x) => S.despesas.some((y) => y.categoria === x.categoria && P.despesaNoPeriodo(y, `${x.data.slice(0, 7)}-01`, P.fimMes(x.data.slice(0, 7))) > 0));
      return `${rep.length ? `<div class="aviso">Possível repetição na DRE: ${esc([...new Set(rep.map((x) => `${x.categoria}, ${mesNome(x.data)}`))].slice(0, 6).join('; '))}. A categoria está no extrato e também cadastrada em <a href="#custos">Custos e despesas</a>. Deixe em um lugar só.</div>` : ''}
        <section><h2>${falta.length ? `${nu(falta.length)} ${falta.length === 1 ? 'tipo de lançamento' : 'tipos de lançamento'} para classificar` : 'Tudo classificado'}</h2><p>Escolha uma vez. O sistema aplica a todos os iguais e repete nos próximos extratos.</p>${falta.length ? tabela(['Lançamento', 'Vezes', 'Total', 'Categoria'], falta.slice(0, 60).map((x) => linha([esc(x.d), nu(x.n), cor(x.v), `<select aria-label="Categoria de ${esc(x.d)}" data-cat="${esc(x.k)}" data-sinal="${x.v > 0 ? 1 : -1}">${cats(x.v, '')}</select>`]))) : ''}<p class="sub">Entram na DRE: ${esc(P.CATEGORIAS.join(', ').toLowerCase())}. Peças, Ads e impostos ficam só no caixa, porque a DRE já calcula esses valores pelas vendas.</p></section>
        <section><h2>Lançamentos de ${E.mesCx ? mesNome(E.mesCx) : 'todos os meses'}</h2>${l.length ? tabela(['Descrição', 'Data', 'Conta', 'Valor', 'Categoria'], [...l].reverse().slice(0, 300).map((x) => linha([esc(x.descricao), dt(x.data), esc(x.conta), cor(+x.valor), `<select aria-label="Categoria de ${esc(x.descricao)}" data-lanc="${esc(x.conta + '¦' + x.chave)}">${cats(+x.valor, x.categoria)}</select>`]))) : '<p>Nenhum lançamento neste mês.</p>'}${l.length > 300 ? `<p class="sub">Mostrando os 300 mais recentes de ${nu(l.length)}.</p>` : ''}</section>`;
    },
    anuncios() {
      const { de, ate } = periodo(), r = calcular(de, ate), c = S.catalogo.filter((x) => !E.loja || x.loja === E.loja);
      if (!c.length) return '<div class="vazio"><h2>Nenhum anúncio cadastrado</h2><p>Na Shopee, baixe a planilha de atualização em massa de "Informações de vendas" e importe aqui.</p><button class="forte" data-ir="importar">Importar anúncios</button></div>';
      const al = P.alertasCatalogo(c), kits = P.testeKits(c, r), an = [...new Map(c.map((x) => [`${x.loja}:${P.chave(x.nome)}`, x])).entries()], vend = new Set(r.anuncios.map((x) => x.id)), par = r.totais.pedidos ? an.filter(([id]) => !vend.has(id)) : [], qt = new Set(al.map((x) => x.loja + x.anuncio_id)).size;
      return `<section class="nums"><div><b>${nu(an.length)}</b><span>anúncios</span></div><div><b>${nu(c.length)}</b><span>variações</span></div><div><b>${nu(qt)}</b><span>anúncios com algo a corrigir</span></div><div><b>${r.totais.pedidos ? nu(par.length) : '–'}</b><span>sem venda no período</span></div></section>
        <section><h2>${al.length ? `${nu(qt)} ${qt === 1 ? 'anúncio' : 'anúncios'} para corrigir na loja` : 'Cadastro sem erros'}</h2><p>${al.length ? 'SKU errado baixa a peça errada do estoque. Preço fora de lógica aparece quando a promoção termina.' : 'SKU e preços estão coerentes.'}</p>${al.length ? `<div class="lista">${[...new Set(al.map((x) => `${x.loja}|${x.anuncio_id}`))].map((k) => { const g = al.filter((x) => `${x.loja}|${x.anuncio_id}` === k); return `<div><b>${esc(g[0].nome)}</b><span class="sub">${esc(nomeLoja(g[0].loja))}, nº ${esc(g[0].anuncio_id)}</span><ul>${g.map((x) => `<li>${esc(x.tipo)}: ${esc(x.texto)}</li>`).join('')}</ul></div>`; }).join('')}</div>` : ''}<p class="sub">Cadastro de ${dt(c.map((x) => x.atualizado).sort().pop())}. Descrição e fotos não são conferidas aqui.</p></section>
        <section><h2>Qual anúncio vende mais o mesmo kit</h2><p>${r.totais.pedidos ? `Vendas de ${dt(de)} a ${dt(ate)}. A margem já desconta Ads.` : 'Importe os pedidos para ver o vencedor de cada kit.'}</p>${kits.map((k) => { const tot = k.ofertas.reduce((a, x) => a + x.kits, 0); return `<details${tot && k === kits[0] ? ' open' : ''}><summary>${esc(k.nome)} (${k.ofertas.length} anúncios${tot ? `, ${nu(tot)} vendas` : ''})</summary>${tabela(['Anúncio', 'Vendas', 'Parte', 'Faturamento', 'Margem final'], k.ofertas.map((x, i) => linha([`${esc(x.nome)}${tot && !i ? ' <span class="selo A">vende mais</span>' : ''}`, nu(x.kits), tot ? pc((x.kits / tot) * 100) : '–', rs(x.vendas), pc(x.margem)])))}</details>`; }).join('')}</section>
        ${par.length ? `<section><h2>${nu(par.length)} ${par.length === 1 ? 'anúncio não vendeu' : 'anúncios não venderam'}</h2>${tabela(['Anúncio', 'Loja'], par.map(([, x]) => linha([esc(x.nome), esc(nomeLoja(x.loja))])))}</section>` : ''}`;
    },
    dre() {
      const d = montarDre(E.ano, E.loja);
      if (!d.meses.length) return `<div class="vazio"><h2>Sem dados em ${esc(E.ano)}</h2><p>Importe os pedidos ou cadastre despesas para montar a DRE.</p><button class="forte" data-ir="importar">Importar relatório</button></div>`;
      const base = d.linhas[0].total, f = d.linhas.at(-1), i = f.valores.indexOf(Math.max(...f.valores));
      return `<section><h2>Resultado de ${esc(E.ano)}: ${rs(f.total)}</h2><p>${d.meses.length > 1 ? `Melhor mês: ${mesNome(d.meses[i])}, com ${rs(f.valores[i])}. ` : ''}${esc(nomeLoja(E.loja))}${E.loja ? '. Despesas gerais, sem loja definida, não entram nesta visão.' : ''}</p><div class="form"><button data-baixar="dre">Baixar planilha</button></div>
        <div class="scroll"><table><thead><tr><th class="name">DRE gerencial</th>${d.meses.map((m) => `<th>${mesNome(m)}</th>`).join('')}<th>Total</th><th>% da receita</th></tr></thead><tbody>${d.linhas.map((l) => { const v = (x) => (l.tipo === 'menos' ? (x ? '−' + rs(x) : '–') : x < 0 ? `<span class="ruim">${rs(x)}</span>` : rs(x)); return linha([esc(l.nome), ...l.valores.map(v), v(l.total), base ? pc((l.total / base) * 100) : '–'], ['menos', 'mais'].includes(l.tipo) ? '' : l.tipo === 'final' ? 'final' : 'total'); }).join('')}</tbody></table></div>
        <p class="sub">A venda entra no mês em que o pedido foi feito, e a despesa no mês da data informada. É uma visão gerencial; não substitui a contabilidade.</p></section>`;
    },
    precos() {
      const { de, ate } = periodo(), r = calcular(de, ate), x = E.preco, rg = regra(), op = operacao(), l = (E.tp = montarPrecos(r, E.loja)), vs = l.flatMap((a) => a.vars), cont = (st) => vs.filter((v) => v.status === st).length, promo = cont('sem venda'), comVenda = vs.length - promo - cont('sem custo');
      x.margem ??= P.minimaDe(rg, 'A', x.tam);
      const campo = (id, t, v) => `<label>${t}<input data-sim="${id}" inputmode="decimal" value="${esc(v ? nu(v, 2) : '')}"></label>`, rgc = (k, t) => `<label>${t}<input data-regra="${k}" data-vig="1" inputmode="decimal" value="${esc(nu(rg[k], 2))}"></label>`;
      return `<section><h2>${comVenda ? `${nu(cont('pode'))} de ${nu(comVenda)} variações vendidas podem dar desconto` : 'Até onde cada produto pode baixar'}</h2>
        ${l.length ? `<p>O preço mínimo já cobre peças, taxas, imposto, embalagem e ${rs(op.valor)} de operação por venda. A margem é antes do Ads.</p><div class="nums" style="margin-bottom:18px"><div><b class="bom">${nu(cont('pode'))}</b><span>podem dar desconto</span></div><div><b>${nu(cont('limite'))}</b><span>já no limite</span></div><div><b class="ruim">${nu(cont('abaixo'))}</b><span>abaixo da mínima</span></div><div><b>${nu(promo)}</b><span>sem venda no período</span></div><div><b>${nu(cont('sem custo'))}</b><span>sem custo ou SKU</span></div></div>
        ${promo ? '<div class="aviso">Onde aparece "preço cheio", ainda não há venda no período e o valor é o de cadastro, sem a promoção. Nesses casos, compare o preço da promoção com o preço mínimo. O sistema só sugere desconto e ROAS quando conhece o preço vendido.</div>' : ''}
        <div class="form"><label>Buscar anúncio<input id="busca-p" type="search" value="${esc(E.buscaP)}"></label><button data-baixar="precos">Baixar planilha</button></div>
        <div class="scroll"><table><thead><tr><th class="name">Anúncio</th>${COLS_P.map((c) => `<th>${c}</th>`).join('')}</tr></thead><tbody id="tab-p">${linhasPrecos()}</tbody></table></div><p class="sub">ROAS mínimo deixa ${pc(rg.sobra_min)} depois do Ads. ROAS ideal deixa ${pc(rg.sobra_ideal)}. Valem para a venda que veio do Ads.</p>` : '<p>Importe a planilha de anúncios ou os pedidos para montar a tabela.</p><button class="forte" data-ir="importar">Importar</button>'}</section>
        <section><h2>Regras que os agentes seguem</h2><p>Os agentes só sugerem, e você aprova. Nenhuma sugestão passa do preço mínimo.</p>${tabela(['Margem mínima antes de Ads', 'Curva A (%)', 'Curva B (%)', 'Curva C (%)'], (rg.margens || []).map((g, j) => linha([`Tamanho ${g.tams.length > 2 ? `${g.tams[0]} ao ${g.tams.at(-1)}` : g.tams.join(' e ')}${g.tams.includes(conf().isca) ? ' (isca)' : ''}`, ...['A', 'B', 'C'].map((k) => `<input aria-label="Margem ${k}, tamanhos ${g.tams.join(' ')}" data-marg="${j}/${k}" inputmode="decimal" value="${nu(g[k], 2)}">`)])))}
        <div class="form" style="margin-top:18px">${rgc('sobra_min', 'Precisa sobrar depois do Ads (%)')}${rgc('sobra_ideal', 'Ideal que sobre depois do Ads (%)')}</div><p class="sub">Operação por venda: ${op.pedidos ? `${rs(op.despesas)} de despesas nos últimos 30 dias, divididos por ${nu(op.pedidos)} pedidos` : 'será calculada quando houver pedidos e despesas'}.</p></section>
        <section><h2>Calcular preço de um kit</h2><p>Monte o kit e veja o menor preço que atinge a margem, já com taxas, imposto de ${pc(rg.imposto)}, embalagem de ${rs(rg.embalagem)} e operação.</p>
        <div class="form">${P.PRODUTOS.map((p) => campo('kit.' + p.id, `${p.nome} (peças)`, x.kit[p.id])).join('')}<label>Tamanho<select data-sim="tam">${opts(P.TAMANHOS.map((t) => [t, t]), x.tam)}</select></label><label>Onde vai vender<select data-sim="canal">${opts(Object.entries(CANAIS), x.canal)}</select></label>${campo('margem', 'Margem desejada (%)', x.margem)}${campo('ads', 'Ads (% do preço)', x.ads)}${campo('afiliado', 'Afiliado (% do preço)', x.afiliado)}${campo('preco', 'Testar um preço (R$)', x.preco)}</div><div id="sim">${simulacao()}</div></section>
        ${S.precos.length ? `<section><h2>Preços salvos</h2>${tabela(['Kit', 'Canal', 'Tamanho', 'Preço', 'Sobra', 'Margem', 'Data', ''], [...S.precos].reverse().map((p) => linha([esc(p.nome), esc(CANAIS[p.canal]), esc(p.tamanho), rs(p.preco), cor(p.sobra), pc(p.margem), dt(p.criado_em), `<button class="leve" data-apaga="precos/${esc(p.id)}">Apagar</button>`])))}</section>` : ''}`;
    },
    custos() {
      const c = conf(), dRef = E.desde === SEMPRE ? SEMPRE : E.desde, g = regra(dRef), { de, ate } = periodo(), rc = calcular(de, ate), sem = rc.semCusto;
      const val = (p, t) => { const x = P.vigente(S.custos.filter((k) => k.produto === p && k.tamanho === t), dRef); return x ? nu(x.valor, 2) : ''; };
      const campo = (k, t, v) => `<label>${t}<input data-regra="${k}" inputmode="decimal" value="${esc(nu(v, 2))}"></label>`, cc = (k, t, v) => `<label>${t}<input data-conf="${k}" inputmode="decimal" value="${esc(v)}"></label>`;
      const hist = [...S.custos.filter((x) => x.desde !== SEMPRE).map((x) => ({ d: x.desde, t: `${(P.PRODUTOS.find((p) => p.id === x.produto) || {}).nome}${x.tamanho ? ' tamanho ' + x.tamanho : ''}: ${rs(x.valor)}`, k: `custos/${x.produto}/${x.tamanho}/${x.desde}` })), ...S.regras.filter((x) => x.desde !== SEMPRE).map((x) => ({ d: x.desde, t: `Imposto ${pc(x.imposto)}, embalagem ${rs(x.embalagem)}`, k: `regras/${x.desde}` }))].sort((a, b) => b.d.localeCompare(a.d));
      return `<section><h2>Custos e impostos</h2><p>Quando um custo mudar, escolha a data da mudança antes de digitar. As vendas anteriores continuam com o custo antigo. Cada campo salva ao sair.</p>
        <div class="form"><label>Os valores abaixo valem<select id="c-modo">${opts([['sempre', 'Desde sempre'], ['data', 'A partir de uma data']], E.desde === SEMPRE ? 'sempre' : 'data')}</select></label>${E.desde === SEMPRE ? '' : `<label>A partir de<input type="date" id="c-desde" value="${esc(E.desde)}"></label>`}</div>
        <div class="scroll"><table><thead><tr><th class="name">Custo por peça</th><th>Geral</th>${P.TAMANHOS.map((t) => `<th>Tam. ${t}</th>`).join('')}</tr></thead><tbody>${P.PRODUTOS.map((p) => linha([p.nome, ...['', ...P.TAMANHOS].map((t) => `<input aria-label="${p.nome} ${t || 'geral'}" data-custo="${p.id}" data-tam="${t}" inputmode="decimal" value="${val(p.id, t)}">`)])).join('')}</tbody></table></div><p class="sub">Tamanho em branco usa o custo geral.</p>
        <div class="form">${campo('imposto', 'Imposto (%)', g.imposto)}${campo('embalagem', 'Embalagem por pedido (R$)', g.embalagem)}</div><p class="sub">As margens mínimas ficam na aba <a href="#precos">Precificação</a>.</p>
        ${hist.length ? `<details><summary>Mudanças registradas (${hist.length})</summary>${tabela(['Mudança', 'A partir de', ''], hist.map((h) => linha([esc(h.t), dt(h.d), `<button class="leve" data-apaga="${esc(h.k)}">Apagar</button>`])))}</details>` : ''}</section>
        <section><h2>Despesas</h2><p>Funcionários, aluguel, sistemas, afiliados e o que mais sair do caixa. Tudo aqui entra na DRE. Não repita Ads, a embalagem já cobrada por pedido nem o que já vem no extrato do banco.</p>
        <form id="form-desp" class="form"><label>Nome<input id="x-nome" required maxlength="80"></label><label>Categoria<select id="x-cat">${opts(P.CATEGORIAS.map((k) => [k, k]))}</select></label><label>Valor (R$)<input id="x-valor" inputmode="decimal" required></label><label>Repete?<select id="x-tipo">${opts([['mensal', 'Todo mês'], ['unica', 'Uma vez']])}</select></label><label>Data ou início<input type="date" id="x-data" value="${hoje()}" required></label><label>Loja<select id="x-loja">${lojasOpt('', 'Geral, todas')}</select></label><button class="forte">Adicionar despesa</button></form>
        ${S.despesas.length ? tabela(['Despesa', 'Categoria', 'Valor', 'Quando', 'Loja', ''], S.despesas.map((x) => linha([esc(x.nome), esc(x.categoria), rs(x.valor), x.tipo === 'unica' ? dt(x.data) : `mensal, desde ${mesNome(x.data)}${x.ate ? ` até ${mesNome(x.ate)}` : ''}`, x.loja ? esc(nomeLoja(x.loja)) : 'Geral', `${x.tipo === 'mensal' && !x.ate ? `<button class="leve" data-encerra="${esc(x.id)}">Encerrar</button>` : ''}<button class="leve" data-apaga="despesas/${esc(x.id)}">Apagar</button>`]))) : '<p class="sub">Nenhuma despesa cadastrada.</p>'}</section>
        <section><h2>Gasto com Ads</h2><p>Preencha à mão ou importe o relatório de Ads. Não faça os dois para o mesmo período.</p><form id="form-ads" class="form"><label>Loja<select id="a-loja">${lojasOpt(E.loja || 'shopee1')}</select></label><label>De<input type="date" id="a-de" required></label><label>Até<input type="date" id="a-ate" required></label><label>Gasto (R$)<input id="a-gasto" inputmode="decimal" required></label><label>Vendas geradas (R$)<input id="a-vendas" inputmode="decimal"></label><label>Vendas por Ads (quantidade)<input id="a-conv" inputmode="numeric"></label><button class="forte">Adicionar gasto</button></form>
        ${S.ads.length ? `<details><summary>${nu(S.ads.length)} lançamentos de Ads</summary>${tabela(['Anúncio', 'Período', 'Gasto', 'Loja', ''], [...S.ads].reverse().slice(0, 100).map((x) => linha([esc(x.nome || 'Loja inteira'), `${dt(x.de)} a ${dt(x.ate)}`, rs(x.gasto), esc(nomeLoja(x.loja)), `<button class="leve" data-apaga="ads/${esc(x.id)}">Apagar</button>`])))}</details>` : ''}</section>
        <section><h2>Campanhas</h2><p>Cadastre só o custo de campanha que não vem no relatório de pedidos, como uma comissão extra por participar. O que já vem no arquivo é descontado sozinho; repetir aqui contaria duas vezes.</p><form id="form-camp" class="form"><label>Campanha<input id="k-nome" required maxlength="80"></label><label>Loja<select id="k-loja">${lojasOpt(E.loja || 'shopee1')}</select></label><label>Anúncio<select id="k-an">${opts([['', 'Todos da loja'], ...rc.anuncios.map((x) => [x.id, `${x.nome} (${nomeLoja(x.loja)})`])])}</select></label><label>De<input type="date" id="k-de" required></label><label>Até<input type="date" id="k-ate" required></label><label>Custo sobre a venda (%)<input id="k-pct" inputmode="decimal"></label><label>Custo fixo por unidade (R$)<input id="k-fixo" inputmode="decimal"></label><button class="forte">Adicionar campanha</button></form>
        ${S.campanhas.length ? tabela(['Campanha', 'Loja', 'Anúncio', 'Período', 'Custo', ''], [...S.campanhas].reverse().map((x) => linha([esc(x.nome), esc(nomeLoja(x.loja)), x.anuncio ? esc(x.anuncio.split(':').pop().replace(/-/g, ' ')) : 'Todos', `${dt(x.de)} a ${dt(x.ate)}`, [+x.pct ? pc(x.pct) : '', +x.fixo ? `${rs(x.fixo)} por unidade` : ''].filter(Boolean).join(' + '), `<button class="leve" data-apaga="campanhas/${esc(x.id)}">Apagar</button>`]))) : ''}</section>
        ${sem.length ? `<section><h2>Variações sem custo</h2><p>Não reconheci estes SKUs no período. Informe o custo total do kit.</p>${tabela(['Anúncio', 'SKU', 'Vendas', 'Custo do kit'], sem.map((x) => linha([esc(x.nome), esc(x.sku || 'sem SKU'), rs(x.vendas), x.sku ? `<input aria-label="Custo de ${esc(x.sku)}" data-sku="${esc(x.sku)}" inputmode="decimal">` : 'Cadastre um SKU na loja'])))}</section>` : ''}
        <section><h2>Taxas dos marketplaces</h2><p>Usadas na precificação e quando o relatório não traz a taxa cobrada. Vieram de guias de terceiros de dezembro de 2026: confira com a sua conta. No Mercado Livre, a taxa fixa considera anúncio Clássico e pacote de até 1 kg.</p>${S.taxas.map((x) => `<details><summary>${esc(CANAIS[x.canal])}</summary>${tabela(['Preço', 'Percentual (%)', 'Fixo (R$)'], x.faixas.map((f, i) => linha([`${i ? `de ${rs(x.faixas[i - 1].ate)} ` : ''}${f.ate === null ? 'em diante' : `até ${rs(f.ate - 0.01)}`}`, ...['pct', 'fixo'].map((k) => `<input aria-label="${CANAIS[x.canal]} faixa ${i + 1} ${k}" data-taxa="${x.canal}/${i}/${k}" inputmode="decimal" value="${nu(f[k], 2)}">`)])))}</details>`).join('')}</section>
        <section><h2>Metas e curva</h2><div class="form">${cc('meta', 'Meta média por mês (R$)', nu(c.meta))}${cc('ano', 'Ano da meta', c.ano)}${cc('corte_a', 'Curva A até (% das vendas)', c.corte_a)}${cc('corte_b', 'Curva B até (% das vendas)', c.corte_b)}${cc('isca', 'Tamanho isca', c.isca)}</div></section>`;
    },
    estoque() {
      const { de, ate } = periodo(), c = coberturaAtual(de, ate), l = Object.values(c).filter((x) => x.repor30 > 0).sort((a, b) => a.dias - b.dias);
      return `<section><h2>Estoque por peça e tamanho</h2><p>Importe a planilha de estoque do UpSeller ou digite as peças aqui. Depois disso, o sistema desconta as vendas importadas dos dias seguintes e mostra quanto resta e quanto dura, no ritmo de ${dt(de)} a ${dt(ate)}.</p><div class="scroll"><table><thead><tr><th class="name">Produto</th>${P.TAMANHOS.map((t) => `<th>Tam. ${t}</th>`).join('')}</tr></thead><tbody>${P.PRODUTOS.map((p) => linha([p.nome, ...P.TAMANHOS.map((t) => { const x = c[`${p.id}|${t}`], tem = x && x.contado !== null; return `<input aria-label="Estoque de ${p.nome} tamanho ${t}" data-est="${p.id}" data-tam="${t}" inputmode="numeric" value="${tem ? x.contado : ''}"><span class="sub">${tem ? `restam ${nu(x.restante)}<br><span class="${x.dias !== null && x.dias < 15 ? 'ruim' : ''}">${x.dias === null ? 'sem vendas' : `${nu(x.dias)} dias`}</span>` : '–'}</span>`; })])).join('')}</tbody></table></div><p class="sub">Vermelho: menos de 15 dias. O ritmo soma todas as lojas. Produção nova só entra quando você importa ou digita de novo.</p></section>
        ${l.length ? `<section><h2>Produzir ${nu(l.reduce((a, x) => a + x.repor30, 0))} peças para cobrir 30 dias</h2>${tabela(['Peça', 'Restam', 'Saem por dia', 'Duram', 'Produzir', 'Contado em'], l.map((x) => linha([`${esc(nomeProduto(x.produto))}, tamanho ${esc(x.tamanho)}`, nu(x.restante), nu(x.porDia, 1), `<span class="${x.dias < 15 ? 'ruim' : ''}">${nu(x.dias)} dias</span>`, nu(x.repor30), dt(x.em)])))}</section>` : ''}`;
    },
    importar() {
      const ms = [...new Set(S.resumo_mensal.map((x) => x.mes))].sort().reverse();
      return `<section><h2>Importar arquivo</h2><p>O sistema reconhece o tipo do arquivo. Pode ser uma semana, uma quinzena ou o mês inteiro. O que já entrou não é somado de novo. A exceção é o Ads: se o período repetir, o sistema avisa antes.</p>${tabela(['Arquivo', 'Atualiza'], [['Pedidos da loja', 'Painel, vendas e DRE'], ['Shopee Ads por anúncio', 'ROAS e lucro por venda'], ['Repasses da loja (Renda)', 'Fluxo de caixa'], ['Extrato do banco, OFX ou CSV', 'Fluxo de caixa e despesas da DRE'], ['Estoque do UpSeller, por peça', 'Estoque'], ['Planilha de anúncios da loja', 'Precificação e Anúncios']].map(linha))}<div class="form" style="margin-top:18px"><label>Loja<select id="i-loja">${lojasOpt(E.loja || 'shopee1')}</select></label><label>Arquivo<input type="file" id="i-arq" accept=".xlsx,.xls,.csv,.ofx"></label></div><p class="sub">Nome, CPF, telefone e endereço dos compradores não são gravados. Ficam só o número do pedido, a cidade e o estado. Do extrato, números de documento são removidos da descrição, mas nomes de quem pagou ou recebeu continuam.</p><div id="i-previa"></div></section>
        ${ms.length ? `<section><h2>O que já está no sistema</h2>${tabela(['Mês', ...S.lojas.map((l) => esc(l.nome))], ms.map((m) => linha([mesNome(m), ...S.lojas.map((l) => { const x = S.resumo_mensal.find((y) => y.mes === m && y.loja === l.id); return x ? `${rs0(x.vendas)}<br><span class="sub">${nu(x.pedidos)} pedidos, dia ${+x.de.slice(8)} a ${+x.ate.slice(8)}</span>` : '–'; })])))}</section>` : ''}
        <section><h2>Arquivos importados</h2>${S.importacoes.length ? `<p class="sub">Apagar remove os dados que vieram por último daquele arquivo. O estoque só muda com uma nova contagem.</p>${tabela(['Arquivo', 'Loja', 'Tipo', 'Período', 'Registros', ''], [...S.importacoes].reverse().map((x) => linha([esc(x.arquivo), x.loja ? esc(nomeLoja(x.loja)) : '–', P.TIPOS[x.tipo] || x.tipo, x.de === x.ate ? dt(x.de) : `${dt(x.de)} a ${dt(x.ate)}`, nu(x.registros), x.tipo === 'estoque' ? '' : `<button class="leve" data-apaga="importacoes/${esc(x.id)}">Apagar dados</button>`])))}` : '<p class="sub">Nenhum arquivo importado ainda.</p>'}</section>`;
    },
  };
  const COLS_AN = ['Curva', 'Kits', 'Faturamento', 'Sobra por venda', 'Margem final', 'Antes de Ads', 'Mínima', 'Estoque', 'Por dia', 'Por quinzena', 'Por mês', 'Preço médio', 'Ads', 'Sobra total', 'Cancelados', 'Devolvidos'];
  const COLS_P = ['Curva', 'Preço', 'Margem', 'Mínima', 'Preço mínimo', 'Pode baixar', 'ROAS mínimo', 'ROAS ideal', 'ROAS atual', 'Custo das peças', 'Taxa', 'Vendas'];
  function linhasPrecos() {
    const q = P.norm(E.buscaP), rm = (v, ok) => (v === null ? (ok ? '<span class="sub">sem espaço para Ads</span>' : '–') : nu(v, 1)), mg = (y) => (y.margem !== null && y.margem < y.minima ? `<span class="ruim">${pc(y.margem)}</span>` : pc(y.margem)), pr = (y) => `${rs(y.preco)}${y.base === 'cadastro' ? '<br><span class="sub">preço cheio</span>' : ''}`;
    return E.tp.filter((a) => !q || P.norm(a.nome).includes(q)).map((a) => linha([`<button class="leve" style="text-align:left" data-abrep="${esc(a.id)}" aria-expanded="${E.abertoP === a.id}">${esc(a.nome)}</button>${E.loja ? '' : `<br><span class="sub">${esc(nomeLoja(a.loja))}</span>`}`, `<span class="selo ${a.curva}">${a.curva}</span>`, pr(a), mg(a), pc(a.minima), '–', `${a.podem ? `<span class="bom">${a.podem} ${a.podem === 1 ? 'pode' : 'podem'}</span>` : ''}${a.abaixo ? `${a.podem ? '<br>' : ''}<span class="ruim">${a.abaixo} abaixo</span>` : ''}` || '–', rm(a.roasMin, a.base === 'vendido'), rm(a.roasIdeal, a.base === 'vendido'), a.roas === null ? '–' : `<span class="${a.roasMin === null || a.roas < a.roasMin ? 'ruim' : 'bom'}">${nu(a.roas, 1)}</span>`, '–', '–', nu(a.kits)]) +
      (E.abertoP === a.id ? a.vars.map((v) => linha([`${esc(v.nome)}${v.evitar.length ? `<br><span class="sub">evite ${v.evitar.map((e) => `de ${rs(e.de)} a ${rs(e.ate)}`).join(' e ')}</span>` : ''}`, '', pr(v), mg(v), pc(v.minima), rs(v.precoMinimo), v.status === 'pode' ? `<span class="bom">até ${pc(v.desconto)}</span>` : v.status === 'abaixo' ? '<span class="ruim">não, está abaixo</span>' : v.status === 'limite' ? 'no limite' : v.status === 'sem venda' ? '<span class="sub">sem venda</span>' : 'falta custo ou SKU', rm(v.roasMin, v.kits && v.sobra !== null), rm(v.roasIdeal, v.kits && v.sobra !== null), '', rs(v.custo), rs(v.taxa), nu(v.kits)], 'filho')).join('') : '')).join('') || `<tr><td class="name" colspan="${COLS_P.length + 1}">Nenhum anúncio com esse nome.</td></tr>`;
  }
  const nomeProduto = (id) => (P.PRODUTOS.find((p) => p.id === id) || { nome: id }).nome;
  const duracao = (e) => (!e ? '–' : `${e.dias === null ? '' : `<span class="${e.dias < 15 ? 'ruim' : ''}">${nu(e.dias)} dias</span><br>`}<span class="sub">${nu(e.kits)} kits</span>`);
  function linhasAnuncios(r) {
    const q = P.norm(E.busca), n = (y) => [nu(y.kits), rs(y.vendas), cor(y.sobraFinalPorVenda)], fim = (y) => [nu(y.porDia, 1), nu(y.porQuinzena, 1), nu(y.porMes), rs(y.precoMedio), y.ads ? rs(y.ads) : '–', cor(y.sobraFinal)], m = (v, ruim) => (ruim ? `<span class="ruim">${pc(v)}</span>` : pc(v));
    return r.anuncios.filter((x) => !q || P.norm(x.nome).includes(q)).map((x) => {
      const est = x.tams.map((v) => P.estoqueDaVariacao(v, r.cob)), pior = est.filter((e) => e && e.dias !== null).sort((a, b) => a.dias - b.dias)[0], baixo = (y) => y.margem !== null && y.minima !== null && y.margem < y.minima;
      return linha([`<button class="leve" style="text-align:left" data-abre="${esc(x.id)}" aria-expanded="${E.aberto === x.id}">${esc(x.nome)}</button>${E.loja ? '' : `<br><span class="sub">${esc(nomeLoja(x.loja))}</span>`}`, `<span class="selo ${x.curva}">${x.curva}</span>`, ...n(x), pc(x.margemFinal), m(x.margem, baixo(x)), pc(x.minima), pior ? `<span class="${pior.dias < 15 ? 'ruim' : ''}">${nu(pior.dias)} dias</span><br><span class="sub">a que acaba antes</span>` : '–', ...fim(x), nu(x.cancelados), nu(x.devolvidos)]) +
        (E.aberto === x.id ? x.tams.map((t, i) => linha([`${esc(t.nome)}${t.isca ? ' (isca)' : ''}`, '', ...n(t), pc(t.margemFinal), m(t.margem, baixo(t)), pc(t.minima), duracao(est[i]), ...fim(t), '', ''], 'filho')).join('') + `<tr class="filho"><td class="name detalhe" colspan="${COLS_AN.length + 1}">${contaDaVenda(x)}<label>Curva deste anúncio<select data-curva="${esc(x.id)}">${opts([['', 'Automática'], ['A', 'A'], ['B', 'B'], ['C', 'C']], S.anuncios.find((y) => y.chave === x.id)?.curva || '')}</select></label></td></tr>` : '');
    }).join('') || `<tr><td class="name" colspan="${COLS_AN.length + 1}">Nenhum anúncio com esse nome.</td></tr>`;
  }
  // Conta media de uma venda do anuncio, com e sem Ads.
  function contaDaVenda(x) {
    const p = x.precoMedio, u = (k) => x[k] / x.kits;
    if (x.sobraPorVenda === null) return '<p>Cadastre o custo deste kit em Custos e despesas para ver quanto sobra.</p>';
    const itens = [['Preço médio', p, 'ini'], ['Incentivo', u('incentivo'), 'mais'], ['Comissão', u('comissao'), 'menos'], ['Serviço, fixa e envio', u('servico'), 'menos'], ['Cupom', u('cupom'), 'menos'], ['Campanhas', u('campanha'), 'menos'], ['Imposto', u('imposto'), 'menos'], ['Custo das peças', x.custoKit, 'menos'], ['Embalagem', u('embalagem'), 'menos'], ['Ads', u('ads'), 'menos'], ['Sobra', x.sobraFinalPorVenda, 'fim']];
    return `<h3>De cada venda deste anúncio, em média</h3>${itens.filter((i) => i[1] || i[2] === 'fim').map(([a, v, c]) => barras([[a, v]], p, (y) => (c === 'menos' ? '−' : c === 'mais' ? '+' : '') + rs(y), c)).join('')}${x.custoAds === null ? '' : `<p><b>Venda sem Ads:</b> sobram ${cor(x.sobraPorVenda)}. <b>Venda que veio de Ads:</b> o Ads custa ${rs(x.custoAds)} e sobram ${cor(x.sobraComAds)}. ROAS ${nu(x.roas, 1)}.</p>`}`;
  }
  function filtraPedidos(r) { const q = P.norm(E.buscaPed); return r.ordens.filter((x) => !q || P.norm(`${x.id} ${x.itens.map((i) => i.a).join(' ')}`).includes(q)); }
  function tabelaPedidos(r) {
    const l = filtraPedidos(r), v = (n) => (n ? '−' + rs(n) : '–');
    if (!l.length) return '<p>Nenhum pedido encontrado.</p>';
    return `${tabela(['Pedido', 'Valor', 'Sobra', 'Margem', 'Comissão', 'Serviço e fixa', 'Cupom', 'Campanha', 'Ads', 'Imposto', 'Custo', 'Embalagem', 'Incentivo'], l.slice(0, E.nPed).map((x) => linha([`${x.itens.map((i) => `${esc(i.a)}<br><span class="sub">${i.q > 1 ? nu(i.q) + ' × ' : ''}${esc(i.r)}</span>`).join('<br>')}<br><span class="sub">${dt(x.data)}, ${esc(nomeLoja(x.loja))}, nº ${esc(x.id)}</span>${x.via_ads ? ' <span class="selo A">veio de Ads</span>' : ''}`, rs(x.valor), cor(x.sobra), pc(x.margem), v(x.comissao), v(x.servico) + (x.estimada ? '<br><span class="sub">taxas estimadas</span>' : ''), v(x.cupom), v(x.campanha), v(x.ads), v(x.imposto), x.custo === null ? 'sem custo' : v(x.custo), v(x.embalagem), x.incentivo ? '+' + rs(x.incentivo) : '–'])))}<p class="sub">Mostrando ${nu(Math.min(E.nPed, l.length))} de ${nu(l.length)} pedidos.</p>${l.length > E.nPed ? '<button id="mais-ped">Ver mais 50</button>' : ''}`;
  }

  // ---------- precificacao ----------
  function simulacao() {
    const x = E.preco, rg = regra(), op = operacao().valor, custoDe = P.custosEm(S.custos), pecas = Object.entries(x.kit).filter(([, n]) => n > 0);
    if (!pecas.length) return '<p>Informe quantas peças tem o kit.</p>';
    const custo = (t) => pecas.reduce((a, [p, n]) => a + custoDe(p, t, hoje()) * n, 0);
    if (pecas.some(([p]) => !custoDe(p, x.tam, hoje()))) return '<p class="ruim">Falta o custo de uma das peças em Custos e despesas.</p>';
    const o = (canal, t) => ({ custo: custo(t), faixas: (S.taxas.find((f) => f.canal === canal) || {}).faixas || [], imposto: rg.imposto, embalagem: +rg.embalagem + op, ads: x.ads, afiliado: x.afiliado });
    const min = P.precoPara(x.margem, o(x.canal, x.tam)), p = x.preco || min;
    const mostrado = p ? P.simular(p, o(x.canal, x.tam)) : null;
    E.simulado = mostrado;
    return `<div class="heroi"><div><p class="sub">Menor preço para ${pc(x.margem)} de margem, ${CANAIS[x.canal]}, tamanho ${x.tam}</p><p class="grande">${min ? rs(min) : 'Não atinge'}</p>${min ? '' : '<p>As taxas e percentuais não deixam espaço para essa margem.</p>'}${mostrado ? '<button class="forte" id="salva-preco">Salvar este preço</button>' : ''}</div>
      ${mostrado ? `<div><h3>Vendendo por ${rs(p)}</h3>${[['Custo das peças', mostrado.custo], ['Taxa do marketplace', mostrado.taxa], ['Imposto', mostrado.imposto], ['Embalagem e operação', mostrado.embalagem], ['Ads', mostrado.ads], ['Afiliado', mostrado.afiliado]].filter((y) => y[1]).map((y) => barras([y], p, (v) => '−' + rs(v), 'menos')).join('')}${barras([['Sobra', mostrado.sobra]], p, (v) => `${rs(v)} (${pc(mostrado.margem)})`, 'fim')}</div>` : ''}</div>
      <div class="duas" style="margin-top:28px"><div><h3>O mesmo kit em cada canal</h3>${tabela(['Canal', 'Preço mínimo', 'Sobra'], Object.keys(CANAIS).map((c) => { const m = P.precoPara(x.margem, o(c, x.tam)); return linha([CANAIS[c], m ? rs(m) : 'Não atinge', m ? cor(P.simular(m, o(c, x.tam)).sobra) : '–']); }))}</div>
      <div><h3>Por tamanho, com a margem da curva A</h3>${tabela(['Tamanho', 'Margem mínima', 'Custo', 'Preço mínimo', p ? `Margem a ${rs(p)}` : 'Margem'], P.TAMANHOS.map((t) => { const isca = t === conf().isca, alvo = isca ? 0 : P.minimaDe(rg, 'A', t), m = P.precoPara(alvo, o(x.canal, t)), s = p ? P.simular(p, o(x.canal, t)) : null; return linha([t + (isca ? ' (isca)' : ''), pc(alvo), rs(custo(t)), m ? rs(m) : 'Não atinge', s ? cor(s.margem, pc) : '–']); }))}</div></div>`;
  }

  // ---------- planilhas ----------
  const csv = (nome, ls) => {
    const cel = (v) => { const s = typeof v === 'number' ? String(v).replace('.', ',') : String(v ?? '').replace(/^[=+@-]/, "'$&"); return `"${s.replace(/"/g, '""')}"`; };
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + ls.map((l) => l.map(cel).join(';')).join('\r\n')], { type: 'text/csv' })); a.download = nome; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  };
  function baixar(q) {
    if (q === 'precos') return csv(`precos-${hoje()}.csv`, [['Anúncio', 'Loja', 'Curva', 'Variação', 'SKU', 'Custo', 'Preço', 'Base do preço', 'Margem %', 'Mínima %', 'Preço mínimo', 'Desconto máximo %', 'ROAS mínimo', 'ROAS ideal', 'Situação'], ...E.tp.flatMap((a) => a.vars.map((v) => [a.nome, nomeLoja(a.loja), a.curva, v.nome, v.sku, v.custo ?? '', v.preco ?? '', v.base === 'vendido' ? 'média vendida' : 'preço cheio', v.margem ?? '', v.minima, v.precoMinimo ?? '', v.desconto, v.roasMin ?? '', v.roasIdeal ?? '', v.status]))]);
    if (q === 'dre') { const d = montarDre(E.ano, E.loja); return csv(`dre-${E.ano}.csv`, [['DRE gerencial', ...d.meses.map(mesNome), 'Total'], ...d.linhas.map((l) => [l.nome, ...[...l.valores, l.total].map((v) => (l.tipo === 'menos' && v ? -v : v))])]); }
    const { de, ate } = periodo(), r = calcular(de, ate, E.loja, q === 'pedidos');
    if (q === 'pedidos') return csv(`pedidos-${de}-a-${ate}.csv`, [['Pedido', 'Data', 'Loja', 'Itens', 'Veio de Ads', 'Valor', 'Incentivo', 'Comissão', 'Serviço e fixa', 'Cupom', 'Campanha', 'Imposto', 'Ads', 'Custo', 'Embalagem', 'Sobra', 'Margem %'], ...filtraPedidos(r).map((x) => [x.id, dt(x.data), nomeLoja(x.loja), x.itens.map((i) => `${i.q}x ${i.a} (${i.r})`).join(' | '), x.via_ads === null ? '' : x.via_ads ? 'Sim' : 'Não', x.valor, x.incentivo, x.comissao, x.servico, x.cupom, x.campanha, x.imposto, x.ads, x.custo ?? '', x.embalagem, x.sobra ?? '', x.margem ?? ''])]);
    csv(`vendas-${de}-a-${ate}.csv`, [['Anúncio', 'Loja', 'Curva', 'Variação', 'Kits', 'Faturamento', 'Preço médio', 'Comissão', 'Serviço e fixa', 'Cupom', 'Campanha', 'Imposto', 'Ads', 'Custo', 'Sobra', 'Sobra por venda', 'Margem %'], ...r.anuncios.flatMap((x) => x.tams.map((t) => [x.nome, nomeLoja(x.loja), x.curva, t.nome, t.kits, t.vendas, t.precoMedio, t.comissao, t.servico, t.cupom, t.campanha, t.imposto, t.ads, t.custo, t.sobraFinal, t.sobraFinalPorVenda, t.margemFinal]))]);
  }

  // ---------- importacao ----------
  const carregarXlsx = () => (globalThis.XLSX ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js'; s.onload = ok; s.onerror = () => no(new Error('leitor')); document.head.append(s); }));
  async function abrirArquivo(f) {
    $('#i-previa').innerHTML = '<p>Lendo o arquivo…</p>';
    try {
      const buf = await f.arrayBuffer(), texto = () => { try { return new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch { return new TextDecoder('windows-1252').decode(buf); } };
      if (/\.ofx$/i.test(f.name)) { const o = P.lerOfx(texto()); if (!o.itens.length) throw new Error('vazio'); arquivo = { nome: f.name, tipo: 'extrato', ofx: true, r: o }; return previa(); }
      await carregarXlsx();
      let wb, melhor = null;
      if (/\.csv$/i.test(f.name)) {
        const t = texto();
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
  const contas = () => [...new Set(S.extrato.map((x) => x.conta))].sort();
  const novosDoExtrato = (conta) => { const tem = new Set(S.extrato.filter((x) => x.conta === conta).map((x) => x.chave)); return arquivo.r.itens.filter((x) => !tem.has(x.chave)); };
  function previa() {
    const { linhas, tipo, h, ofx } = arquivo, campos = ofx ? [] : P.CAMPOS[tipo], falta = ofx ? [] : P.camposFaltando(tipo, h.mapa), le = (f) => (arquivo.r = f(linhas, h.linha, h.mapa)), bloco = (a, b) => `<div class="aviso"><b>${a}</b>${b ? '<br>' + b : ''}</div>`, semData = (r) => (r.semData ? `<br>${nu(r.semData)} linhas sem data legível ficam de fora.` : '');
    let res = '', ok = !falta.length;
    if (ok && tipo === 'pedidos') {
      const r = le(P.lerPedidos), v = r.pedidos.filter((p) => p.status === 'valido');
      ok = r.pedidos.length > 0;
      if (ok) res = bloco(`${nu(r.pedidos.length)} pedidos de ${dt(r.de)} a ${dt(r.ate)}`, `${nu(v.length)} válidos, somando ${rs(v.reduce((a, p) => a + p.itens.reduce((s, i) => s + i.v, 0), 0))}. Confira se bate com o marketplace antes de importar.${semData(r)}`);
    } else if (ok && tipo === 'ads') {
      const l = le(P.lerAds); ok = l.length > 0;
      if (ok) res = bloco(`${nu(l.length)} anúncios, ${rs(l.reduce((s, x) => s + x.gasto, 0))} de gasto`) + '<div class="form"><label>Relatório de<input type="date" id="i-de"></label><label>até<input type="date" id="i-ate"></label></div>';
    } else if (ok && tipo === 'repasses') {
      const r = le(P.lerRepasses); ok = r.itens.length > 0;
      if (ok) res = bloco(`${nu(r.itens.length)} repasses de ${dt(r.de)} a ${dt(r.ate)}`, `Total de ${rs(r.itens.reduce((a, x) => a + x.valor, 0))}. Confira com a tela de Renda.${semData(r)}`);
    } else if (ok && tipo === 'catalogo') {
      const l = le(P.lerCatalogo); ok = l.length > 0;
      if (ok) res = bloco(`${nu(new Set(l.map((x) => x.anuncio_id)).size)} anúncios e ${nu(l.length)} variações`, 'Substitui o cadastro anterior desta loja no sistema. Use a planilha com todos os anúncios. Nada muda na loja.');
    } else if (ok && tipo === 'estoque') {
      const r = le(P.lerEstoque); ok = r.itens.length > 0;
      if (ok) res = bloco(`${nu(r.itens.reduce((a, x) => a + x.qtd, 0))} peças em ${nu(r.itens.length)} combinações de produto e tamanho`, r.fora.length ? `${nu(r.fora.length)} ${r.fora.length === 1 ? 'linha fica' : 'linhas ficam'} de fora, por serem kit ou por eu não reconhecer a peça e o tamanho: ${esc(r.fora.slice(0, 8).join(', '))}${r.fora.length > 8 ? '…' : ''}` : '') + tabela(['Peça', ...P.TAMANHOS.map((t) => 'Tam. ' + t)], P.PRODUTOS.map((p) => linha([p.nome, ...P.TAMANHOS.map((t) => { const x = r.itens.find((y) => y.produto === p.id && y.tamanho === t); return x ? nu(x.qtd) : '–'; })]))) + `<div class="form" style="margin-top:18px"><label>Estoque do dia<input type="date" id="i-de" value="${hoje()}" max="${hoje()}"></label></div>`;
    } else if (ok) {
      const r = ofx ? arquivo.r : le(P.lerExtrato), soma = (f) => r.itens.filter(f).reduce((a, x) => a + x.valor, 0); ok = r.itens.length > 0;
      if (ok) res = bloco(`${nu(r.itens.length)} lançamentos de ${dt(r.de)} a ${dt(r.ate)}`, `Entradas de ${rs(soma((x) => x.valor > 0))} e saídas de ${rs(-soma((x) => x.valor < 0))}. Confira com o banco.${semData(r)}`) + `<div class="form"><label>Nome da conta<input id="i-conta" list="l-contas" maxlength="40" placeholder="Ex.: Itaú empresa" value="${esc(contas()[0] || '')}"></label><datalist id="l-contas">${contas().map((c) => `<option value="${esc(c)}">`).join('')}</datalist></div><p class="sub">Use sempre o mesmo nome e o mesmo formato (OFX ou CSV) para cada conta. Assim o sistema reconhece o que já entrou.</p>`;
    }
    if (!falta.length && !ok) res = '<div class="aviso">Nenhuma linha legível neste arquivo. Confira o tipo e as colunas.</div>';
    $('#i-previa').innerHTML = `${ofx ? '' : `<div class="form"><label>Tipo de arquivo<select id="i-tipo">${opts(Object.entries(P.TIPOS), tipo)}</select></label></div>`}${falta.length ? `<div class="aviso ruim">Escolha a coluna de: ${falta.map((c) => c.nome.toLowerCase()).join(', ')}.</div>` : res}${ofx ? '' : `<details${falta.length || !ok ? ' open' : ''}><summary>Conferir colunas</summary><div class="form">${campos.map((c) => `<label>${c.nome}${c.obrig ? ' *' : ''}<select data-col="${c.id}">${opts([['', 'Não tem'], ...h.cab.map((x, i) => [i, x || `Coluna ${i + 1}`])], h.mapa[c.id] ?? '')}</select></label>`).join('')}</div></details>`}<button class="forte" id="i-ok"${ok ? '' : ' disabled'}>Importar</button> <span id="i-prog"></span>`;
  }
  async function importar() {
    const a = arquivo, tipo = a.tipo, semLoja = tipo === 'extrato' || tipo === 'estoque', loja = semLoja ? null : $('#i-loja').value, conta = tipo === 'extrato' ? $('#i-conta').value.trim() : '';
    const dia = tipo === 'estoque' ? $('#i-de').value : hoje(), de = tipo === 'ads' ? $('#i-de').value : a.r.de || dia, ate = tipo === 'ads' ? $('#i-ate').value : a.r.ate || dia;
    if (!de || !ate || de > ate) return avisar('Informe o período do relatório.');
    if (tipo === 'extrato' && !conta) return avisar('Dê um nome para a conta.');
    if (tipo === 'ads' && S.ads.some((x) => x.loja === loja && x.de <= ate && x.ate >= de) && !confirma($('#i-ok'), 'Já há Ads neste período. Somar mesmo assim?')) return;
    const regrasE = Object.fromEntries(S.regras_extrato.map((x) => [x.chave, x.categoria]));
    const lista = { pedidos: () => a.r.pedidos, ads: () => a.r, catalogo: () => a.r, repasses: () => a.r.itens, estoque: () => a.r.itens, extrato: () => novosDoExtrato(conta).map((x) => ({ ...x, categoria: P.classificar(x, regrasE) })) }[tipo]();
    if (!lista.length) return avisar('Tudo deste arquivo já está no sistema.', 6000);
    const recarrega = ['importacoes', ...{ pedidos: ['resumo_mensal'], ads: ['ads'], catalogo: ['catalogo'], repasses: ['resumo_repasses'], estoque: ['estoque'], extrato: ['extrato'] }[tipo]];
    $('#i-ok').disabled = true;
    try {
      const [imp] = await B.gravar('importacoes', [{ arquivo: a.nome.slice(0, 120), loja, tipo, de, ate, registros: lista.length }]), extra = { importacao: imp.id };
      const manda = { pedidos: (l) => B.rpc('importar_pedidos', { p_loja: loja, p_importacao: imp.id, p_pedidos: l }), ads: (l) => B.gravar('ads', l.map((x) => ({ ...x, loja, de, ate, ...extra }))), catalogo: (l) => B.gravar('catalogo', l.map((x) => ({ ...x, loja, atualizado: hoje(), ...extra }))), repasses: (l) => B.gravar('repasses', l.map((x) => ({ ...x, loja, ...extra }))), estoque: (l) => B.gravar('estoque', l.map((x) => ({ ...x, contado_em: dia }))), extrato: (l) => B.gravar('extrato', l.map((x) => ({ ...x, conta, ...extra }))) }[tipo];
      for (let i = 0; i < lista.length; i += 300) {
        $('#i-prog').innerHTML = `<progress max="${lista.length}" value="${i}"></progress> ${nu(i)} de ${nu(lista.length)}`;
        await manda(lista.slice(i, i + 300));
      }
      // O cadastro novo ja entrou inteiro: sai o que so existia nas planilhas anteriores desta loja.
      if (tipo === 'catalogo') for (const x of S.importacoes.filter((y) => y.tipo === 'catalogo' && y.loja === loja && y.id !== imp.id)) await B.apagar('importacoes', { id: x.id });
      if (tipo === 'pedidos') meses.clear();
      await ler(...recarrega); publicar();
      avisar(`${nu(lista.length)} registros importados`);
      if (tipo === 'pedidos' || tipo === 'ads') { E.loja = ''; if (E.periodo === 'livre') E.periodo = '30'; }
      if (tipo === 'extrato') E.fin = lista.some((x) => !x.categoria) ? 'extrato' : 'caixa'; else if (tipo === 'repasses') E.fin = 'caixa';
      if (semLoja || tipo === 'repasses') E.mesCx = ate.slice(0, 7);
      location.hash = { pedidos: 'painel', ads: 'vendas', catalogo: 'anuncios', repasses: 'financas', extrato: 'financas', estoque: 'estoque' }[tipo];
    } catch (e) { erro(e); $('#i-ok').disabled = false; $('#i-prog').textContent = tipo === 'ads' ? 'A importação parou no meio. Apague este arquivo na lista antes de importar de novo.' : 'A importação parou no meio. Importe de novo: nada será duplicado.'; meses.clear(); ler(...recarrega).catch(console.error); }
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
    try { const dre = E.aba === 'financas' && E.fin === 'dre', u = limites('').max; await Promise.all([...(dre ? [garantir(`${E.ano}-01-01`, `${E.ano}-12-31`)] : []), ...(u ? [garantir(P.somaDias(u, -29), u)] : []), garantir(P.somaDias(de, -P.nDias(de, ate)), ate), ...(limites().max ? [garantir(P.somaDias(limites().max, -1), limites().max)] : []), ...(['vendas', 'estoque'].includes(E.aba) && inicioEstoque() && limites('').max ? [garantir(inicioEstoque(), limites('').max)] : [])]); } catch (e) { console.error(e); if (minha === vez) $('#tela').innerHTML = '<div class="vazio"><h2>Não consegui ler as vendas</h2><button class="forte" data-tentar="1">Tentar de novo</button></div>'; return; }
    if (minha !== vez) return;
    arquivo = null; $('#tela').innerHTML = TELAS[E.aba]();
  }
  const rota = () => { let h = location.hash.slice(1); if (h === 'dre') { h = 'financas'; E.fin = 'dre'; } E.aba = ABAS.some((a) => a[0] === h) ? h : 'painel'; mostrar(); };

  // ---------- eventos ----------
  function confirma(b, texto = 'Toque de novo para apagar') {
    if (b.dataset.certeza) return true;
    const t = b.textContent; b.dataset.certeza = 1; b.textContent = texto; b.classList.add('ruim');
    setTimeout(() => { delete b.dataset.certeza; b.textContent = t; b.classList.remove('ruim'); }, 4000);
    return false;
  }
  const refazTabela = () => { $('#tab-an').innerHTML = linhasAnuncios(E.r); };
  document.addEventListener('click', async (ev) => {
    const b = ev.target.closest('button'); if (!b) return;
    const d = b.dataset;
    if (d.ir) location.hash = d.ir;
    else if (d.porta) porta(d.porta);
    else if (d.tentar) abrir();
    else if (d.baixar) baixar(d.baixar);
    else if (b.id === 'sair') B.sair();
    else if (d.fin) { E.fin = d.fin; mostrar(); }
    else if (d.abrep) { E.abertoP = E.abertoP === d.abrep ? '' : d.abrep; $('#tab-p').innerHTML = linhasPrecos(); $(`[data-abrep="${CSS.escape(d.abrep)}"]`)?.focus(); }
    else if (d.per) { if (d.per === 'livre') Object.assign(E, periodo()); E.periodo = d.per; mostrar(); }
    else if (b.id === 'mais-ped') { E.nPed += 50; $('#tab-ped').innerHTML = tabelaPedidos(E.r); }
    else if (d.abre) { E.aberto = E.aberto === d.abre ? '' : d.abre; refazTabela(); $(`[data-abre="${CSS.escape(d.abre)}"]`)?.focus(); }
    else if (d.apaga && confirma(b)) {
      const [t, ...k] = d.apaga.split('/'); b.disabled = true;
      const filtro = t === 'custos' ? { produto: k[0], tamanho: k[1], desde: k[2] } : t === 'regras' ? { desde: k[0] } : { id: k[0] };
      const ok = await mudar(async () => { await B.apagar(t, filtro); if (t === 'importacoes') meses.clear(); }, t === 'importacoes' ? ['importacoes', 'ads', 'resumo_mensal', 'catalogo', 'extrato', 'resumo_repasses'] : [t], 'Apagado');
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
    else if (e.id === 'f-cx') { E.mesCx = e.value; mostrar(); }
    else if (e.id === 'f-ano') { E.ano = e.value; mostrar(); }
    else if (e.id === 'f-per') { E.periodo = e.value || '30'; mostrar(); }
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
      if (a === 'tam') { E.preco.margem = P.minimaDe(regra(), 'A', v); $('[data-sim=margem]').value = nu(E.preco.margem, 2); }
      $('#sim').innerHTML = simulacao();
    } else if (d.custo || d.est) {
      const n = lerNum(e); if (n === null) return;
      if (d.est) { const k = { produto: d.est, tamanho: d.tam }; await mudar(() => (n === undefined ? B.apagar('estoque', k) : B.gravar('estoque', [{ ...k, qtd: Math.round(n), contado_em: hoje() }])), ['estoque']) && mostrar(); return; }
      const k = { produto: d.custo, tamanho: d.tam, desde: E.desde };
      await mudar(() => (n ? B.gravar('custos', [{ ...k, valor: n }]) : B.apagar('custos', k)), ['custos']);
    } else if (d.regra) { const n = lerNum(e); if (n === null) return; const v = d.vig ? regra() : regra(E.desde); if (await mudar(() => B.gravar('regras', [{ ...v, desde: d.vig ? v.desde || SEMPRE : E.desde, [d.regra]: n || 0 }]), ['regras']) && d.vig) mostrar(); }
    else if (d.marg) { const n = lerNum(e); if (n === null) return; if (n >= 100) return avisar('A margem precisa ser menor que 100%.'); const [j, k] = d.marg.split('/'), v = structuredClone(regra()); v.margens[j][k] = n || 0; if (await mudar(() => B.gravar('regras', [{ ...v, desde: v.desde || SEMPRE }]), ['regras'])) mostrar(); }
    else if (d.cat && e.value) {
      const c = e.value, pos = d.sinal > 0, l = S.extrato.filter((x) => !x.categoria && x.valor > 0 === pos && P.chaveExtrato(x.descricao) === d.cat).map((x) => ({ ...x, categoria: c }));
      if (await mudar(async () => { for (let i = 0; i < l.length; i += 300) await B.gravar('extrato', l.slice(i, i + 300)); await B.gravar('regras_extrato', [{ chave: d.cat, categoria: c }]); }, ['extrato', 'regras_extrato'], `${l.length} ${l.length === 1 ? 'lançamento classificado' : 'lançamentos classificados'}`)) mostrar();
    } else if (d.lanc) { const [c, ...k] = d.lanc.split('¦'), x = S.extrato.find((y) => y.conta === c && y.chave === k.join('¦')); if (x && await mudar(() => B.gravar('extrato', [{ ...x, categoria: e.value }]), ['extrato'])) mostrar(); }
    else if (d.conf) { let v = d.conf === 'isca' ? e.value.trim().padStart(2, '0') : lerNum(e); if (v === null) return; await mudar(() => B.gravar('config', [{ id: 'geral', ...conf(), [d.conf]: v || 0 }]), ['config']); }
    else if (d.taxa) { const n = lerNum(e); if (n === null) return; const [c, i, k] = d.taxa.split('/'), faixas = structuredClone(S.taxas.find((x) => x.canal === c).faixas); faixas[i][k] = n || 0; await mudar(() => B.gravar('taxas', [{ canal: c, faixas }]), ['taxas']); }
    else if (d.sku) { const n = lerNum(e); if (n) await mudar(() => B.gravar('skus', [{ sku: d.sku, custo: n }]), ['skus']); }
  });
  document.addEventListener('input', (ev) => { if (ev.target.id === 'busca') { E.busca = ev.target.value; refazTabela(); } else if (ev.target.id === 'busca-ped') { E.buscaPed = ev.target.value; E.nPed = 50; $('#tab-ped').innerHTML = tabelaPedidos(E.r); } else if (ev.target.id === 'busca-p') { E.buscaP = ev.target.value; $('#tab-p').innerHTML = linhasPrecos(); } });
  document.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const v = (i) => $('#' + i).value.trim(), f = ev.target; let ok = false;
    if (f.id === 'form-porta') return passar(f);
    if (f.id === 'form-desp') {
      const valor = P.num(v('x-valor')); if (!(valor > 0)) return avisar('Informe um valor maior que zero.');
      ok = await mudar(() => B.gravar('despesas', [{ nome: v('x-nome'), categoria: v('x-cat'), valor, tipo: v('x-tipo'), data: v('x-data'), loja: v('x-loja') || null }]), ['despesas'], 'Despesa adicionada');
    } else if (f.id === 'form-ads') {
      const gasto = P.num(v('a-gasto')); if (!(gasto > 0) || v('a-de') > v('a-ate')) return avisar('Confira o valor e as datas.');
      ok = await mudar(() => B.gravar('ads', [{ loja: v('a-loja'), de: v('a-de'), ate: v('a-ate'), gasto, vendas: P.num(v('a-vendas')), conversoes: P.num(v('a-conv')) }]), ['ads'], 'Gasto adicionado');
    } else if (f.id === 'form-camp') {
      const pct = P.num(v('k-pct')), fixo = P.num(v('k-fixo')), an = v('k-an');
      if (!(pct > 0 || fixo > 0) || pct > 100 || pct < 0 || fixo < 0 || v('k-de') > v('k-ate')) return avisar('Informe um custo e confira as datas.');
      if (an && !an.startsWith(v('k-loja') + ':')) return avisar('Esse anúncio é de outra loja.');
      ok = await mudar(() => B.gravar('campanhas', [{ nome: v('k-nome'), loja: v('k-loja'), anuncio: an, de: v('k-de'), ate: v('k-ate'), pct, fixo }]), ['campanhas'], 'Campanha adicionada');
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
