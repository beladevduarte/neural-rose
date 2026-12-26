import { FICHAS, SINAIS, ACOES } from './dados.js';
import { CENARIOS, EIXOS, PESOS, analisar, contagio, nivel, projetar, simular } from './motor.js';
import { formatar, limpar, validar } from './cnpj.js';
import { anel, linha, radar } from './graficos.js';
import { PERGUNTAS, responder } from './investigador.js';

const base = FICHAS.map(analisar).sort((a, b) => b.score - a.score || a.nome.localeCompare(b.nome));
const porId = Object.fromEntries(base.map((a) => [a.id, a]));
const NIVEIS = ['BAIXO', 'MÉDIO', 'ALTO', 'CRÍTICO'];
const CORES = { BAIXO: '#2ED9B8', MÉDIO: '#FFB23D', ALTO: '#FF8C42', CRÍTICO: '#FF5C6C' };
const TITULOS = { painel: 'Painel', analisar: 'Analisar fornecedor', simulador: 'Simulador de cenários', ranking: 'Ranking', alertas: 'Alertas' };
const PADRAO = 'tessitura';

const tela = document.getElementById('conteudo');
const $ = (seletor) => tela.querySelector(seletor);
const reais = (n) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
const data = (iso) => iso.split('-').reverse().join('/');
const sinal = (n) => (n > 0 ? `+${n}` : n < 0 ? `−${Math.abs(n)}` : '0');
const selo = (n) => `<span class="selo ${n}">${n}</span>`;
const nota = (n) => `<span class="num cor ${nivel(n)}">${n}</span>`;
const link = (a) => `<a href="#analisar/${a.id}">${a.nome}</a>`;
const kpi = (rotulo, valor, detalhe, classe = '') => `<div class="cartao kpi"><div class="rotulo">${rotulo}</div><div class="numero ${classe && 'cor ' + classe}">${valor}</div><small>${detalhe}</small></div>`;
const disco = (score, tamanho, faixa = nivel(score)) => `<div class="disco" style="width:${tamanho}px">${anel([{ valor: score, cor: CORES[faixa] }, { valor: 100 - score, cor: '#1A2B42' }], tamanho, 12)}<div><b class="cor ${faixa}">${score}</b><small>de 100</small></div></div>`;
const chaves = '<div class="chaves"><span style="--c:var(--azul)">Últimos 12 meses</span><span style="--c:var(--roxo)">Projeção de 6 meses</span><span style="--c:rgba(160,107,255,.4)">Intervalo de 90%</span></div>';
const cartaoAlerta = (al, dono) => `<div class="alerta ${al.gravidade}">${selo(al.gravidade)}${dono ? `<a class="de" href="#analisar/${dono.id}/alertas">${dono.nome}</a>` : `<span class="de">${al.eixo}, −${al.pontos} pontos</span>`}<p>${al.texto}</p><small>${ACOES[al.eixo]}</small></div>`;

function painel() {
  const media = (lista) => lista.reduce((a, b) => a + b, 0) / lista.length;
  const serie = base[0].serie.map((_, i) => media(base.map((a) => a.serie[i])));
  const projecao = projetar(serie);
  const criticos = base.flatMap((a) => a.alertas).filter((a) => a.gravidade === 'CRÍTICO').length;
  const emQueda = base.filter((a) => a.projetado < 65).length;
  const variacao = serie.at(-1) - serie.at(-2);
  const contagem = NIVEIS.map((n) => ({ nivel: n, cor: CORES[n], valor: base.filter((a) => a.nivel === n).length }));
  const umaCasa = (n) => n.toFixed(1).replace('.', ',');
  tela.innerHTML = `
  <div class="grade-kpi">
    ${kpi('Fornecedores', base.length, 'empresas fictícias')}
    ${kpi('Score médio', umaCasa(serie.at(-1)), `${variacao < 0 ? '−' : '+'}${umaCasa(Math.abs(variacao))} no último mês`, nivel(serie.at(-1)))}
    ${kpi('Alertas críticos', criticos, 'abertos na base', 'CRÍTICO')}
    ${kpi('Risco em 6 meses', emQueda, 'com projeção abaixo de 65', 'ALTO')}
  </div>
  <div class="colunas c-painel">
    <section class="cartao">
      <div class="linha-titulo"><div><h2>Resumo executivo</h2><p class="sub">Score de hoje, projeção e decisão sugerida</p></div><a class="botao menor" href="#analisar">Analisar CNPJ</a></div>
      <div class="tabela"><table><thead><tr><th class="e">Fornecedor</th><th>Hoje</th><th>6 meses</th><th class="so-largo">Risco</th><th class="e">Decisão</th></tr></thead>
      <tbody>${base.map((a) => `<tr><td class="e">${link(a)}</td><td>${nota(a.score)}</td><td>${nota(a.projetado)}</td><td class="so-largo">${selo(a.nivel)}</td><td class="e">${a.decisao}</td></tr>`).join('')}</tbody></table></div>
    </section>
    <section class="cartao"><h2>Distribuição por risco</h2><p class="sub">Pelo score de hoje</p>
      <div class="disco" style="width:160px">${anel(contagem, 160, 19)}<div><b>${base.length}</b><small>fornecedores</small></div></div>
      <div class="legenda">${contagem.map((c) => `<div class="${c.nivel}"><i></i>${c.nivel[0] + c.nivel.slice(1).toLowerCase()}<b>${c.valor}</b></div>`).join('')}</div>
    </section>
  </div>
  <section class="cartao"><h2>Evolução do score médio</h2><p class="sub">Média da base, com a tendência estendida por 6 meses</p><div class="grafico">${linha(serie, projecao.pontos)}</div>${chaves}</section>`;
}

