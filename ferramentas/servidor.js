// Servidor local para desenvolvimento: node ferramentas/servidor.js [porta]
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = fileURLToPath(new URL('..', import.meta.url));
const porta = Number(process.argv[2] ?? 4173);
const tipos = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png' };

createServer(async (req, res) => {
  try {
    const { pathname } = new URL(req.url, 'http://localhost');
    const arquivo = normalize(join(raiz, decodeURIComponent(pathname === '/' ? '/index.html' : pathname)));
    const tipo = tipos[extname(arquivo)];
    if (!arquivo.startsWith(normalize(raiz + sep)) || !tipo) throw new Error('fora da raiz');
    const corpo = await readFile(arquivo);
    res.writeHead(200, { 'content-type': `${tipo}; charset=utf-8`, 'cache-control': 'no-store' }).end(corpo);
  } catch {
    res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }).end('Não encontrado');
  }
}).listen(porta, '127.0.0.1', () => console.log(`http://localhost:${porta}`));
