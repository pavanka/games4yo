// SQLite-backed mistake tracking & 4-day rolling stats with localStorage fallback

const DB_API_URL = 'http://127.0.0.1:3456';
const LOCAL_KEY = 'aira:unified:stats';

function loadLocalState() {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  return {
    patterns: {},
    activeMistakes: [],
    consecutiveMisses: 0,
    consecutiveCorrect: 0,
  };
}

function saveLocalState(state) {
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(state));
  } catch {
    // ignore
  }
}

let memoryState = loadLocalState();
const recentPromptKeys = [];
const MAX_RECENT_KEYS = 8;

export function getMemoryState() {
  return memoryState;
}

export function markPromptAsked(promptKey) {
  if (!promptKey) return;
  const idx = recentPromptKeys.indexOf(promptKey);
  if (idx !== -1) recentPromptKeys.splice(idx, 1);
  recentPromptKeys.push(promptKey);
  if (recentPromptKeys.length > MAX_RECENT_KEYS) {
    recentPromptKeys.shift();
  }
}

export function wasRecentlyAsked(promptKey) {
  return Boolean(promptKey && recentPromptKeys.includes(promptKey));
}

export async function syncStatsFromDb() {
  if (typeof fetch === 'undefined') return memoryState;
  try {
    const res = await fetch(`${DB_API_URL}/api/stats`);
    if (!res.ok) return memoryState;
    const data = await res.json();
    const patternMap = {};
    for (const row of data.patterns || []) {
      patternMap[row.pattern_tag] = {
        attempts: row.attempts,
        correct: row.correct,
        hintsUsed: row.hints_used,
        recentMisses: row.recent_misses,
        window4d: row.window4d || null,
      };
    }
    memoryState = {
      ...memoryState,
      patterns: patternMap,
      activeMistakes: data.activeMistakes || [],
    };
    saveLocalState(memoryState);
  } catch {
    // SQLite server offline; localStorage fallback stays active
  }
  return memoryState;
}

if (typeof window !== 'undefined') {
  syncStatsFromDb();
}

export async function recordAttempt({
  game = 'unknown',
  puzzle,
  correct,
  hintsUsed = false,
  responseMs = 0,
}) {
  if (!puzzle) return;
  const patternTag = puzzle.patternTag || puzzle.type || 'general';
  const promptKey = puzzle.promptKey || `${puzzle.type}:${puzzle.answer}`;

  const prev = memoryState.patterns[patternTag] || {
    attempts: 0,
    correct: 0,
    hintsUsed: 0,
    recentMisses: 0,
  };
  memoryState.patterns[patternTag] = {
    attempts: prev.attempts + 1,
    correct: prev.correct + (correct ? 1 : 0),
    hintsUsed: prev.hintsUsed + (hintsUsed ? 1 : 0),
    recentMisses: correct ? Math.max(0, prev.recentMisses - 1) : prev.recentMisses + 1,
    window4d: prev.window4d || null,
  };

  if (correct) {
    memoryState.consecutiveCorrect = (memoryState.consecutiveCorrect || 0) + 1;
    memoryState.consecutiveMisses = 0;
    if (!hintsUsed) {
      memoryState.activeMistakes = (memoryState.activeMistakes || []).filter(
        (m) => m.prompt_key !== promptKey
      );
    }
  } else {
    memoryState.consecutiveMisses = (memoryState.consecutiveMisses || 0) + 1;
    memoryState.consecutiveCorrect = 0;
    const existing = (memoryState.activeMistakes || []).find(
      (m) => m.prompt_key === promptKey
    );
    if (existing) {
      existing.miss_count = (existing.miss_count || 1) + 1;
      existing.weight = Math.min(5, Math.max(1, existing.miss_count));
    } else {
      memoryState.activeMistakes = [
        {
          prompt_key: promptKey,
          game,
          puzzle_type: puzzle.type,
          pattern_tag: patternTag,
          question: puzzle,
          miss_count: 1,
          weight: 1,
        },
        ...(memoryState.activeMistakes || []),
      ].slice(0, 20);
    }
  }
  saveLocalState(memoryState);

  if (typeof fetch !== 'undefined') {
    try {
      await fetch(`${DB_API_URL}/api/attempt`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          game,
          puzzleType: puzzle.type,
          patternTag,
          promptKey,
          question: puzzle,
          correct,
          hintsUsed,
          responseMs,
        }),
      });
    } catch {
      // Offline / standalone mode: localStorage already updated
    }
  }
}

export function pickWeightedMistake(mistakes) {
  if (!mistakes || mistakes.length === 0) return null;
  const totalWeight = mistakes.reduce(
    (sum, m) => sum + Math.max(1, m.weight || m.miss_count || 1),
    0
  );
  let r = Math.random() * totalWeight;
  for (const m of mistakes) {
    r -= Math.max(1, m.weight || m.miss_count || 1);
    if (r <= 0) return m;
  }
  return mistakes[0];
}