function entrada() {
  tela.innerHTML = `<section class="entrada">
    <h2>Analisar fornecedor</h2><p class="sub">Digite um CNPJ da base de demonstração ou escolha uma empresa.</p>
    <form><input class="campo" id="cnpj" aria-label="CNPJ" aria-describedby="recado" placeholder="00.000.000/0000-00" maxlength="18" autocomplete="off" spellcheck="false"><button class="botao">Analisar</button></form>
    <p class="recado" id="recado" role="status"></p>
    <h3 class="rotulo">Empresas fictícias</h3>
    <div class="exemplos">${base.map((a) => `<a href="#analisar/${a.id}">${a.nome}<small>${a.cnpj}</small></a>`).join('')}</div>
  </section>`;
  const campo = $('#cnpj');
  campo.addEventListener('input', () => {
    if (campo.selectionStart === campo.value.length) campo.value = formatar(campo.value);
  });
  $('form').addEventListener('submit', (e) => {
    e.preventDefault();
    const digitado = limpar(campo.value);
    const achado = base.find((a) => limpar(a.cnpj) === digitado);
    if (achado) location.hash = `analisar/${achado.id}`;
    else $('#recado').textContent = validar(digitado)
      ? 'CNPJ válido, mas fora da base. Este protótipo não consulta empresas reais.'
      : 'Confira o número: o CNPJ está incompleto ou o dígito verificador não bate.';
  });
}

const ABAS = {
  score: ['Score', (a) => `
    <div class="colunas c-score">
      <section class="cartao centro"><h3>Score de hoje</h3>${disco(a.score, 130, a.nivel)}${selo(a.nivel)}${a.sancionado ? '<p class="sub">Limitado a 40 por sanção ativa</p>' : ''}</section>
      <section class="cartao"><h3>Notas por eixo</h3><div class="grafico">${radar(a.eixos)}</div></section>
      <section class="cartao"><h3>Cadastro</h3><dl>${[['Porte', a.porte], ['Capital social', reais(a.capital)], ['Abertura', data(a.abertura)], ['Sócios', a.socios], ['Atividade', a.atividade]].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl></section>
    </div>
    <section class="cartao"><h3>De onde vem cada nota</h3><p class="sub">Cada eixo começa em 100 e perde os pontos dos apontamentos. À direita, o peso no score.</p>
      <div class="eixos">${EIXOS.map((e) => `<div class="eixo ${nivel(a.eixos[e])}"><p>${e}<b class="num cor">${a.eixos[e]}</b><span>peso ${PESOS[e]}%</span></p><div class="barra"><i style="width:${a.eixos[e]}%"></i></div><ul>${a.apontamentos.filter((x) => x.eixo === e).map((x) => `<li><b>−${x.pontos}</b>${x.texto}</li>`).join('')}</ul></div>`).join('')}</div>
    </section>`],
  projecao: ['Projeção', (a) => {
    const fim = a.projecao.pontos.at(-1);
    return `<div class="grade-kpi">
      ${kpi('Em 6 meses', a.projetado, `hoje está em ${a.score}`, nivel(a.projetado))}
      ${kpi('Faixa provável', `${Math.round(fim.minimo)} a ${Math.round(fim.maximo)}`, 'intervalo de 90%')}
      ${kpi('Tendência', `${a.projecao.inclinacao < 0 ? '−' : '+'}${Math.abs(a.projecao.inclinacao).toFixed(1).replace('.', ',')}`, 'pontos por mês')}
      ${kpi('Sinais ativos', `${a.sinais.length} de ${SINAIS.length}`, 'comportamento cadastral')}
    </div>
    <section class="cartao" style="margin-bottom:14px"><h3>12 meses de histórico e 6 de projeção</h3><p class="sub">Reta ajustada ao histórico. Ela mostra a tendência, não prevê fatos novos.</p><div class="grafico">${linha(a.serie, a.projecao.pontos)}</div>${chaves}</section>
    <section class="cartao"><h3>Sinais de comportamento</h3><p class="sub">Servem de apoio à revisão e não alteram o score.</p><ul class="sinais">${SINAIS.map((s, i) => (a.sinais.includes(i) ? `<li class="ativo">${s}</li>` : `<li>${s}</li>`)).join('')}</ul></section>`;
  }],
  exposicao: ['Exposição', (a) => {
    const rede = a.rede.map(([id, motivo]) => ({ ...porId[id], motivo }));
    const risco = contagio(rede);
    return `<div class="colunas c-dois">
      <section class="cartao"><h3>Segurança digital</h3><p class="sub">Eixo Cyber: ${a.eixos.Cyber} de 100</p><div class="pilha">${a.apontamentos.filter((x) => x.eixo === 'Cyber').map((x) => cartaoAlerta({ ...x, gravidade: a.alertas.find((al) => al.texto === x.texto)?.gravidade ?? 'INFO' })).join('')}</div></section>
      <section class="cartao"><h3>Empresas ligadas</h3><p class="sub">Risco médio da rede: <b class="cor ${nivel(100 - risco)}">${rede.length ? `${risco} de 100` : 'sem ligações'}</b></p><div class="pilha">${rede.map((r) => `<a class="empresa" href="#analisar/${r.id}">${nota(r.score)}<span>${r.nome}<small>${r.motivo}</small></span>${selo(r.nivel)}</a>`).join('') || '<p class="vazio">Nenhuma ligação encontrada nesta base.</p>'}</div></section>
    </div>`;
  }],
  alertas: ['Alertas', (a) => `<div class="pilha">${a.alertas.map((al) => cartaoAlerta(al)).join('') || '<p class="vazio">Nenhum alerta aberto.</p>'}</div>`],
  investigador: ['Investigador', () => `<div class="colunas c-conversa">
      <section class="cartao"><h3>Investigador</h3><p class="sub">Responde por regras, com os números desta ficha. Não usa modelo de linguagem.</p>
        <div class="conversa" role="log" aria-live="polite"></div>
        <form class="envio"><input class="campo" aria-label="Pergunta" placeholder="Pergunte sobre este fornecedor" maxlength="200" autocomplete="off"><button class="botao menor">Enviar</button></form></section>
      <section class="pilha"><h3 class="rotulo">Perguntas prontas</h3>${PERGUNTAS.map((p) => `<button class="botao2" type="button">${p}</button>`).join('')}</section>
    </div>`],
};

