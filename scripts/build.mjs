import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import esbuild from 'esbuild';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const DIST_DIR = join(ROOT, 'dist');

// 1. Clean dist and compile TypeScript for server + shared (+ declarations)
rmSync(DIST_DIR, { recursive: true, force: true });
mkdirSync(DIST_DIR, { recursive: true });

const tscBin = join(ROOT, 'node_modules', '.bin', process.platform === 'win32' ? 'tsc.cmd' : 'tsc');
execFileSync(tscBin, [], { cwd: ROOT, stdio: 'inherit', shell: process.platform === 'win32' });

// 2. Bundle React client into DSH __ModuleLoader__ format
const result = await esbuild.build({
  entryPoints: [join(ROOT, 'src', 'client', 'index.tsx')],
  bundle: true,
  write: false,
  format: 'cjs',
  platform: 'browser',
  target: ['es2022'],
  jsx: 'transform',
  jsxFactory: 'React.createElement',
  jsxFragment: 'React.Fragment',
  external: ['react', 'react-dom'],
  minify: false,
  sourcemap: false,
  logLevel: 'info',
});

const cjsCode = result.outputFiles[0].text;
const wrappedClient = [
  'window.__ModuleLoader__.load({',
  "  id: 'dsh-wisher',",
  '  factory: (require) => {',
  "    'use strict';",
  '    var module = { exports: {} };',
  '    var exports = module.exports;',
  "    Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' });",
  '',
  cjsCode,
  '',
  '    return module.exports;',
  '  },',
  '});',
  '',
].join('\n');

writeFileSync(join(DIST_DIR, 'client.js'), wrappedClient, 'utf8');
console.log('[build] Built dist/server/index.js and dist/client.js successfully.');
