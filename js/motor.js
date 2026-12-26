// Regras de cálculo. Nada aqui conhece a tela: entra ficha, sai número.

export const PESOS = {
  Fiscal: 20, Jurídico: 20, Societário: 15, Solvência: 15, Compliance: 15, Operacional: 10, Cyber: 5,
};
export const EIXOS = Object.keys(PESOS);
export const TETO_SANCAO = 40;
export const MESES_PROJETADOS = 6;
const QUEDA_RELEVANTE = 8;
const T90 = 1.812; // t de Student, 90%, 10 graus de liberdade (12 meses)

export const CENARIOS = [
  { id: 'sancao', nome: 'Inclusão em lista de sanções', detalhe: 'CEIS ou CNEP: além da perda, o score fica limitado a 40', eixo: 'Jurídico', pontos: -40, sancao: true },
  { id: 'licenca', nome: 'Perda de licença operacional', detalhe: 'Atividade principal suspensa', eixo: 'Operacional', pontos: -50 },
  { id: 'socio', nome: 'Troca do sócio majoritário', detalhe: 'Mudança recente, sem justificativa apresentada', eixo: 'Societário', pontos: -30 },
  { id: 'vazamento', nome: 'Vazamento de dados', detalhe: 'Credenciais expostas e dados de clientes', eixo: 'Cyber', pontos: -45 },
  { id: 'regularizacao', nome: 'Regularização fiscal', detalhe: 'Pendências quitadas e certidão renovada', eixo: 'Fiscal', pontos: 25 },
];

const limitar = (n) => Math.max(0, Math.min(100, n));

export const nivel = (score) =>
  score >= 80 ? 'BAIXO' : score >= 65 ? 'MÉDIO' : score >= 45 ? 'ALTO' : 'CRÍTICO';

export const gravidade = (pontos) =>
  pontos >= 40 ? 'CRÍTICO' : pontos >= 25 ? 'ALTO' : pontos >= 15 ? 'MÉDIO' : 'INFO';

// Cada eixo começa em 100 e perde os pontos de cada apontamento.
export function calcularEixos(apontamentos) {
  const eixos = Object.fromEntries(EIXOS.map((e) => [e, 100]));
  for (const { eixo, pontos } of apontamentos) eixos[eixo] = limitar(eixos[eixo] - pontos);
  return eixos;
}

export function calcularScore(eixos, sancionado = false) {
  const soma = EIXOS.reduce((s, e) => s + eixos[e] * PESOS[e], 0);
  const score = Math.round(soma / 100);
  return sancionado ? Math.min(score, TETO_SANCAO) : score;
}

// Regressão linear simples, com intervalo de previsão de 90%.
export function projetar(serie, meses = MESES_PROJETADOS) {
  const n = serie.length;
  const mediaX = (n - 1) / 2;
  const mediaY = serie.reduce((a, b) => a + b, 0) / n;
  const sxx = serie.reduce((s, _, x) => s + (x - mediaX) ** 2, 0);
  const inclinacao = serie.reduce((s, y, x) => s + (x - mediaX) * (y - mediaY), 0) / sxx;
  const reta = (x) => mediaY + inclinacao * (x - mediaX);
  const erro = Math.sqrt(serie.reduce((s, y, x) => s + (y - reta(x)) ** 2, 0) / (n - 2));
  const pontos = Array.from({ length: meses }, (_, i) => {
    const x = n + i;
    const margem = T90 * erro * Math.sqrt(1 + 1 / n + (x - mediaX) ** 2 / sxx);
    return { valor: limitar(reta(x)), minimo: limitar(reta(x) - margem), maximo: limitar(reta(x) + margem) };
  });
  return { inclinacao, pontos, final: Math.round(pontos.at(-1).valor) };
}

export function decidir({ score, projetado, sancionado }) {
  if (sancionado || score < 45) return 'Bloquear';
  if (score < 65 || projetado < 65 || score - projetado >= QUEDA_RELEVANTE) return 'Revisar contrato';
  return score >= 80 ? 'Aprovar' : 'Monitorar';
}

export function analisar(ficha) {
  const eixos = calcularEixos(ficha.apontamentos);
  const score = calcularScore(eixos, ficha.sancionado);
  const serie = [...ficha.historico, score];
  const projecao = projetar(serie);
  // O teto da sanção vale também para o futuro.
  if (ficha.sancionado) {
    for (const p of projecao.pontos) for (const k of Object.keys(p)) p[k] = Math.min(p[k], TETO_SANCAO);
    projecao.final = Math.min(projecao.final, TETO_SANCAO);
  }
  const alertas = ficha.apontamentos
    .map((a) => ({ ...a, gravidade: a.sancao ? 'CRÍTICO' : gravidade(a.pontos) }))
    .filter((a) => a.gravidade !== 'INFO')
    .sort((a, b) => Number(!!b.sancao) - Number(!!a.sancao) || b.pontos - a.pontos);
  return {
    ...ficha, eixos, score, serie, projecao, alertas,
    projetado: projecao.final,
    nivel: nivel(score),
    decisao: decidir({ score, projetado: projecao.final, sancionado: ficha.sancionado }),
  };
}

export function simular(analise, ids) {
  const ativos = CENARIOS.filter((c) => ids.includes(c.id));
  const eixos = { ...analise.eixos };
  for (const c of ativos) eixos[c.eixo] = limitar(eixos[c.eixo] + c.pontos);
  const sancionado = analise.sancionado || ativos.some((c) => c.sancao);
  const score = calcularScore(eixos, sancionado);
  return { eixos, score, sancionado, nivel: nivel(score), diferenca: score - analise.score };
}

// Risco médio (100 - score) das empresas ligadas diretamente.
export function contagio(ligadas) {
  if (!ligadas.length) return 0;
  return Math.round(ligadas.reduce((s, l) => s + 100 - l.score, 0) / ligadas.length);
}
