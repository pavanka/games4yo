// Adaptive puzzle generators for Math (+1/+2/+3, carry_from_9 focus), Early Reading, and Odd-One-Out

import { ODD_ONE_OUT_SETS, WORD_POOLS } from './datasets.js';
import {
  getMemoryState,
  markPromptAsked,
  pickWeightedMistake,
  wasRecentlyAsked,
} from './mistakeStore.js';

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildMathOptions(answer) {
  const optionSet = new Set([answer]);
  for (const off of shuffle([-2, -1, 1, 2, 3, -3])) {
    if (optionSet.size >= 4) break;
    const candidate = answer + off;
    if (candidate >= 10) optionSet.add(candidate);
  }
  return Array.from(optionSet).sort((a, b) => a - b);
}

function getCarryFrom9Probability(pStats) {
  const c9 = pStats.carry_from_9;
  if (!c9 || c9.attempts < 4) return 0.38;

  const acc4d = c9.window4d?.recentAccuracy;
  const effectiveAcc =
    acc4d !== null && acc4d !== undefined ? acc4d : c9.correct / Math.max(1, c9.attempts);

  if (c9.recentMisses > 0 || effectiveAcc < 0.6) return 0.55;
  if (effectiveAcc < 0.85) return 0.35;
  return 0.15;
}

export function generateMathPuzzle({
  promptPrefix = '',
  forcePattern = null,
  forceEasy = false,
  autoHint = false,
} = {}) {
  const memoryState = getMemoryState();
  const pStats = memoryState.patterns || {};
  const add3Stats = pStats.add_3 || { attempts: 0, correct: 0 };
  const add3Acc = add3Stats.attempts > 0 ? add3Stats.correct / add3Stats.attempts : 0.7;
  const carry9Prob = getCarryFrom9Probability(pStats);

  let base;
  let addend;

  if (forceEasy) {
    base = 11 + Math.floor(Math.random() * 6);
    addend = 1;
  } else if (forcePattern === 'carry_from_9' || Math.random() < carry9Prob) {
    base = Math.random() < 0.65 ? 19 : 29;
    addend = Math.random() < 0.15 ? 3 : Math.random() < 0.65 ? 2 : 1;
  } else {
    const maxBase = (memoryState.consecutiveCorrect || 0) >= 4 ? 29 : 26;
    base = 10 + Math.floor(Math.random() * (maxBase - 9));

    let add3Prob = 0.1;
    if ((memoryState.consecutiveCorrect || 0) >= 3 && add3Acc >= 0.7) {
      add3Prob = 0.22;
    } else if (add3Acc < 0.5 && add3Stats.attempts >= 2) {
      add3Prob = 0.05;
    }

    const roll = Math.random();
    if (roll < add3Prob) addend = 3;
    else if (roll < add3Prob + 0.45) addend = 2;
    else addend = 1;
  }

  const answer = base + addend;
  const isCarryFrom9 = base % 10 === 9;
  const isCarryFrom8 = base % 10 === 8 && addend >= 2;
  const patternTag = isCarryFrom9
    ? 'carry_from_9'
    : isCarryFrom8
    ? 'carry_from_8'
    : `add_${addend}`;

  return {
    type: 'math',
    patternTag,
    promptKey: `math:${base}+${addend}`,
    isChallenge: addend === 3,
    isReview: autoHint || forcePattern === 'carry_from_9',
    autoHint,
    base,
    addend,
    answer,
    options: buildMathOptions(answer),
    prompt: promptPrefix
      ? `${promptPrefix} Solve: ${base} + ${addend} = ?`
      : `What is ${base} + ${addend}?`,
    spokenText: `${base} plus ${addend}`,
  };
}

