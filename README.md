# games4yo

Educational React + Vite story games for 4-year-olds learning early reading and lower two-digit addition, powered by a shared adaptive puzzle engine and optional local SQLite progress tracking.

## Quick Start

```bash
pnpm install
npm run db                  # Optional: start SQLite mistake server (port 3456)
npm run dev -- birthday-girl
```

Games: `birthday-girl`, `ducks-mother`, `snake-gophers`

- Build all: `npm run build`
- Build one: `npm run build -- <game-slug>`

## Add a Game

1. Create `<game-slug>/` with `package.json`, `index.html`, `vite.config.js`, and `src/`.
2. Alias `@aira/puzzle-engine` to `../shared-puzzle-engine/src` and pin `react` / `react-dom` to `./node_modules/*` in `vite.config.js`.
3. Import `UnifiedPuzzleCard`, `generateAdaptivePuzzle`, `getSuggestedTimeLimit`, and sound helpers from `@aira/puzzle-engine`.
4. Run `pnpm install` — `npm run dev -- <game-slug>` and `npm run build` auto-discover it.

## Layout

- `shared-puzzle-engine/` — Adaptive puzzle generator, keyboard-first UI, Web Audio sounds
- `puzzle-db/` — Local Node SQLite server (`mistakes.db` is tracked in Git for portability)
- `assets/` — Shared SVGs and media
- `scripts/run-game.mjs` — Game launcher and build runner
