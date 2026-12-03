import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

function discoverGames() {
  return fs
    .readdirSync(ROOT, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !entry.name.startsWith('.'))
    .map((entry) => entry.name)
    .filter((name) => {
      const dir = path.join(ROOT, name);
      return (
        fs.existsSync(path.join(dir, 'package.json')) &&
        fs.existsSync(path.join(dir, 'vite.config.js'))
      );
    })
    .sort();
}

const [, , mode = 'dev', slug] = process.argv;
const games = discoverGames();

if (mode === 'build' && !slug) {
  console.log(`Building all games: ${games.join(', ')}`);
  for (const game of games) {
    console.log(`\n=== Building ${game} ===`);
    const res = spawnSync('pnpm', ['--dir', path.join(ROOT, game), 'build'], {
      stdio: 'inherit',
    });
    if (res.status !== 0) process.exit(res.status ?? 1);
  }
  process.exit(0);
}

if (!slug || !games.includes(slug)) {
  console.log(`Available games: ${games.join(', ')}`);
  console.log(`Usage:`);
  console.log(`  npm run dev -- <game-slug>   (or: pnpm dev <game-slug>)`);
  console.log(`  npm run build                (builds all games)`);
  console.log(`  npm run build -- <game-slug> (builds one game)`);
  process.exit(slug ? 1 : 0);
}

const targetDir = path.join(ROOT, slug);
const res = spawnSync('pnpm', ['--dir', targetDir, mode], {
  stdio: 'inherit',
});
process.exit(res.status ?? 0);