function ligarConversa(a) {
  const caixa = $('.conversa');
  const falar = (texto, minha) => {
    const p = document.createElement('p');
    p.className = minha ? 'fala minha' : 'fala';
    p.textContent = texto;
    caixa.append(p);
    caixa.scrollTop = caixa.scrollHeight;
  };
  const perguntar = (texto) => { falar(texto, true); falar(responder(texto, a)); };
  falar(`Ficha de ${a.nome} aberta. O que você quer saber?`);
  $('.envio').addEventListener('submit', (e) => {
    e.preventDefault();
    const campo = e.target.querySelector('input');
    if (campo.value.trim()) perguntar(campo.value.trim());
    campo.value = '';
  });
  tela.querySelectorAll('.botao2').forEach((b) => b.addEventListener('click', () => perguntar(b.textContent)));
}

function analise(a, aba) {
  const atual = Object.hasOwn(ABAS, aba) ? aba : 'score';
  const nomes = Object.keys(ABAS);
  tela.innerHTML = `
  <div class="cabeca"><div><h2>${a.nome}</h2><p>${a.cnpj}, empresa fictícia</p></div><div class="decisao"><small>Decisão sugerida</small><b>${a.decisao}</b></div></div>
  <div class="abas" role="tablist" aria-label="Seções da análise">${nomes.map((n) => `<button role="tab" id="aba-${n}" aria-controls="secao" aria-selected="${n === atual}" tabindex="${n === atual ? 0 : -1}" data-aba="${n}">${ABAS[n][0]}</button>`).join('')}</div>
  <div role="tabpanel" id="secao" aria-labelledby="aba-${atual}">${ABAS[atual][1](a)}</div>`;
  const abrir = (nome) => {
    history.replaceState(null, '', `#analisar/${a.id}/${nome}`);
    analise(a, nome);
    $(`#aba-${nome}`).focus({ preventScroll: true });
  };
  $('.abas').addEventListener('click', (e) => e.target.dataset.aba && abrir(e.target.dataset.aba));
  $('.abas').addEventListener('keydown', (e) => {
    const passo = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (passo) abrir(nomes[(nomes.indexOf(atual) + passo + nomes.length) % nomes.length]);
  });
  if (atual === 'investigador') ligarConversa(a);
}

