import React, { useCallback, useEffect, useRef, useState } from 'react';
import { recordAttempt } from './engine';
import { playClick, playCorrect, playTryAgain, speakText } from './sound';
import './puzzle-card.css';

export default function UnifiedPuzzleCard({
  game = 'aira-game',
  puzzle,
  timeLimit = 35,
  onSolved,
  actionLabel = 'Solve',
}) {
  const [timeLeft, setTimeLeft] = useState(timeLimit);
  const [feedback, setFeedback] = useState(null);
  const [wrongChoices, setWrongChoices] = useState([]);
  const [showHint, setShowHint] = useState(Boolean(puzzle?.autoHint));
  const [manualHintUsed, setManualHintUsed] = useState(false);
  const [solved, setSolved] = useState(false);
  const [typedInput, setTypedInput] = useState('');
  const [focusedIdx, setFocusedIdx] = useState(0);
  const startTimeRef = useRef(Date.now());
  const solveTimerRef = useRef(null);
  const clearInputTimerRef = useRef(null);

  useEffect(() => {
    if (solveTimerRef.current) clearTimeout(solveTimerRef.current);
    if (clearInputTimerRef.current) clearTimeout(clearInputTimerRef.current);
    setTimeLeft(timeLimit);
    setFeedback(null);
    setWrongChoices([]);
    setShowHint(Boolean(puzzle?.autoHint));
    setManualHintUsed(false);
    setSolved(false);
    setTypedInput('');
    setFocusedIdx(0);
    startTimeRef.current = Date.now();
    return () => {
      if (solveTimerRef.current) clearTimeout(solveTimerRef.current);
      if (clearInputTimerRef.current) clearTimeout(clearInputTimerRef.current);
    };
  }, [puzzle, timeLimit]);

  useEffect(() => {
    if (!puzzle || solved) return;
    const timer = setInterval(() => {
      setTimeLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [solved, puzzle]);

  const handleCorrect = useCallback(() => {
    if (!puzzle) return;
    playCorrect();
    setSolved(true);
    const responseMs = Date.now() - startTimeRef.current;
    recordAttempt({
      game,
      puzzle,
      correct: true,
      hintsUsed: manualHintUsed,
      responseMs,
    });

    const speedBonus = timeLeft > 0 ? Math.ceil(timeLeft / 5) * 5 : 0;
    const challengeBonus = puzzle.isChallenge ? 25 : 0;
    const points = 50 + speedBonus + challengeBonus;
    setFeedback({
      ok: true,
      text: puzzle.isChallenge
        ? `Super Star! +${points} pts!`
        : `Yay! Great job! +${points} pts!`,
    });
    solveTimerRef.current = setTimeout(() => {
      onSolved(points, timeLeft > 0);
    }, 850);
  }, [game, manualHintUsed, onSolved, puzzle, timeLeft]);

  const handleWrong = useCallback(
    (choiceValue = null) => {
      if (!puzzle) return;
      playTryAgain();
      if (choiceValue !== null) {
        setWrongChoices((prev) =>
          prev.includes(choiceValue) ? prev : [...prev, choiceValue]
        );
      }
      setShowHint(true);
      setManualHintUsed(true);
      setFeedback({
        ok: false,
        text: 'Almost! Let’s try another one! 💛',
      });
      recordAttempt({
        game,
        puzzle,
        correct: false,
        hintsUsed: true,
        responseMs: Date.now() - startTimeRef.current,
      });
    },
    [game, puzzle]
  );

  const handleOptionClick = useCallback(
    (option) => {
      if (!puzzle || solved || wrongChoices.includes(option)) return;
      if (option === puzzle.answer) {
        handleCorrect();
      } else {
        handleWrong(option);
      }
    },
    [handleCorrect, handleWrong, puzzle, solved, wrongChoices]
  );

  useEffect(() => {
    if (!puzzle) return;
    const onKeyDown = (e) => {
      if (solved || e.repeat) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const key = e.key;

      if (key === ' ' || key === 'Enter') {
        e.preventDefault();
        const opt = puzzle.options[focusedIdx];
        if (opt !== undefined) handleOptionClick(opt);
        return;
      }

      if (key === 'ArrowRight') {
        e.preventDefault();
        setFocusedIdx((i) => (i + 1) % puzzle.options.length);
        return;
      }
      if (key === 'ArrowLeft') {
        e.preventDefault();
        setFocusedIdx((i) => (i - 1 + puzzle.options.length) % puzzle.options.length);
        return;
      }
      if (key === 'ArrowDown' || key === 'ArrowUp') {
        e.preventDefault();
        setFocusedIdx((i) => (i + 2) % puzzle.options.length);
        return;
      }

      if (puzzle.type === 'math') {
        if (key === 'Backspace') {
          e.preventDefault();
          if (clearInputTimerRef.current) clearTimeout(clearInputTimerRef.current);
          setTypedInput((prev) => prev.slice(0, -1));
          return;
        }
        if (/^[0-9]$/.test(key)) {
          e.preventDefault();
          if (clearInputTimerRef.current) {
            clearTimeout(clearInputTimerRef.current);
            clearInputTimerRef.current = null;
          }
          const answerStr = String(puzzle.answer);
          const baseTyped = typedInput.length >= answerStr.length ? '' : typedInput;
          const nextTyped = (baseTyped + key).slice(0, answerStr.length);

          if (nextTyped === answerStr) {
            setTypedInput(nextTyped);
            handleCorrect();
            return;
          }

          if (answerStr.startsWith(nextTyped) && nextTyped.length < answerStr.length) {
            setTypedInput(nextTyped);
            setFeedback(null);
            return;
          }

          setTypedInput(nextTyped);
          const numericAttempt = Number(nextTyped);
          if (!wrongChoices.includes(numericAttempt)) {
            handleWrong(puzzle.options.includes(numericAttempt) ? numericAttempt : null);
          }
          clearInputTimerRef.current = setTimeout(() => setTypedInput(''), 450);
          return;
        }
      }

      if (puzzle.type === 'reading-letter' && /^[a-zA-Z]$/.test(key)) {
        e.preventDefault();
        const upper = key.toUpperCase();
        if (wrongChoices.includes(upper)) return;
        if (upper === puzzle.answer) {
          handleCorrect();
        } else {
          handleWrong(puzzle.options.includes(upper) ? upper : null);
        }
        return;
      }

      if (
        (puzzle.type === 'reading-word' || puzzle.type === 'odd-one-out') &&
        /^[1-4]$/.test(key)
      ) {
        e.preventDefault();
        const idx = Number(key) - 1;
        const opt = puzzle.options[idx];
        if (opt !== undefined) {
          setFocusedIdx(idx);
          handleOptionClick(opt);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [focusedIdx, handleCorrect, handleOptionClick, handleWrong, puzzle, solved, typedInput, wrongChoices]);

  if (!puzzle) return null;

  const timerPct = Math.round((timeLeft / timeLimit) * 100);
  const typeLabel =
    puzzle.type === 'math'
      ? '🔢 Math Puzzle'
      : puzzle.type === 'odd-one-out'
      ? '🎁 Odd One Out'
      : '📖 Reading Puzzle';

  return (
    <div className="unified-puzzle-card">
      <div className="up-header">
        <div className="up-badges">
          <span className="up-badge up-badge-type">{typeLabel}</span>
          {puzzle.isChallenge && (
            <span className="up-badge up-badge-challenge">⭐ Challenge +3!</span>
          )}
          {puzzle.isReview && (
            <span className="up-badge up-badge-review">🎯 Practice Together</span>
          )}
        </div>

        <div className="up-actions">
          <button
            type="button"
            className="up-pill-btn"
            onClick={() => {
              playClick();
              speakText(puzzle.spokenText || puzzle.prompt);
            }}
          >
            🔊 Hear
          </button>
          <button
            type="button"
            className="up-pill-btn"
            onClick={() => {
              playClick();
              setShowHint((h) => {
                if (!h) setManualHintUsed(true);
                return !h;
              });
            }}
          >
            💡 Hint
          </button>
        </div>
      </div>

      <div className="up-timer-row">
        <div className="up-timer-track">
          <div
            className={`up-timer-fill ${timeLeft <= 8 ? 'up-timer-low' : ''}`}
            style={{ width: `${timerPct}%` }}
          />
        </div>
        <span className="up-timer-text">
          {timeLeft > 0 ? `⏱️ ${timeLeft}s` : '🌟 Take your time!'}
        </span>
      </div>

      {puzzle.type === 'math' ? (
        <div className="up-question">
          <p className="up-subtitle">{actionLabel}</p>
          <div className="up-math-eq">
            <span>{puzzle.base}</span>
            <span>+</span>
            <span className="up-math-addend">{puzzle.addend}</span>
            <span>=</span>
            <span className="up-math-q">
              {solved ? puzzle.answer : typedInput || '?'}
            </span>
          </div>
          <div className="up-kbd-tip">
            ⌨️ Type the answer on your keyboard, or use Arrows + Spacebar!
          </div>

          {(showHint || timeLeft === 0) && (
            <div className="up-helper">
              <div>
                Start at <strong>{puzzle.base}</strong> and count up{' '}
                <strong>{puzzle.addend}</strong> more:
              </div>
              <div className="up-helper-dots">
                <span className="up-base-pill">{puzzle.base}</span>
                <span>+</span>
                {Array.from({ length: puzzle.addend }).map((_, idx) => (
                  <span key={idx} className="up-star-dot">
                    ⭐ {puzzle.base + idx + 1}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : puzzle.type === 'odd-one-out' ? (
        <div className="up-question">
          <p className="up-subtitle">{puzzle.prompt}</p>
          <div className="up-odd-preview">🎁✨ Look at the pictures inside! ✨🎁</div>
          <div className="up-kbd-tip">
            ⌨️ Press 1, 2, 3, or 4 (or Arrows + Spacebar) for the odd one out!
          </div>
          {(showHint || timeLeft === 0) && (
            <div className="up-helper">💡 {puzzle.hint}</div>
          )}
        </div>
      ) : (
        <div className="up-question">
          <p className="up-subtitle">{puzzle.prompt}</p>
          <div className="up-reading-display">
            <span className="up-reading-emoji" role="img" aria-label={puzzle.word}>
              {puzzle.emoji}
            </span>
            {puzzle.type === 'reading-letter' && (
              <span className="up-masked-word">
                {solved ? puzzle.word.split('').join(' ') : puzzle.maskedWord}
              </span>
            )}
          </div>
          <div className="up-kbd-tip">
            {puzzle.type === 'reading-letter'
              ? '⌨️ Press the missing letter key (A–Z)!'
              : '⌨️ Press 1, 2, 3, or 4 (or Arrows + Spacebar)!'}
          </div>
          {(showHint || timeLeft === 0) && (
            <div className="up-helper">💡 {puzzle.hint}</div>
          )}
        </div>
      )}

      <div className="up-options-grid">
        {puzzle.options.map((opt, idx) => {
          const isWrong = wrongChoices.includes(opt);
          const isRight = solved && opt === puzzle.answer;
          const isFocused = !solved && idx === focusedIdx;
          const showNumBadge =
            puzzle.type === 'reading-word' || puzzle.type === 'odd-one-out';
          const oddItem = puzzle.type === 'odd-one-out' ? puzzle.items?.[idx] : null;
          return (
            <button
              key={`${opt}-${idx}`}
              type="button"
              disabled={isWrong || solved}
              onClick={() => handleOptionClick(opt)}
              className={`up-option-btn ${isWrong ? 'up-option-wrong' : ''} ${
                isRight ? 'up-option-right' : ''
              } ${isFocused ? 'up-option-focused' : ''} ${
                oddItem ? 'up-option-odd-box' : ''
              }`}
            >
              {showNumBadge && <span className="up-key-badge">{idx + 1}</span>}
              {oddItem ? (
                <span className="up-gift-reveal">
                  <span className="up-gift-emoji" role="img" aria-label={oddItem.label}>
                    {oddItem.emoji}
                  </span>
                  <span className="up-gift-label">{oddItem.label}</span>
                </span>
              ) : (
                <span>{opt}</span>
              )}
            </button>
          );
        })}
      </div>

      {feedback && (
        <div className={`up-feedback ${feedback.ok ? 'up-fb-ok' : 'up-fb-try'}`}>
          {feedback.text}
        </div>
      )}
    </div>
  );
}
