import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const base = '/contracheque';
const raiz = path.resolve('out');
const porta = Number(process.env.PORT || 4173);

const tipos = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
};

if (!fs.existsSync(path.join(raiz, 'index.html'))) {
  console.error('A pasta out/ não contém a exportação. Execute npm run build.');
  process.exit(1);
}

function destino(url) {
  const caminho = decodeURIComponent((url ?? '/').split('?')[0]);
  if (caminho === '/') return { redirecionar: `${base}/` };
  let relativo = caminho;
  if (relativo === base || relativo === `${base}/`) relativo = '/index.html';
  else if (relativo.startsWith(`${base}/`)) relativo = relativo.slice(base.length) || '/index.html';
  else return null;
  if (relativo.endsWith('/')) relativo += 'index.html';
  const absoluto = path.resolve(raiz, `.${relativo}`);
  const fora =
    path.relative(raiz, absoluto).startsWith('..') ||
    path.isAbsolute(path.relative(raiz, absoluto));
  if (fora) return null;
  return { arquivo: absoluto };
}

const servidor = http.createServer((requisicao, resposta) => {
  const alvo = destino(requisicao.url);
  if (!alvo) {
    resposta.writeHead(404).end('Não encontrado');
    return;
  }
  if (alvo.redirecionar) {
    resposta.writeHead(302, { Location: alvo.redirecionar }).end();
    return;
  }
  fs.readFile(alvo.arquivo, (erro, conteudo) => {
    if (erro) {
      resposta.writeHead(404).end('Não encontrado');
      return;
    }
    const extensao = path.extname(alvo.arquivo).toLowerCase();
    resposta.writeHead(200, { 'Content-Type': tipos[extensao] ?? 'application/octet-stream' });
    resposta.end(conteudo);
  });
});

servidor.listen(porta, '127.0.0.1', () => {
  console.log(`Simulador estático em http://127.0.0.1:${porta}${base}/`);
});
