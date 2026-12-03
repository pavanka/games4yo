# Game Creation Rules

Rules for educational React + Vite games in child directories (`<game-name>/`) designed for 4-year-olds learning early reading and lower two-digit addition.

## 1. Stack & Layout
- **Directory layout**: One child directory per game (`<game-name>/`), sharing `@aira/puzzle-engine` via `../shared-puzzle-engine/src`.
- **Client-side SPA**: React + Vite with no required backend (optional local SQLite progress sync via `puzzle-db/`).
- **Self-contained media**: Inline SVGs, CSS animations, and Web Audio API sound effects with a **Sound On / Muted** toggle.
- **Full-screen viewport**: Use `100vw` × `100dvh` edge-to-edge layouts without narrow boxed wrappers.

## 2. Story & Puzzles
- **Sequential levels**: 2–4 story chapters with clear progress indicators. Never show "Game Over"; wrong answers give gentle encouragement and hints.
- **Math**: Lower two-digit additions (`10–26+` + `1`, `2`, or `3`, with `+3` as `⭐ Challenge`), toggleable counting-on `💡 Hint`, and `🔊 Hear` (`speechSynthesis`).
- **Reading & Logic**: Short 3–5 letter themed words (picture-to-word, missing-first-letter) and `odd-one-out` picture puzzles.

## 3. Adaptive Difficulty & Controls
- **Dynamic weighting**: Prioritize weak patterns (e.g., `carry_from_9` like `19+2`, `29+2`), resurface recent mistakes, step up on mastery, and ease back after misses.
- **Keyboard-first**: Auto-accept matching 2-digit numbers and `A–Z` letters; `1–4` and Arrow keys for choices; `Space`/`Enter` for primary actions; auto-clear wrong keystrokes with *"Try again!"*.
- **Gentle timers**: Generous scaled limits (35s–45s) awarding speed bonuses, switching to *"Take your time!"* on timeout.
