---
name: kids-story-game
description: Build client-side React + Vite educational story games for 4-year-olds learning early reading and lower two-digit addition, with adaptive difficulty and keyboard-first controls.
---

# Kids Story Game Playbook

Follow `AGENTS.md` at the repository root and reuse `@aira/puzzle-engine` (`shared-puzzle-engine/`) when creating or updating a game in `<game-name>/`.

## 1. Scaffold & Configuration
- Create a React + Vite app in `<game-name>/` (`index.html`, `package.json`, `vite.config.js`, `src/`).
- In `vite.config.js`, alias `@aira/puzzle-engine` to `../shared-puzzle-engine/src` and pin `react` and `react-dom` to `./node_modules/react` and `./node_modules/react-dom`.
- Use full-screen edge-to-edge layouts (`width: 100%`, `min-height: 100dvh`) and inline SVGs + CSS animations.

## 2. Shared Engine (`@aira/puzzle-engine`)
- `src/datasets.js`: `WORD_POOLS` and `ODD_ONE_OUT_SETS`.
- `src/mistakeStore.js`: `recordAttempt`, `syncStatsFromDb`, `pickWeightedMistake` (syncs to `puzzle-db/server.mjs` on `http://127.0.0.1:3456` with `localStorage` fallback).
- `src/generators.js`: `generateAdaptivePuzzle`, `generateMathPuzzle`, `generateReadingPuzzle`, `generateOddOneOutPuzzle`, `getSuggestedTimeLimit`.
- `src/UnifiedPuzzleCard.jsx`: Keyboard-first puzzle UI (auto-accept math/letters, `1–4`, Arrows, `Space`/`Enter`, `💡 Hint`, `🔊 Hear`, gentle timer).
- `src/sound.js`: Web Audio synthesizer (`playClick`, `playCorrect`, `playTryAgain`, `playLevelComplete`, `setMuted`, `getMuted`, `speakText`).

## 3. Keyboard & Verification
- Ignore `e.repeat` and modifier keys; call `e.preventDefault()` on `Space` and `Arrow*` keys.
- Wire `Space` / `Enter` to Start, story actions, Next Level, and Play Again.
- Run `pnpm install` (if new) and `npm run build -- <game-name>` from the repo root to verify.