export function generateReadingPuzzle(theme = 'party', preferredWord = null) {
  const pool = WORD_POOLS[theme] || WORD_POOLS.party;
  let targetItem = preferredWord
    ? pool.find((item) => item.word === preferredWord)
    : null;
  if (!targetItem) {
    targetItem = pool[Math.floor(Math.random() * pool.length)];
  }

  const useMissingLetter = Math.random() < 0.45 && targetItem.word.length >= 3;

  if (useMissingLetter) {
    const firstLetter = targetItem.word[0];
    const rest = targetItem.word.slice(1);
    const alphabet = 'ABCDEFGHLMPRSTW';
    const letterSet = new Set([firstLetter]);
    while (letterSet.size < 4) {
      letterSet.add(alphabet[Math.floor(Math.random() * alphabet.length)]);
    }
    return {
      type: 'reading-letter',
      patternTag: 'missing_letter',
      promptKey: `letter:${targetItem.word}`,
      emoji: targetItem.emoji,
      word: targetItem.word,
      maskedWord: `_ ${rest.split('').join(' ')}`,
      hint: targetItem.hint,
      answer: firstLetter,
      options: shuffle(Array.from(letterSet)),
      prompt: `Find the missing first letter for ${targetItem.word}!`,
      spokenText: `${targetItem.word}. What letter does ${targetItem.word} start with?`,
    };
  }

  const distractors = shuffle(pool.filter((p) => p.word !== targetItem.word)).slice(0, 3);
  return {
    type: 'reading-word',
    patternTag: 'picture_word',
    promptKey: `word:${targetItem.word}`,
    emoji: targetItem.emoji,
    word: targetItem.word,
    hint: targetItem.hint,
    answer: targetItem.word,
    options: shuffle([targetItem.word, ...distractors.map((d) => d.word)]),
    prompt: 'Tap the word that matches the picture!',
    spokenText: `Find the word ${targetItem.word}`,
  };
}

export function generateOddOneOutPuzzle() {
  const template = ODD_ONE_OUT_SETS[Math.floor(Math.random() * ODD_ONE_OUT_SETS.length)];
  const tagged = template.items.map((item, idx) => ({
    ...item,
    isOdd: idx === template.oddIndex,
  }));
  const shuffled = shuffle(tagged);
  const answerItem = shuffled.find((i) => i.isOdd);

  return {
    type: 'odd-one-out',
    patternTag: 'odd_one_out',
    promptKey: template.promptKey,
    prompt: template.prompt,
    hint: template.hint,
    items: shuffled,
    options: shuffled.map((i) => `${i.emoji} ${i.label}`),
    answer: `${answerItem.emoji} ${answerItem.label}`,
    spokenText: `${template.prompt}`,
  };
}

function pickFresh(generatorFn) {
  let candidate = generatorFn();
  for (let i = 0; i < 8; i++) {
    if (!wasRecentlyAsked(candidate?.promptKey)) break;
    candidate = generatorFn();
  }
  markPromptAsked(candidate?.promptKey);
  return candidate;
}

export function generateAdaptivePuzzle({
  theme = 'party',
  kind = 'auto',
  promptPrefix = '',
  preferredWord = null,
} = {}) {
  const memoryState = getMemoryState();

  if ((memoryState.consecutiveMisses || 0) >= 2) {
    if (kind === 'reading') {
      return pickFresh(() => generateReadingPuzzle(theme, preferredWord));
    }
    return pickFresh(() =>
      generateMathPuzzle({ promptPrefix, forceEasy: true, autoHint: true })
    );
  }

  const activeMistakes = (memoryState.activeMistakes || []).filter(
    (m) => !wasRecentlyAsked(m.prompt_key)
  );
  const mistakeResurfaceProb = activeMistakes.length >= 3 ? 0.35 : 0.25;
  if (kind === 'auto' && activeMistakes.length > 0 && Math.random() < mistakeResurfaceProb) {
    const mistake = pickWeightedMistake(activeMistakes);
    if (mistake?.question) {
      markPromptAsked(mistake.prompt_key);
      return {
        ...mistake.question,
        isReview: true,
        autoHint: true,
      };
    }
  }

  if (kind === 'math') {
    return pickFresh(() => generateMathPuzzle({ promptPrefix }));
  }
  if (kind === 'reading') {
    return pickFresh(() => generateReadingPuzzle(theme, preferredWord));
  }
  if (kind === 'odd-one-out') {
    return pickFresh(() => generateOddOneOutPuzzle());
  }

  const r = Math.random();
  if (r < 0.55) return pickFresh(() => generateMathPuzzle({ promptPrefix }));
  if (r < 0.8) return pickFresh(() => generateReadingPuzzle(theme, preferredWord));
  return pickFresh(() => generateOddOneOutPuzzle());
}

export function getSuggestedTimeLimit(puzzle, baseSeconds = 35) {
  if (!puzzle) return baseSeconds;
  if (puzzle.isChallenge || puzzle.patternTag === 'carry_from_9') return Math.max(baseSeconds, 45);
  if (puzzle.type === 'reading-letter') return Math.max(baseSeconds, 40);
  return baseSeconds;
}
