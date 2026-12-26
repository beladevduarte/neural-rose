import test from 'node:test';
import assert from 'node:assert/strict';
import { formatar, limpar, validar } from '../js/cnpj.js';

test('formata enquanto a pessoa digita', () => {
  assert.equal(formatar('11'), '11');
  assert.equal(formatar('112223'), '11.222.3');
  assert.equal(formatar('11222333000181'), '11.222.333/0001-81');
  assert.equal(formatar('12abc34501de35'), '12.ABC.345/01DE-35');
  assert.equal(limpar('11.222.333/0001-81999'), '11222333000181');
});

test('valida os formatos numérico e alfanumérico', () => {
  assert.ok(validar('11.222.333/0001-81'));
  assert.ok(validar('12.ABC.345/01DE-35')); // exemplo publicado pela Receita Federal
});

test('recusa dígito errado, sequência repetida e número incompleto', () => {
  for (const ruim of ['11.222.333/0001-82', '12.ABC.345/01DE-36', '00000000000000', '1122233300018', '', '12ABC34501DEAB'])
    assert.equal(validar(ruim), false, ruim);
});
