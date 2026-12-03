import {
  generateAdaptivePuzzle,
  setMuted as setEngineMuted,
} from '@aira/puzzle-engine';
import { useCallback, useEffect, useRef, useState } from 'react';
import './App.css';
import GardenStage from './components/GardenStage.jsx';
import PuzzleModal from './components/PuzzleModal.jsx';
import {
  FIELD_HEIGHT,
  FIELD_WIDTH,
  LEVELS,
  SPEED_PRESETS,
  createInitialState,
  stepGame,
} from './game/engine.js';
import { sound } from './game/sound.js';

export default function App() {
  const [levelIndex, setLevelIndex] = useState(0);
  const [phase, setPhase] = useState('start'); // 'start' | 'playing' | 'puzzle' | 'paused' | 'levelComplete' | 'victory'
  const [speedMode, setSpeedMode] = useState('gentle'); // 'gentle' | 'normal'
  const [muted, setMuted] = useState(false);
  const [stars, setStars] = useState(0);
  const [activePuzzle, setActivePuzzle] = useState(null);

  const [renderState, setRenderState] = useState(() => createInitialState(0));
  const stateRef = useRef(renderState);

  const inputRef = useRef({
    up: false,
    down: false,
    left: false,
    right: false,
    pointerActive: false,
    pointerX: 0,
    pointerY: 0,
  });

  const phaseRef = useRef(phase);
  const mutedRef = useRef(muted);
  const speedRef = useRef(speedMode);
  const levelIndexRef = useRef(levelIndex);

  useEffect(() => {
    phaseRef.current = phase;
    mutedRef.current = muted;
    speedRef.current = speedMode;
    levelIndexRef.current = levelIndex;
    setEngineMuted(muted);
  }, [phase, muted, speedMode, levelIndex]);

  const resetInput = useCallback(() => {
    inputRef.current.up = false;
    inputRef.current.down = false;
    inputRef.current.left = false;
    inputRef.current.right = false;
    inputRef.current.pointerActive = false;
  }, []);

  const startLevel = useCallback((idx = 0, resetStars = false) => {
    sound.unlock();
    const nextState = createInitialState(idx);
    stateRef.current = nextState;
    setRenderState({ ...nextState });
    setLevelIndex(idx);
    if (resetStars) setStars(0);
    setActivePuzzle(null);
    resetInput();
    setPhase('playing');
    sound.start(mutedRef.current);
  }, [resetInput]);

  const togglePause = useCallback(() => {
    setPhase((prev) => {
      if (prev === 'playing') return 'paused';
      if (prev === 'paused') return 'playing';
      return prev;
    });
  }, []);

  const handlePuzzleSolved = useCallback((_points, speedBonus) => {
    setStars((s) => s + (speedBonus ? 2 : 1));
    setActivePuzzle(null);

    const st = stateRef.current;
    if (st.gophersCaught >= st.goalGophers) {
      sound.levelComplete(mutedRef.current);
      if (levelIndexRef.current >= LEVELS.length - 1) {
        setPhase('victory');
      } else {
        setPhase('levelComplete');
      }
    } else {
      setPhase('playing');
    }
  }, []);

  // Keyboard controls for garden movement & primary screen actions
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      const key = e.key.toLowerCase();

      // PuzzleModal handles its own keyboard events when phase === 'puzzle'
      if (phaseRef.current === 'puzzle') return;

      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'enter'].includes(key)) {
        e.preventDefault();
      }

      if (key === ' ' || key === 'enter') {
        if (phaseRef.current === 'start') {
          startLevel(0, true);
          return;
        }
        if (phaseRef.current === 'levelComplete') {
          startLevel(levelIndexRef.current + 1, false);
          return;
        }
        if (phaseRef.current === 'victory') {
          startLevel(0, true);
          return;
        }
        if (phaseRef.current === 'paused') {
          togglePause();
          return;
        }
        if (phaseRef.current === 'playing' && key === ' ') {
          togglePause();
          return;
        }
      }

      if (key === 'p' && (phaseRef.current === 'playing' || phaseRef.current === 'paused')) {
        togglePause();
        return;
      }

      if (key === 'arrowup' || key === 'w') inputRef.current.up = true;
      if (key === 'arrowdown' || key === 's') inputRef.current.down = true;
      if (key === 'arrowleft' || key === 'a') inputRef.current.left = true;
      if (key === 'arrowright' || key === 'd') inputRef.current.right = true;
    };

    const handleKeyUp = (e) => {
      const key = e.key.toLowerCase();
      if (key === 'arrowup' || key === 'w') inputRef.current.up = false;
      if (key === 'arrowdown' || key === 's') inputRef.current.down = false;
      if (key === 'arrowleft' || key === 'a') inputRef.current.left = false;
      if (key === 'arrowright' || key === 'd') inputRef.current.right = false;
    };

    const handleBlur = () => {
      resetInput();
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
    };
  }, [startLevel, togglePause, resetInput]);

  // Smooth 60fps animation loop (automatically pauses during puzzles!)
  useEffect(() => {
    let rafId = null;
    let lastTime = performance.now();

    const loop = (now) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;

      if (phaseRef.current === 'playing') {
        const result = stepGame(
          stateRef.current,
          dt,
          inputRef.current,
          speedRef.current,
          mutedRef.current
        );

        setRenderState({ ...stateRef.current });

        if (result.caughtGopher) {
          resetInput();
          const puzzle = generateAdaptivePuzzle({
            theme: 'garden',
            kind: 'auto',
          });
          setActivePuzzle(puzzle);
          setPhase('puzzle');
        }
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [resetInput]);

  // Pointer/touch steering on SVG garden
  const updatePointerCoords = (e) => {
    const svg = e.currentTarget;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    inputRef.current.pointerX = ((e.clientX - rect.left) / rect.width) * FIELD_WIDTH;
    inputRef.current.pointerY = ((e.clientY - rect.top) / rect.height) * FIELD_HEIGHT;
  };

  const handlePointerDown = (e) => {
    sound.unlock();
    if (phaseRef.current !== 'playing') return;
    inputRef.current.pointerActive = true;
    updatePointerCoords(e);
  };

  const handlePointerMove = (e) => {
    if (!inputRef.current.pointerActive) return;
    updatePointerCoords(e);
  };

  const handlePointerUp = () => {
    inputRef.current.pointerActive = false;
  };

  const currentLevel = LEVELS[levelIndex] || LEVELS[0];
  const progressPct = Math.min(
    100,
    Math.round((renderState.gophersCaught / renderState.goalGophers) * 100)
  );

  return (
    <main className="game-shell">
      <header className="hud">
        <div className="hud-brand">
          <span className="level-pill">
            Level {currentLevel.level}/{LEVELS.length}: {currentLevel.title}
          </span>
          <div className="progress-track" aria-label="Level progress">
            <div className="progress-fill" style={{ width: `${progressPct}%` }} />
          </div>
        </div>

        <div className="hud-stats">
          <div className="stat-pill">
            <span>🐹 Gophers</span>
            <strong>
              {renderState.gophersCaught} / {renderState.goalGophers}
            </strong>
          </div>
          <div className="stat-pill star-pill">
            <span>⭐ Stars</span>
            <strong>{stars}</strong>
          </div>
        </div>

        <div className="hud-actions">
          <button
            type="button"
            className="btn-soft"
            onClick={() =>
              setSpeedMode((prev) => (prev === 'gentle' ? 'normal' : 'gentle'))
            }
            title="Switch snake speed"
          >
            🐢 Speed: {SPEED_PRESETS[speedMode].label}
          </button>

          {(phase === 'playing' || phase === 'paused') && (
            <button type="button" className="btn-soft" onClick={togglePause}>
              {phase === 'paused' ? '▶ Resume' : '⏸ Pause'}
            </button>
          )}

          <button
            type="button"
            className="btn-soft"
            onClick={() => {
              sound.unlock();
              setMuted((m) => !m);
            }}
          >
            {muted ? '🔇 Muted' : '🔊 Sound On'}
          </button>
        </div>
      </header>

      <section className="stage-wrap">
        <GardenStage
          state={renderState}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
        />

        {phase === 'start' && (
          <div className="overlay">
            <div className="overlay-card">
              <div className="hero-emoji">🐍 🌻 🐹</div>
              <h1 className="overlay-title">Sammy &amp; the Garden Gophers</h1>
              <p className="overlay-sub">
                Guide friendly Sammy the Snake through the pastel garden to find
                playful gophers! Each gopher has a fun math or word puzzle for you.
              </p>

              <div className="speed-picker">
                <span>Pace:</span>
                {Object.keys(SPEED_PRESETS).map((key) => (
                  <button
                    key={key}
                    type="button"
                    className={`btn-chip ${speedMode === key ? 'active' : ''}`}
                    onClick={() => setSpeedMode(key)}
                  >
                    {key === 'gentle' ? '🐢 Gentle (Recommended)' : '🐇 Normal'}
                  </button>
                ))}
              </div>

              <button
                type="button"
                className="btn-primary"
                onClick={() => startLevel(0, true)}
              >
                Start Adventure! (Space)
              </button>
            </div>
          </div>
        )}

        {phase === 'paused' && (
          <div className="overlay">
            <div className="overlay-card">
              <h2 className="overlay-title">Garden Break 🌸</h2>
              <p className="overlay-sub">Sammy is taking a quick rest!</p>
              <button type="button" className="btn-primary" onClick={togglePause}>
                Keep Playing (Space)
              </button>
            </div>
          </div>
        )}

        {phase === 'puzzle' && activePuzzle && (
          <PuzzleModal
            key={`${activePuzzle.promptKey}-${renderState.gophersCaught}`}
            puzzle={activePuzzle}
            onSolved={handlePuzzleSolved}
          />
        )}

        {phase === 'levelComplete' && (
          <div className="overlay">
            <div className="overlay-card">
              <div className="hero-emoji">🎉 🌟 🌻</div>
              <h2 className="overlay-title">{currentLevel.title} Complete!</h2>
              <p className="overlay-sub">
                You found all {currentLevel.goalGophers} gophers and earned{' '}
                <strong>{stars} ⭐</strong> stars!
              </p>
              <button
                type="button"
                className="btn-primary"
                onClick={() => startLevel(levelIndex + 1, false)}
              >
                Next Garden: {LEVELS[levelIndex + 1]?.title} (Space)
              </button>
            </div>
          </div>
        )}

        {phase === 'victory' && (
          <div className="overlay">
            <div className="overlay-card">
              <div className="hero-emoji">🌈 🏆 🐍</div>
              <h2 className="overlay-title">Garden Party Champion!</h2>
              <p className="overlay-sub">
                Amazing job! You explored every garden and earned{' '}
                <strong>{stars} ⭐</strong> stars!
              </p>
              <button
                type="button"
                className="btn-primary"
                onClick={() => startLevel(0, true)}
              >
                Play Again! (Space)
              </button>
            </div>
          </div>
        )}
      </section>

      <p className="controls-hint">
        Move Sammy: Arrow Keys or WASD (or drag on the garden) · Pause: Space or P · Puzzles: Type numbers, A–Z, or 1–4
      </p>
    </main>
  );
}
