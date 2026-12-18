#!/usr/bin/env node
/**
 * AURELLE — local static server.
 * Mirrors a typical static host: HTTP/1.1 keep-alive, gzip for text assets,
 * long-lived caching for images/fonts, directory index files and a 404 page.
 *
 * Usage: node scripts/serve.mjs [port]   (default 4173, or $PORT)
 */
import { createServer } from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { extname, join, normalize, resolve } from 'node:path';
import { createGzip } from 'node:zlib';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const rawArgs = process.argv.slice(2);
let port = Number(process.env.PORT || 4173);
let host = '0.0.0.0';
for (let i = 0; i < rawArgs.length; i++) {
  if (rawArgs[i] === '--host') {
    host = rawArgs[++i] || '0.0.0.0';
  } else if (!Number.isNaN(Number(rawArgs[i]))) {
    port = Number(rawArgs[i]);
  }
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.ico': 'image/x-icon',
};
const COMPRESSIBLE = new Set(['.html', '.css', '.js', '.mjs', '.json', '.svg', '.txt', '.xml']);

function send(req, res, status, file, method) {
  const ext = extname(file).toLowerCase();
  const type = MIME[ext] || 'application/octet-stream';
  const headers = {
    'Content-Type': type,
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=31536000, immutable',
  };
  const gzip = COMPRESSIBLE.has(ext);
  const useGzip = gzip && /\bgzip\b/.test(req.headers?.['accept-encoding'] || '');
  if (gzip) headers['Vary'] = 'Accept-Encoding';
  if (useGzip) headers['Content-Encoding'] = 'gzip';
  res.writeHead(status, headers);
  if (method === 'HEAD') {
    res.end();
    return;
  }
  const stream = createReadStream(file);
  if (useGzip) stream.pipe(createGzip({ level: 9 })).pipe(res);
  else stream.pipe(res);
  stream.on('error', () => res.destroy());
}

const server = createServer((req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { Allow: 'GET, HEAD' });
    res.end('Method not allowed');
    return;
  }
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  } catch {
    res.writeHead(400);
    res.end('Bad request');
    return;
  }
  const safe = normalize(pathname).replace(/^(\.\.[/\\])+/, '');
  let file = join(root, safe);
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
  if (!file.startsWith(root) || !existsSync(file) || !statSync(file).isFile()) {
    file = join(root, '404.html');
    if (!existsSync(file)) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }
    send(req, res, 404, file, req.method);
    return;
  }
  send(req, res, 200, file, req.method);
});

server.listen(port, host, () => {
  console.log(`AURELLE serving ${root} at http://0.0.0.0:${port}/`);
});
