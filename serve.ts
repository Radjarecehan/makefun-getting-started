// EMBER HARVEST — local play-test server (Node 22, standard library only).
//
// Serves this repository's game/ at http://localhost:8080 so the game can be
// played and screenshotted in a desktop browser. Development tool only: the
// entry itself is static files and needs no server in the grader.
//
//   node serve.ts [port]

import { createServer } from 'node:http';
import { readFileSync, statSync } from 'node:fs';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const gameRoot = resolve(join(repoRoot, 'game'));
const port = Number(process.argv[2] ?? 8080);

const mimeTypes: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.wasm': 'application/wasm',
};

const server = createServer((req, res) => {
  const rawPath = decodeURIComponent(new URL(req.url ?? '/', 'http://localhost').pathname);
  const target = resolve(join(gameRoot, rawPath === '/' ? 'index.html' : rawPath));
  if (!target.startsWith(gameRoot + sep) && target !== gameRoot) {
    res.writeHead(403);
    res.end('forbidden');
    return;
  }
  try {
    const stat = statSync(target);
    if (!stat.isFile()) throw new Error('not a file');
    res.writeHead(200, {
      'content-type': mimeTypes[extname(target).toLowerCase()] ?? 'application/octet-stream',
      'content-length': stat.size,
    });
    res.end(readFileSync(target));
  } catch {
    res.writeHead(404);
    res.end('not found');
  }
});

server.listen(port, () => {
  console.log(`EMBER HARVEST at http://localhost:${port}/`);
});
