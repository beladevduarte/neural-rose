// Gráficos em SVG, sem biblioteca. Todos devolvem texto pronto para inserir.
const f = (n) => n.toFixed(1);

export function anel(partes, tamanho, espessura = 13) {
  const r = (tamanho - espessura) / 2;
  const volta = 2 * Math.PI * r;
  const total = partes.reduce((s, p) => s + p.valor, 0) || 1;
  let inicio = 0;
  const arcos = partes.filter((p) => p.valor > 0).map((p) => {
    const arco = (p.valor / total) * volta;
    const svg = `<circle cx="${tamanho / 2}" cy="${tamanho / 2}" r="${r}" fill="none" stroke="${p.cor}" stroke-width="${espessura}" stroke-dasharray="${f(Math.max(arco - 2, 0.5))} ${f(volta)}" stroke-dashoffset="${f(-inicio)}"/>`;
    inicio += arco;
    return svg;
  }).join('');
  return `<svg viewBox="0 0 ${tamanho} ${tamanho}" aria-hidden="true"><g transform="rotate(-90 ${tamanho / 2} ${tamanho / 2})">${arcos}</g></svg>`;
}

export function radar(eixos) {
  const nomes = Object.keys(eixos);
  const [cx, cy, r] = [190, 125, 88];
  const ponto = (i, v) => {
    const a = (Math.PI * 2 * i) / nomes.length - Math.PI / 2;
    return [cx + Math.cos(a) * r * v, cy + Math.sin(a) * r * v];
  };
  const forma = (v) => nomes.map((_, i) => ponto(i, v(i)).map(f).join(',')).join(' ');
  const grade = [0.25, 0.5, 0.75, 1].map((v) => `<polygon points="${forma(() => v)}" class="grade"/>`).join('');
  const raios = nomes.map((_, i) => { const [x, y] = ponto(i, 1); return `<line x1="${cx}" y1="${cy}" x2="${f(x)}" y2="${f(y)}" class="grade"/>`; }).join('');
  const marcas = nomes.map((n, i) => { const [x, y] = ponto(i, eixos[n] / 100); return `<circle cx="${f(x)}" cy="${f(y)}" r="3.5" class="radar-ponto"/>`; }).join('');
  const rotulos = nomes.map((n, i) => {
    const [x, y] = ponto(i, 1.15);
    const lado = Math.abs(x - cx) < 12 ? 'middle' : x > cx ? 'start' : 'end';
    return `<text x="${f(x)}" y="${f(y + 4)}" text-anchor="${lado}">${n}</text>`;
  }).join('');
  const descricao = nomes.map((n) => `${n} ${eixos[n]}`).join(', ');
  return `<svg viewBox="0 0 380 250" role="img" aria-label="Notas por eixo: ${descricao}">${grade}${raios}<polygon points="${forma((i) => eixos[nomes[i]] / 100)}" class="radar-area"/>${marcas}${rotulos}</svg>`;
}

export function linha(serie, projecao) {
  const [w, h, esq, dir, topo, base] = [760, 210, 34, 28, 12, 26];
  const total = serie.length + projecao.length;
  const valores = [...serie, ...projecao.flatMap((p) => [p.minimo, p.maximo])];
  const min = Math.max(0, Math.floor((Math.min(...valores) - 3) / 10) * 10);
  const max = Math.min(100, Math.ceil((Math.max(...valores) + 3) / 10) * 10);
  const x = (i) => esq + (i * (w - esq - dir)) / (total - 1);
  const y = (v) => topo + ((max - v) * (h - topo - base)) / (max - min);
  const caminho = (pts) => pts.map(([i, v], k) => `${k ? 'L' : 'M'}${f(x(i))} ${f(y(v))}`).join('');
  const passo = max - min > 40 ? 20 : 10;
  let grade = '';
  for (let v = min; v <= max; v += passo) grade += `<line x1="${esq}" x2="${w - dir}" y1="${f(y(v))}" y2="${f(y(v))}" class="grade"/><text x="${esq - 8}" y="${f(y(v) + 4)}" text-anchor="end">${v}</text>`;
  const fim = serie.length - 1;
  const real = serie.map((v, i) => [i, v]);
  const futuro = [[fim, serie[fim]], ...projecao.map((p, i) => [fim + 1 + i, p.valor])];
  const faixa = [[fim, serie[fim]], ...projecao.map((p, i) => [fim + 1 + i, p.maximo]), ...projecao.map((p, i) => [fim + 1 + i, p.minimo]).reverse()];
  const rotulo = (i) => { const m = i - fim; return m === 0 ? 'hoje' : `${m > 0 ? '+' : '−'}${Math.abs(m)}m`; };
  const meses = Array.from({ length: total }, (_, i) => i).filter((i) => (i - fim) % 3 === 0)
    .map((i) => `<text x="${f(x(i))}" y="${h - 6}" text-anchor="middle">${rotulo(i)}</text>`).join('');
  const pontos = (pts, classe) => pts.map(([i, v]) => `<circle cx="${f(x(i))}" cy="${f(y(v))}" r="3.2" class="${classe}"><title>${rotulo(i)}: ${Math.round(v)}</title></circle>`).join('');
  return `<svg viewBox="0 0 ${w} ${h}" class="linha" role="img" aria-label="Score foi de ${Math.round(serie[0])} para ${Math.round(serie[fim])} em 12 meses; projeção de ${Math.round(projecao.at(-1).valor)} em 6 meses">${grade}<path d="${caminho(faixa)}Z" class="faixa"/><path d="${caminho(real)}" class="serie"/><path d="${caminho(futuro)}" class="futuro"/>${pontos(real, 'p-serie')}${pontos(futuro.slice(1), 'p-futuro')}${meses}</svg>`;
}
