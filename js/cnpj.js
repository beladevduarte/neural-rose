// CNPJ no formato numérico e no alfanumérico, adotado pela Receita em julho de 2026.
const PESOS = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];

export const limpar = (texto) =>
  String(texto).toUpperCase().replace(/[^0-9A-Z]/g, '').slice(0, 14);

export function formatar(texto) {
  const c = limpar(texto);
  let saida = c.slice(0, 2);
  if (c.length > 2) saida += '.' + c.slice(2, 5);
  if (c.length > 5) saida += '.' + c.slice(5, 8);
  if (c.length > 8) saida += '/' + c.slice(8, 12);
  if (c.length > 12) saida += '-' + c.slice(12);
  return saida;
}

function digito(base) {
  const pesos = PESOS.slice(PESOS.length - base.length);
  const soma = [...base].reduce((s, letra, i) => s + (letra.charCodeAt(0) - 48) * pesos[i], 0);
  const resto = soma % 11;
  return resto < 2 ? 0 : 11 - resto;
}

export function validar(texto) {
  const c = limpar(texto);
  if (!/^[0-9A-Z]{12}[0-9]{2}$/.test(c) || /^(.)\1+$/.test(c)) return false;
  const primeiro = digito(c.slice(0, 12));
  const segundo = digito(c.slice(0, 12) + primeiro);
  return c.endsWith(`${primeiro}${segundo}`);
}
