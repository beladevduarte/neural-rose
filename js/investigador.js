// Respostas por palavra-chave, montadas com os números da ficha. Não há modelo de linguagem.
import { EIXOS, PESOS, TETO_SANCAO } from './motor.js';
import { ACOES } from './dados.js';

export const PERGUNTAS = [
  'Posso contratar esta empresa?', 'Quais são os maiores riscos?',
  'O que fazer agora?', 'Como o score é calculado?', 'Como fica daqui a 6 meses?',
];

const minusculas = (t) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

const contratar = (a) => {
  const abertura = {
    Aprovar: 'Sim, pelos dados desta ficha.', Monitorar: 'Sim, com acompanhamento.',
    'Revisar contrato': 'Só depois de revisar o contrato.', Bloquear: 'Não.',
  }[a.decisao];
  const motivo = a.sancionado
    ? `Há sanção ativa, e isso limita o score a ${TETO_SANCAO}.`
    : `Score ${a.score} hoje e ${a.projetado} na projeção de 6 meses.`;
  return `${abertura} ${motivo}`;
};
const riscos = (a) => {
  const piores = [...EIXOS].sort((x, y) => a.eixos[x] - a.eixos[y]).slice(0, 3);
  return 'Os três eixos mais fracos:\n' + piores.map((e) => {
    const pior = a.apontamentos.filter((p) => p.eixo === e).sort((x, y) => y.pontos - x.pontos)[0];
    return `${e} (${a.eixos[e]}): ${pior ? pior.texto : 'sem apontamentos'}`;
  }).join('\n');
};
const acoes = (a) => {
  const eixos = [...new Set(a.alertas.map((x) => x.eixo))].slice(0, 3);
  if (!eixos.length) return 'Nenhum alerta aberto. Basta manter o acompanhamento mensal.';
  return `Decisão sugerida: ${a.decisao.toLowerCase()}. Em ordem:\n` + eixos.map((e, i) => `${i + 1}. ${ACOES[e]}`).join('\n');
};
const calculo = (a) =>
  'Cada eixo começa em 100 e perde pontos a cada apontamento. O score é a média ponderada:\n'
  + EIXOS.map((e) => `${e}: ${a.eixos[e]} × ${PESOS[e]}%`).join('\n')
  + (a.sancionado ? `\nCom a sanção ativa, o resultado fica limitado a ${TETO_SANCAO}.` : '')
  + `\nResultado: ${a.score}`;
const futuro = (a) => {
  const { minimo, maximo } = a.projecao.pontos.at(-1);
  return `Se a tendência dos últimos 12 meses continuar, o score vai de ${a.score} para ${a.projetado}, com faixa de ${Math.round(minimo)} a ${Math.round(maximo)}. É uma reta ajustada ao histórico: não prevê fatos novos.`;
};

const REGRAS = [
  [/calcul|peso|formula|como.*score/, calculo],
  [/6 meses|futur|proje|previs|quebrar|tendencia/, futuro],
  [/fazer|acao|acoes|proximo passo/, acoes],
  [/risco|problema|fraco|pior/, riscos],
  [/contrat|segur|renov|aprov|confia/, contratar],
];

export function responder(pergunta, analise) {
  const texto = minusculas(pergunta);
  const regra = REGRAS.find(([padrao]) => padrao.test(texto));
  return regra ? regra[1](analise)
    : 'Ainda não sei responder isso. Pergunte sobre contratação, riscos, ações, cálculo do score ou projeção.';
}
