import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { join, relative } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const stage = join(root, '.godaddy-stage');
const outDir = join(root, 'godaddy-deploy');
const zipPath = join(outDir, 'onecall-home-solution.zip');
const skipDirs = new Set(['node_modules', 'dist', '.git', '.vite', 'coverage', '.godaddy-stage', 'godaddy-deploy', '.cursor']);

function skip(src) {
  const rel = relative(root, src).replaceAll('\\', '/');
  if (!rel || rel === '.') return false;
  const parts = rel.split('/');
  if (parts.some((part) => skipDirs.has(part))) return true;
  const base = parts.at(-1) ?? '';
  if (base === '.env' || (/^\.env\./.test(base) && base !== '.env.example')) return true;
  if (base.endsWith('.tsbuildinfo') || base.endsWith('.log')) return true;
  return false;
}

rmSync(stage, { recursive: true, force: true });
mkdirSync(stage, { recursive: true });
mkdirSync(outDir, { recursive: true });

for (const entry of ['package.json', 'package-lock.json', 'pnpm-workspace.yaml', 'tsconfig.base.json', 'eslint.config.mjs', '.env.example', 'client', 'server', 'shared', 'scripts']) {
  const from = join(root, entry);
  if (!existsSync(from)) continue;
  cpSync(from, join(stage, entry), { recursive: true, filter: (src) => !skip(src) });
}

rmSync(zipPath, { force: true });
const packed = spawnSync('tar', ['-a', '-cf', zipPath, '-C', stage, '.'], { stdio: 'inherit' });
rmSync(stage, { recursive: true, force: true });
if (packed.status !== 0) process.exit(packed.status ?? 1);
console.info(`Wrote ${zipPath}`);
