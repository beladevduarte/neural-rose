import test from 'node:test';
import assert from 'node:assert/strict';
import { EIXOS, PESOS, CENARIOS, analisar, calcularEixos, calcularScore, contagio, decidir, gravidade, nivel, projetar, simular } from '../js/motor.js';
import { FICHAS } from '../js/dados.js';

const cheios = Object.fromEntries(EIXOS.map((e) => [e, 100]));
const buscar = (id) => analisar(FICHAS.find((f) => f.id === id));

test('os pesos somam 100', () => assert.equal(Object.values(PESOS).reduce((a, b) => a + b), 100));

test('cada apontamento desconta do próprio eixo, sem passar de zero', () => {
  const eixos = calcularEixos([{ eixo: 'Fiscal', pontos: 30 }, { eixo: 'Cyber', pontos: 70 }, { eixo: 'Cyber', pontos: 70 }]);
  assert.deepEqual([eixos.Fiscal, eixos.Cyber, eixos.Jurídico], [70, 0, 100]);
});

test('o score é a média ponderada', () => {
  assert.equal(calcularScore(cheios), 100);
  assert.equal(calcularScore({ ...cheios, Fiscal: 50 }), 90);
  assert.equal(calcularScore({ ...cheios, Cyber: 0 }), 95);
});

test('sanção limita o score a 40, mas não melhora quem já está abaixo', () => {
  assert.equal(calcularScore(cheios, true), 40);
  assert.equal(calcularScore(Object.fromEntries(EIXOS.map((e) => [e, 10])), true), 10);
});

test('os limites de nível e de gravidade', () => {
  assert.deepEqual([80, 79, 65, 64, 45, 44].map(nivel), ['BAIXO', 'MÉDIO', 'MÉDIO', 'ALTO', 'ALTO', 'CRÍTICO']);
  assert.deepEqual([40, 39, 25, 24, 15, 14].map(gravidade), ['CRÍTICO', 'ALTO', 'ALTO', 'MÉDIO', 'MÉDIO', 'INFO']);
});

test('a projeção segue uma reta perfeita sem margem de erro', () => {
  const p = projetar([90, 89, 88, 87, 86, 85, 84, 83, 82, 81, 80, 79]);
  assert.equal(p.final, 73);
  assert.ok(Math.abs(p.inclinacao + 1) < 1e-9);
  assert.ok(p.pontos.every((x) => x.maximo - x.minimo < 1e-6));
});

test('histórico irregular abre a faixa, e ela cresce com o tempo', () => {
  const { pontos } = projetar([80, 72, 79, 71, 80, 70, 79, 72, 81, 71, 78, 73]);
  const largura = pontos.map((p) => p.maximo - p.minimo);
  assert.ok(largura[0] > 10 && largura.at(-1) > largura[0]);
});

test('a projeção fica entre 0 e 100', () => {
  const cair = projetar(Array.from({ length: 12 }, (_, i) => 60 - i * 5));
  const subir = projetar(Array.from({ length: 12 }, (_, i) => 40 + i * 5));
  assert.equal(cair.final, 0);
  assert.equal(subir.final, 100);
});

test('a decisão considera o presente, o futuro e a sanção', () => {
  assert.equal(decidir({ score: 90, projetado: 89 }), 'Aprovar');
  assert.equal(decidir({ score: 75, projetado: 74 }), 'Monitorar');
  assert.equal(decidir({ score: 90, projetado: 82 }), 'Revisar contrato');
  assert.equal(decidir({ score: 72, projetado: 63 }), 'Revisar contrato');
  assert.equal(decidir({ score: 44, projetado: 60 }), 'Bloquear');
  assert.equal(decidir({ score: 90, projetado: 90, sancionado: true }), 'Bloquear');
});

test('simular não altera a análise original e volta ao mesmo score sem cenários', () => {
  const a = buscar('tessitura');
  const antes = structuredClone(a.eixos);
  assert.equal(simular(a, []).diferenca, 0);
  const r = simular(a, ['sancao']);
  assert.equal(r.score, 40);
  assert.equal(r.nivel, 'CRÍTICO');
  assert.deepEqual(a.eixos, antes);
});

test('todos os cenários têm efeito e respeitam os limites', () => {
  const a = buscar('vento-norte');
  for (const c of CENARIOS) assert.notEqual(simular(a, [c.id]).score, undefined);
  assert.ok(simular(a, ['licenca']).diferenca < 0);
  assert.ok(simular(a, ['regularizacao']).eixos.Fiscal === 100);
});

test('contágio é o risco médio das empresas ligadas', () => {
  assert.equal(contagio([]), 0);
  assert.equal(contagio([{ score: 60 }, { score: 40 }]), 50);
});

test('empresa sancionada: teto, bloqueio e alerta crítico no topo', () => {
  const a = buscar('galpao-nove');
  assert.ok(a.score <= 40 && a.projetado <= 40);
  assert.equal(a.decisao, 'Bloquear');
  assert.equal(a.alertas[0].sancao, true);
  assert.equal(a.alertas[0].gravidade, 'CRÍTICO');
});
