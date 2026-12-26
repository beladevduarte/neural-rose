import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ACOES, FICHAS, SINAIS } from '../js/dados.js';
import { EIXOS, analisar } from '../js/motor.js';
import { validar } from '../js/cnpj.js';
import { PERGUNTAS, responder } from '../js/investigador.js';
import { linha, radar } from '../js/graficos.js';

const ids = new Set(FICHAS.map((f) => f.id));

test('nenhum CNPJ da base pode existir de verdade', () => {
  assert.equal(new Set(FICHAS.map((f) => f.cnpj)).size, FICHAS.length);
  for (const f of FICHAS) {
    assert.match(f.cnpj, /^\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}$/);
    assert.equal(validar(f.cnpj), false, f.nome);
  }
});

test('as fichas estão completas e coerentes', () => {
  assert.equal(ids.size, FICHAS.length);
  for (const f of FICHAS) {
    assert.equal(f.historico.length, 11, f.nome);
    assert.deepEqual(new Set(f.apontamentos.map((a) => a.eixo)), new Set(EIXOS), f.nome);
    assert.ok(f.sinais.every((s) => SINAIS[s]), f.nome);
    assert.equal(f.sancionado, f.apontamentos.some((a) => a.sancao), f.nome);
    // Um salto entre o histórico e hoje indicaria número digitado errado.
    if (!f.sancionado) assert.ok(Math.abs(analisar(f).score - f.historico.at(-1)) <= 3, f.nome);
  }
  assert.deepEqual(Object.keys(ACOES), EIXOS);
});

test('toda ligação entre empresas existe e aparece nos dois lados', () => {
  for (const f of FICHAS) for (const [id, motivo] of f.rede) {
    assert.ok(ids.has(id), id);
    assert.ok(FICHAS.find((x) => x.id === id).rede.some(([volta, m]) => volta === f.id && m === motivo), `${f.id} e ${id}`);
  }
});

test('o investigador responde às perguntas prontas com os números da ficha', () => {
  for (const f of FICHAS) {
    const a = analisar(f);
    const respostas = PERGUNTAS.map((p) => responder(p, a));
    assert.equal(new Set(respostas).size, PERGUNTAS.length, f.nome);
    assert.ok(respostas.every((r) => !/undefined|NaN|Ainda não sei/.test(r)), f.nome);
    assert.match(respostas[3], new RegExp(`Resultado: ${a.score}$`));
  }
  assert.match(responder('qual a capital da França?', analisar(FICHAS[0])), /Ainda não sei/);
});

test('os gráficos não geram coordenadas inválidas', () => {
  for (const f of FICHAS) {
    const a = analisar(f);
    assert.doesNotMatch(radar(a.eixos) + linha(a.serie, a.projecao.pontos), /NaN|undefined|Infinity/);
  }
});

test('a página avisa que é simulação e só executa código próprio', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(html, /Dados simulados/);
  assert.match(html, /script-src 'self'/);
  assert.doesNotMatch(html, /<script[^>]*src="https?:|\son\w+="/);
});
