#!/usr/bin/env node
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const cmd = process.argv[2] ?? 'dev';
const root = process.cwd();
const dist = join(root, 'dist');
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8' };
function build() {
  rmSync(dist, { recursive: true, force: true }); mkdirSync(dist, { recursive: true });
  const tsc = spawnSync('tsc', ['--noEmit', 'false', '--outDir', 'dist/src', '--declaration', 'false', '--sourceMap', 'false'], { stdio: 'inherit', cwd: root });
  if (tsc.status !== 0) process.exit(tsc.status ?? 1);
  cpSync(join(root, 'src/styles.css'), join(dist, 'src/styles.css'));
  let html = readFileSync(join(root, 'index.html'), 'utf8').replace('/src/main.ts', '/src/main.js');
  writeFileSync(join(dist, 'index.html'), html);
  console.log('vite-lite build complete: dist/');
}
function serve() {
  build();
  const port = Number(process.env.PORT || 5173);
  createServer((req, res) => {
    const url = new URL(req.url || '/', `http://localhost:${port}`);
    const safe = normalize(url.pathname).replace(/^([/\\])+/, '');
    const file = join(dist, safe || 'index.html');
    const target = existsSync(file) ? file : join(dist, 'index.html');
    res.setHeader('content-type', mime[extname(target)] || 'application/octet-stream');
    res.end(readFileSync(target));
  }).listen(port, '0.0.0.0', () => console.log(`vite-lite dev server http://localhost:${port}`));
}
if (cmd === 'build') build(); else serve();