function simulador(a) {
  tela.innerHTML = `<div class="colunas c-simulador">
    <section class="cartao"><div class="linha-titulo"><div><h2>Cenários</h2><p class="sub">Ligue um ou mais e veja o score ser recalculado.</p></div>
      <select aria-label="Fornecedor">${base.map((b) => `<option value="${b.id}"${b === a ? ' selected' : ''}>${b.nome}</option>`).join('')}</select></div>
      ${CENARIOS.map((c) => `<label class="cenario"><span><b>${c.nome}</b><small>${c.detalhe}</small><em class="${c.pontos > 0 ? 'bom' : ''}">${sinal(c.pontos)} no eixo ${c.eixo}</em></span><input type="checkbox" role="switch" value="${c.id}"></label>`).join('')}
    </section>
    <section class="cartao" id="resultado" aria-live="polite"></section>
  </div>`;
  const recalcular = () => {
    const ids = [...tela.querySelectorAll('.cenario input:checked')].map((i) => i.value);
    const r = simular(a, ids);
    $('#resultado').innerHTML = `<div class="centro"><h2>Score simulado</h2>${disco(r.score, 150, r.nivel)}${selo(r.nivel)}
      <p class="sub">${r.diferenca ? `${sinal(r.diferenca)} em relação aos ${a.score} de hoje` : `Igual ao de hoje: ${a.score}`}${r.sancionado ? '. Limitado a 40 por sanção' : ''}</p></div>
      ${EIXOS.map((e) => { const d = r.eixos[e] - a.eixos[e]; return `<div class="mini ${nivel(r.eixos[e])}">${e}<div class="barra"><i style="width:${r.eixos[e]}%"></i></div><b class="cor">${r.eixos[e]}</b><b>${d ? sinal(d) : ''}</b></div>`; }).join('')}`;
  };
  tela.querySelectorAll('.cenario input').forEach((i) => i.addEventListener('change', recalcular));
  $('select').addEventListener('change', (e) => { location.hash = `simulador/${e.target.value}`; });
  recalcular();
}

function ranking() {
  tela.innerHTML = `<section class="cartao"><h2>Do menor para o maior risco</h2><p class="sub">Ordem pelo score de hoje</p>
    <div class="tabela"><table><thead><tr><th>#</th><th class="e">Fornecedor</th><th>Hoje</th><th>6 meses</th><th>Variação</th><th>Risco</th><th class="e">Decisão</th></tr></thead>
    <tbody>${base.map((a, i) => { const d = a.projetado - a.score; return `<tr><td class="num">${i + 1}</td><td class="e">${link(a)}</td><td>${nota(a.score)}</td><td>${nota(a.projetado)}</td><td class="num">${sinal(d)}</td><td>${selo(a.nivel)}</td><td class="e">${a.decisao}</td></tr>`; }).join('')}</tbody></table></div></section>`;
}

const todosAlertas = base.flatMap((a) => a.alertas.map((al) => ({ ...al, dono: a })))
  .sort((x, y) => NIVEIS.indexOf(y.gravidade) - NIVEIS.indexOf(x.gravidade) || y.pontos - x.pontos);
const graves = todosAlertas.filter((a) => a.gravidade !== 'MÉDIO');

function alertas() {
  const total = (g) => graves.filter((a) => a.gravidade === g).length;
  tela.innerHTML = `<div class="linha-titulo"><p class="sub">Alertas críticos e altos de todos os fornecedores. Os médios ficam na ficha de cada um.</p><span><span class="selo CRÍTICO">${total('CRÍTICO')} críticos</span> <span class="selo ALTO">${total('ALTO')} altos</span></span></div>
    <div class="pilha">${graves.map((al) => cartaoAlerta(al, al.dono)).join('')}</div>`;
}

let primeira = true;
function navegar() {
  if (location.hash === '#conteudo') return tela.focus();
  const [pedida, id, aba] = location.hash.slice(1).split('/');
  const pagina = Object.hasOwn(TITULOS, pedida) ? pedida : 'painel';
  const alvo = Object.hasOwn(porId, id ?? '') ? porId[id] : null;
  document.querySelectorAll('[data-pagina]').forEach((l) => (l.dataset.pagina === pagina ? l.setAttribute('aria-current', 'page') : l.removeAttribute('aria-current')));
  document.getElementById('titulo').textContent = TITULOS[pagina];
  if (pagina === 'analisar') { if (alvo) analise(alvo, aba); else entrada(); }
  else if (pagina === 'simulador') simulador(alvo ?? porId[PADRAO]);
  else ({ painel, ranking, alertas })[pagina]();
  document.title = `${alvo ? alvo.nome : TITULOS[pagina]} | Neural Rose`;
  if (!primeira) { scrollTo(0, 0); tela.focus({ preventScroll: true }); }
  primeira = false;
}

document.getElementById('total-alertas').textContent = graves.length;
addEventListener('hashchange', navegar);
navegar();
