import { useEffect, useRef, useState, useCallback } from 'react';
import {
  CANVAS_H,
  CANVAS_W,
  CLOUDS,
  GAME_DURATION_SECONDS,
  HOUSE,
  LAKE,
  MUD_PUDDLES,
  RAINBOW,
  createInitialDucklings,
  formatTime,
  isPointInEllipse,
} from './gameData';
import {
  UnifiedPuzzleCard,
  generateAdaptivePuzzle,
  getSuggestedTimeLimit,
  setMuted as setEngineMuted,
  syncStatsFromDb,
} from '@aira/puzzle-engine';
import { sound } from './sound';

const FLOWERS = [
  { x: 65, y: 210, c: '#ff8fb1' },
  { x: 280, y: 210, c: '#ffd166' },
  { x: 615, y: 215, c: '#ff8fb1' },
  { x: 830, y: 225, c: '#ffffff' },
  { x: 830, y: 440, c: '#ffd166' },
  { x: 265, y: 495, c: '#ff8fb1' },
  { x: 70, y: 445, c: '#ffffff' },
  { x: 585, y: 495, c: '#ffd166' },
];

export default function App() {
  const canvasRef = useRef(null);

  // React UI state
  const [phase, setPhase] = useState('intro'); // 'intro' | 'playing' | 'rainbow_play' | 'going_home' | 'won'
  const [timeLeft, setTimeLeft] = useState(GAME_DURATION_SECONDS);
  const [rescuedCount, setRescuedCount] = useState(0);
  const [stars, setStars] = useState(0);
  const [isMuddy, setIsMuddy] = useState(false);
  const [isSwimming, setIsSwimming] = useState(false);
  const [hasWings, setHasWings] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const [banner, setBanner] = useState(
    'Find all 4 ducklings & solve puzzles! Wash mud in the lake before flying!'
  );
  const [nearDuckling, setNearDuckling] = useState(null);
  const [activePuzzle, setActivePuzzle] = useState(null);
  const [elapsedUsed, setElapsedUsed] = useState(0);
  const pointerDownRef = useRef(false);
  const puzzleSeqRef = useRef(0);

  const simRef = useRef({
    mama: { x: 450, y: 390, facing: 1, waddle: 0 },
    targetPos: null,
    keys: { up: false, down: false, left: false, right: false },
    trail: [],
    ducklings: createInitialDucklings(),
    isMuddy: false,
    isSwimming: false,
    hasWings: false,
    cloudBumps: [0, 0, 0],
    cutsceneTimer: 0,
    timeLeft: GAME_DURATION_SECONDS,
    lastNearId: null,
  });

  const phaseRef = useRef(phase);
  const activePuzzleRef = useRef(activePuzzle);
  const nearDucklingRef = useRef(nearDuckling);
  const hasWingsRef = useRef(hasWings);
  const isMuddyRef = useRef(isMuddy);

  useEffect(() => {
    phaseRef.current = phase;
    activePuzzleRef.current = activePuzzle;
    nearDucklingRef.current = nearDuckling;
    hasWingsRef.current = hasWings;
    isMuddyRef.current = isMuddy;
  }, [phase, activePuzzle, nearDuckling, hasWings, isMuddy]);

  useEffect(() => {
    syncStatsFromDb();
  }, []);

  const startNewGame = useCallback(() => {
    const freshDucklings = createInitialDucklings();
    simRef.current = {
      mama: { x: 450, y: 390, facing: 1, waddle: 0 },
      targetPos: null,
      keys: { up: false, down: false, left: false, right: false },
      trail: Array.from({ length: 80 }, () => ({ x: 450, y: 390 })),
      ducklings: freshDucklings,
      isMuddy: false,
      isSwimming: false,
      hasWings: false,
      cloudBumps: [0, 0, 0],
      cutsceneTimer: 0,
      timeLeft: GAME_DURATION_SECONDS,
      lastNearId: null,
    };
    setTimeLeft(GAME_DURATION_SECONDS);
    setRescuedCount(0);
    setStars(0);
    setIsMuddy(false);
    setIsSwimming(false);
    setHasWings(false);
    setNearDuckling(null);
    setActivePuzzle(null);
    setBanner('Find all 4 ducklings! Watch out for muddy puddles — wash in the lake!');
    setPhase('playing');
    sound.playQuack();
  }, []);

  const toggleSound = () => {
    const next = !soundOn;
    sound.enabled = next;
    setEngineMuted(!next);
    setSoundOn(next);
    if (next) sound.playPeep();
  };

  const openPuzzleForDuckling = useCallback((duckling) => {
    if (!duckling || duckling.rescued) return;
    puzzleSeqRef.current += 1;
    const puzzle = generateAdaptivePuzzle({
      theme: 'duck',
      kind: 'auto',
      promptPrefix: `Help ${duckling.name} hop along!`,
    });
    setActivePuzzle({
      ducklingId: duckling.id,
      name: duckling.name,
      promptKey: puzzleSeqRef.current,
      puzzle,
    });
    pointerDownRef.current = false;
    simRef.current.targetPos = null;
    simRef.current.keys = { up: false, down: false, left: false, right: false };
    sound.playPeep();
  }, []);

  const grantWingsIfReady = useCallback((sim) => {
    const allRescued = sim.ducklings.every((d) => d.rescued);
    if (allRescued && !sim.isMuddy && !sim.hasWings) {
      sim.hasWings = true;
      setHasWings(true);
      sound.playWingMagic();
      setBanner('Unicorns gave you Flying Wings! 🪽 Fly up to the Magic Rainbow! 🌈');
    } else if (allRescued && sim.isMuddy) {
      setBanner('You found all 4 ducklings, but you are muddy! Swim in the lake first! 🌊');
    }
  }, []);

  const handlePuzzleSolved = useCallback(
    (points, inTime) => {
      const active = activePuzzleRef.current;
      if (!active) return;

      const earnedStars = points >= 75 ? 3 : inTime ? 2 : 1;
      setStars((s) => s + earnedStars);

      const sim = simRef.current;
      const d = sim.ducklings.find((item) => item.id === active.ducklingId);
      if (d && !d.rescued) {
        d.rescued = true;
        const newCount = sim.ducklings.filter((item) => item.rescued).length;
        setRescuedCount(newCount);
        sound.playPeep();
        setActivePuzzle(null);
        setNearDuckling(null);
        if (newCount === 4) {
          grantWingsIfReady(sim);
        } else {
          setBanner(`Yay! ${d.name} joined Mama! (${newCount}/4 ducklings found)`);
        }
      } else {
        setActivePuzzle(null);
      }
    },
    [grantWingsIfReady]
  );

  const flyToRainbowNow = useCallback(() => {
    const sim = simRef.current;
    if (!sim.hasWings || sim.isMuddy || phaseRef.current !== 'playing') return;
    sim.targetPos = { x: RAINBOW.playX, y: RAINBOW.playY };
    sound.playWingMagic();
  }, []);

  // Keyboard-first listeners (trackpad-free on Mac)
  useEffect(() => {
    const mapMoveKey = (key) => {
      switch (key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
          return 'up';
        case 'ArrowDown':
        case 's':
        case 'S':
          return 'down';
        case 'ArrowLeft':
        case 'a':
        case 'A':
          return 'left';
        case 'ArrowRight':
        case 'd':
        case 'D':
          return 'right';
        default:
          return null;
      }
    };

    const onKeyDown = (e) => {
      // Ignore auto-repeat and OS/browser shortcuts
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;

      // Prevent Space / Arrow keys from scrolling the page
      if (
        e.key === ' ' ||
        e.key === 'ArrowUp' ||
        e.key === 'ArrowDown' ||
        e.key === 'ArrowLeft' ||
        e.key === 'ArrowRight'
      ) {
        e.preventDefault();
      }

      const curPhase = phaseRef.current;
      const puzzle = activePuzzleRef.current;

      // Intro or Won screen: Space/Enter starts/replays
      if (curPhase === 'intro' || curPhase === 'won') {
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          startNewGame();
        }
        return;
      }

      // Active puzzle modal controls (UnifiedPuzzleCard handles puzzle keys)
      if (puzzle) {
        if (e.key === 'Escape') {
          e.preventDefault();
          setActivePuzzle(null);
        }
        return;
      }

      // Playing phase (no modal): movement & primary actions
      if (curPhase === 'playing') {
        const dir = mapMoveKey(e.key);
        if (dir) {
          simRef.current.keys[dir] = true;
          simRef.current.targetPos = null;
          return;
        }

        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          if (hasWingsRef.current && !isMuddyRef.current) {
            flyToRainbowNow();
          } else if (nearDucklingRef.current) {
            const d = simRef.current.ducklings.find((x) => x.id === nearDucklingRef.current.id);
            openPuzzleForDuckling(d);
          }
        }
      }
    };

    const onKeyUp = (e) => {
      const dir = mapMoveKey(e.key);
      if (dir) simRef.current.keys[dir] = false;
    };

    const onBlur = () => {
      simRef.current.keys = { up: false, down: false, left: false, right: false };
      pointerDownRef.current = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [flyToRainbowNow, openPuzzleForDuckling, startNewGame]);

  // Main animation & game loop
  useEffect(() => {
    let animId;
    let lastTs = performance.now();

    const step = (ts) => {
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;

      const sim = simRef.current;
      const curPhase = phaseRef.current;

      // Decay cloud bump animations
      sim.cloudBumps = sim.cloudBumps.map((b) => Math.max(0, b - dt * 2.5));

      if (curPhase === 'playing' && !activePuzzleRef.current) {
        if (sim.timeLeft > 0) {
          const prevSec = Math.ceil(sim.timeLeft);
          sim.timeLeft = Math.max(0, sim.timeLeft - dt);
          const nextSec = Math.ceil(sim.timeLeft);
          if (nextSec !== prevSec) {
            setTimeLeft(nextSec);
          }
        }

        {
          const speed = sim.hasWings && !sim.isSwimming ? 235 : 205;
          let dx = 0;
          let dy = 0;
          if (sim.keys.left) dx -= 1;
          if (sim.keys.right) dx += 1;
          if (sim.keys.up) dy -= 1;
          if (sim.keys.down) dy += 1;

          if (dx === 0 && dy === 0 && sim.targetPos) {
            const tx = sim.targetPos.x - sim.mama.x;
            const ty = sim.targetPos.y - sim.mama.y;
            const dist = Math.hypot(tx, ty);
            if (dist > 8) {
              dx = tx / dist;
              dy = ty / dist;
            } else {
              sim.targetPos = null;
            }
          } else if (dx !== 0 || dy !== 0) {
            const len = Math.hypot(dx, dy);
            dx /= len;
            dy /= len;
          }

          if (dx !== 0 || dy !== 0) {
            // Sky/rainbow area (y < 185) is only reachable when Mama has wings and is clean!
            const minY = sim.hasWings && !sim.isMuddy ? 55 : 190;
            const nextX = Math.max(38, Math.min(CANVAS_W - 38, sim.mama.x + dx * speed * dt));
            const nextY = Math.max(minY, Math.min(CANVAS_H - 32, sim.mama.y + dy * speed * dt));

            if (!sim.hasWings && sim.mama.y + dy * speed * dt < 190 && dy < 0) {
              if (sim.ducklings.every((d) => d.rescued) && sim.isMuddy) {
                setBanner('Wash off the mud in the lake before flying to the rainbow! 🌊');
              }
            }

            sim.mama.x = nextX;
            sim.mama.y = nextY;
            if (Math.abs(dx) > 0.1) sim.mama.facing = dx >= 0 ? 1 : -1;
            sim.mama.waddle += dt * 14;

            const head = sim.trail[0];
            if (!head || Math.hypot(head.x - sim.mama.x, head.y - sim.mama.y) > 4) {
              sim.trail.unshift({ x: sim.mama.x, y: sim.mama.y });
              if (sim.trail.length > 100) sim.trail.pop();
            }
          }

          // Check Lake (swimming takes off wings & washes off mud; exiting puts wings back!)
          const inLake = isPointInEllipse(sim.mama.x, sim.mama.y, LAKE.x, LAKE.y, LAKE.rx, LAKE.ry);
          if (inLake && !sim.isSwimming) {
            sim.isSwimming = true;
            setIsSwimming(true);
            sound.playSplash();
            if (sim.isMuddy) {
              sim.isMuddy = false;
              setIsMuddy(false);
              setBanner('Splish splash! All clean in the lake! 🌊✨');
              grantWingsIfReady(sim);
            } else if (sim.hasWings) {
              setBanner('Swimming in the lake! Wings tucked away until you step out! 🏊');
            }
          } else if (!inLake && sim.isSwimming) {
            sim.isSwimming = false;
            setIsSwimming(false);
            if (sim.hasWings) {
              setBanner('Wings back on! 🪽 Fly up to the Magic Rainbow! 🌈');
            }
          }

          // Check Muddy Puddles (only if not flying in the sky)
          if (!inLake && sim.mama.y > 185) {
            const inMud = MUD_PUDDLES.some((m) =>
              isPointInEllipse(sim.mama.x, sim.mama.y, m.x, m.y, m.rx, m.ry)
            );
            if (inMud && !sim.isMuddy) {
              sim.isMuddy = true;
              setIsMuddy(true);
              sound.playMud();
              if (sim.hasWings) {
                sim.hasWings = false;
                setHasWings(false);
              }
              setBanner('Oops, muddy puddle! Wash in the lake before flying! 🟤🌊');
            }
          }

          // Check proximity to unrescued ducklings
          let foundNear = null;
          for (const d of sim.ducklings) {
            if (!d.rescued && Math.hypot(sim.mama.x - d.x, sim.mama.y - d.y) < 55) {
              foundNear = d;
              break;
            }
          }

          if (foundNear) {
            if (sim.lastNearId !== foundNear.id) {
              sim.lastNearId = foundNear.id;
              setNearDuckling({ id: foundNear.id, name: foundNear.name });
              openPuzzleForDuckling(foundNear);
            }
          } else if (sim.lastNearId !== null) {
            sim.lastNearId = null;
            setNearDuckling(null);
          }

          // Check reaching the Magic Rainbow & Unicorns!
          if (sim.hasWings && !sim.isMuddy && !sim.isSwimming) {
            const distRainbow = Math.hypot(
              sim.mama.x - RAINBOW.playX,
              sim.mama.y - RAINBOW.playY
            );
            if (distRainbow < 75) {
              sim.cutsceneTimer = 0;
              sim.cloudBumps = [1, 1, 1];
              setElapsedUsed(Math.round(GAME_DURATION_SECONDS - sim.timeLeft));
              setBanner('Playing with the Unicorns & Winged Goats on the Rainbow! Boing! 🌈🦄☁️');
              setPhase('rainbow_play');
              sound.playCloudBoing();
            }
          }
        }
      } else if (curPhase === 'rainbow_play') {
        sim.cutsceneTimer += dt;
        if (Math.random() < dt * 2.2) {
          const idx = Math.floor(Math.random() * 3);
          sim.cloudBumps[idx] = 1;
          sound.playCloudBoing();
        }
        if (sim.cutsceneTimer >= 2.8) {
          sim.cutsceneTimer = 0;
          setBanner('Everyone (unicorns, ducks & goats) goes back home! 🏠💤');
          setPhase('going_home');
          sound.playLullaby();
        }
      } else if (curPhase === 'going_home') {
        sim.cutsceneTimer += dt;
        if (sim.cutsceneTimer >= 2.4) {
          setPhase('won');
        }
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        drawScene(ctx, sim, curPhase, ts / 1000);
      }

      animId = requestAnimationFrame(step);
    };

    animId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(animId);
  }, [grantWingsIfReady, openPuzzleForDuckling]);

  const setTargetFromPointer = (e) => {
    if (phase !== 'playing' || activePuzzle) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * CANVAS_W;
    const y = ((e.clientY - rect.top) / rect.height) * CANVAS_H;
    simRef.current.targetPos = { x, y };
  };

  const handleCanvasPointerDown = (e) => {
    pointerDownRef.current = true;
    setTargetFromPointer(e);
  };

  const handleCanvasPointerMove = (e) => {
    if (!pointerDownRef.current) return;
    setTargetFromPointer(e);
  };

  const handleCanvasPointerUp = () => {
    pointerDownRef.current = false;
  };

  const setDpadDir = (dir, pressed) => {
    simRef.current.keys[dir] = pressed;
    if (pressed) simRef.current.targetPos = null;
  };

  return (
    <div id="app">
      {/* Top HUD */}
      <header id="hud">
        <div className="hud-group">
          <div className="hud-pill" aria-label="Ducklings Found">
            <span>🐥</span>
            <span>{rescuedCount} / 4</span>
          </div>
          <div className="hud-pill" aria-label="Stars Earned">
            <span>⭐</span>
            <span>{stars}</span>
          </div>
          <div className={`hud-pill ${isMuddy ? 'pill-muddy' : 'pill-clean'}`}>
            <span>{isMuddy ? '🟤 Muddy!' : isSwimming ? '🏊 Swimming' : hasWings ? '🪽 Wings On!' : '✨ Clean'}</span>
          </div>
        </div>

        <h1 className="game-title">Ducks &amp; Magic Rainbow</h1>

        <div className="hud-group">
          <div className="hud-pill" aria-label="Time Remaining">
            <span>{timeLeft > 0 ? '⏱️' : '💛'}</span>
            <span>{timeLeft > 0 ? formatTime(timeLeft) : 'Take your time!'}</span>
          </div>
          <button
            className="sound-toggle-btn"
            onClick={toggleSound}
            title={soundOn ? 'Mute Sound' : 'Unmute Sound'}
            aria-label={soundOn ? 'Sound On' : 'Muted'}
          >
            <span>{soundOn ? '🔊' : '🔇'}</span>
            <span className="sound-label">{soundOn ? 'Sound On' : 'Muted'}</span>
          </button>
          <button
            className="icon-btn"
            onClick={startNewGame}
            title="Restart Game"
            aria-label="Restart Game"
          >
            🔄
          </button>
        </div>
      </header>

      {/* Main Game Stage */}
      <main id="stage-wrap">
        <canvas
          ref={canvasRef}
          id="game-canvas"
          width={CANVAS_W}
          height={CANVAS_H}
          onPointerDown={handleCanvasPointerDown}
          onPointerMove={handleCanvasPointerMove}
          onPointerUp={handleCanvasPointerUp}
          onPointerLeave={handleCanvasPointerUp}
        />

        <div className="status-banner">{banner}</div>

        {/* Fly to Rainbow shortcut button once wings are earned */}
        {phase === 'playing' && hasWings && !isMuddy && !activePuzzle && (
          <div className="fly-prompt">
            <button className="big-btn btn-fly" onClick={flyToRainbowNow}>
              🪽 Fly to the Rainbow! 🌈
            </button>
          </div>
        )}

        {/* Near Duckling Prompt (backup if puzzle closed) */}
        {phase === 'playing' && nearDuckling && !activePuzzle && (
          <div className="pickup-prompt">
            <div className="pickup-title">🐥 {nearDuckling.name} is here!</div>
            <button
              className="big-btn btn-pickup"
              onClick={() => {
                const d = simRef.current.ducklings.find((x) => x.id === nearDuckling.id);
                openPuzzleForDuckling(d);
              }}
            >
              🔢 Solve Puzzle to Pick Up!
            </button>
          </div>
        )}

        {/* Touch / Mouse D-Pad */}
        {phase === 'playing' && (
          <div className="dpad" aria-label="Move Controls">
            <button
              className="dpad-btn"
              onPointerDown={() => setDpadDir('up', true)}
              onPointerUp={() => setDpadDir('up', false)}
              onPointerLeave={() => setDpadDir('up', false)}
              aria-label="Move Up"
            >
              ⬆️
            </button>
            <div className="dpad-mid">
              <button
                className="dpad-btn"
                onPointerDown={() => setDpadDir('left', true)}
                onPointerUp={() => setDpadDir('left', false)}
                onPointerLeave={() => setDpadDir('left', false)}
                aria-label="Move Left"
              >
                ⬅️
              </button>
              <button
                className="dpad-btn"
                onPointerDown={() => setDpadDir('down', true)}
                onPointerUp={() => setDpadDir('down', false)}
                onPointerLeave={() => setDpadDir('down', false)}
                aria-label="Move Down"
              >
                ⬇️
              </button>
              <button
                className="dpad-btn"
                onPointerDown={() => setDpadDir('right', true)}
                onPointerUp={() => setDpadDir('right', false)}
                onPointerLeave={() => setDpadDir('right', false)}
                aria-label="Move Right"
              >
                ➡️
              </button>
            </div>
          </div>
        )}

        {/* Unified Math, Reading & Odd-One-Out Puzzle Modal */}
        {activePuzzle && (
          <div className="modal" role="dialog" aria-modal="true">
            <div className="modal-card">
              <div className="puzzle-top-row">
                <div className="owl-badge">🐥 Help {activePuzzle.name} Hop Along!</div>
                <button
                  type="button"
                  className="small-btn"
                  onClick={() => setActivePuzzle(null)}
                >
                  Back (Esc)
                </button>
              </div>
              <UnifiedPuzzleCard
                key={`${activePuzzle.promptKey}-${activePuzzle.ducklingId}`}
                game="ducks-mother"
                puzzle={activePuzzle.puzzle}
                timeLimit={getSuggestedTimeLimit(activePuzzle.puzzle)}
                actionLabel={`Help ${activePuzzle.name} hop along:`}
                onSolved={handlePuzzleSolved}
              />
            </div>
          </div>
        )}

        {/* Intro / Win Modal (never harsh Game Over) */}
        {(phase === 'intro' || phase === 'won') && (
          <div className="modal">
            <div className="modal-card">
              <div className="overlay-emoji">
                {phase === 'intro' && '🦆🐥🐥🐥🐥🌈🦄'}
                {phase === 'won' && '🌈🦄🦆🐐☁️🏠💤'}
              </div>
              <h2 className="overlay-title">
                {phase === 'intro' && 'Ducks, Unicorns & Magic Rainbow'}
                {phase === 'won' && 'Hooray — Everyone Made It Home!'}
              </h2>
              <p className="overlay-text">
                {phase === 'intro' &&
                  'Help Mama Duck find all 4 baby ducklings by solving fun number and reading puzzles! If you step in a muddy puddle, swim in the lake to wash off (your wings come off in the water and go right back on!). Then fly up to the Magic Rainbow to play with the Mama Unicorn, 2 Baby Unicorns, and Winged Goats, hit the fluffy clouds, and go home together!'}
                {phase === 'won' &&
                  'Mama Duck and all 4 ducklings washed clean, flew up to the Magic Rainbow, played and bounced on the clouds with the Unicorns and Winged Goats, and everyone went back home together!'}
              </p>

              {phase === 'won' && (
                <div className="overlay-stats">
                  ⭐ {stars} Stars • ⏱️ Finished in {formatTime(elapsedUsed)}!
                </div>
              )}

              <button className="big-btn btn-play" onClick={startNewGame}>
                {phase === 'intro' ? '▶ Play! (Space / Enter)' : '▶ Play Again! (Space / Enter)'}
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

/* ==================== Canvas Drawing ==================== */

function drawScene(ctx, sim, phase, timeSec) {
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

  // Sky band at top for Magic Rainbow (no rain!)
  const skyGrad = ctx.createLinearGradient(0, 0, 0, 195);
  skyGrad.addColorStop(0, '#9be2ff');
  skyGrad.addColorStop(1, '#dcf6ff');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, CANVAS_W, 195);

  // Sunny green meadow below
  ctx.fillStyle = '#b7ea88';
  ctx.fillRect(0, 185, CANVAS_W, CANVAS_H - 185);

  // Magic Rainbow Arc
  drawMagicRainbow(ctx, RAINBOW.centerX, RAINBOW.centerY, RAINBOW.radius);

  // Fluffy Clouds (bounce when hit!)
  CLOUDS.forEach((c, idx) => {
    const bump = sim.cloudBumps[idx] || 0;
    drawCloud(ctx, c.x, c.y - bump * 12, c.r + bump * 5);
  });

  // Sparkling Lake
  drawLake(ctx, LAKE.x, LAKE.y, LAKE.rx, LAKE.ry, timeSec);

  // Muddy Puddles
  MUD_PUDDLES.forEach((m) => drawMudPuddle(ctx, m.x, m.y, m.rx, m.ry));

  // Flowers
  FLOWERS.forEach((f) => drawFlower(ctx, f.x, f.y, f.c));

  // Cozy House
  drawHouse(ctx, phase === 'going_home' || phase === 'won');

  // Winged Goats flying & hitting clouds!
  const goat1X = 250 + Math.sin(timeSec * 1.6) * 55;
  const goat1Y = 108 + Math.abs(Math.sin(timeSec * 2.8)) * -22;
  drawWingedGoat(ctx, goat1X, goat1Y, Math.cos(timeSec * 1.6) >= 0 ? 1 : -1, timeSec);

  const goat2X = 650 + Math.cos(timeSec * 1.4) * 55;
  const goat2Y = 110 + Math.abs(Math.cos(timeSec * 2.6)) * -22;
  drawWingedGoat(ctx, goat2X, goat2Y, Math.sin(timeSec * 1.4) <= 0 ? 1 : -1, timeSec + 1);

  if (phase === 'going_home' || phase === 'won') {
    // Everyone goes back home!
    drawGoingHomeGroup(ctx, timeSec);
    return;
  }

  // 1 Mama Unicorn + 2 Baby Unicorns jumping on the rainbow!
  const uJump1 = Math.abs(Math.sin(timeSec * 3.2)) * 24;
  const uJump2 = Math.abs(Math.sin(timeSec * 3.8 + 1)) * 18;
  const uJump3 = Math.abs(Math.sin(timeSec * 4.1 + 2)) * 18;
  drawUnicorn(ctx, 450, 102 - uJump1, 1.0, '#ffffff', '#ff7eb9');
  drawUnicorn(ctx, 392, 118 - uJump2, 0.68, '#fff0f6', '#a29bfe');
  drawUnicorn(ctx, 508, 118 - uJump3, 0.68, '#f0f8ff', '#55efc4');

  // Click target ripple
  if (sim.targetPos) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(sim.targetPos.x, sim.targetPos.y, 10 + Math.sin(timeSec * 8) * 3, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Draw 4 Ducklings
  let followerIndex = 0;
  for (const d of sim.ducklings) {
    if (!d.rescued) {
      const bob = Math.sin(timeSec * 3.5 + d.bobPhase) * 3.5;
      drawDuckling(ctx, d.x, d.y + bob, 1, false, false, timeSec);
      drawSpeechTag(ctx, d.x, d.y - 32 + bob, `Peep! (${d.name})`);
    } else {
      followerIndex += 1;
      const trailIdx = Math.min(sim.trail.length - 1, followerIndex * 9);
      const pos = sim.trail[trailIdx] || { x: sim.mama.x - 28 * followerIndex, y: sim.mama.y };
      const bob = Math.sin(sim.mama.waddle + followerIndex) * 2.5;
      const showWings = sim.hasWings && !sim.isSwimming;
      drawDuckling(ctx, pos.x, pos.y + bob, sim.mama.facing, showWings, sim.isMuddy, timeSec);
    }
  }

  // Draw Mama Duck (wings come off when swimming in lake, back on when exiting!)
  const mamaWings = sim.hasWings && !sim.isSwimming;
  drawMamaDuck(
    ctx,
    sim.mama.x,
    sim.mama.y,
    sim.mama.facing,
    sim.mama.waddle,
    mamaWings,
    sim.isMuddy,
    sim.isSwimming,
    timeSec
  );
}

function drawMagicRainbow(ctx, cx, cy, r) {
  const colors = ['#ff595e', '#ff924c', '#ffca3a', '#8ac926', '#1982c4', '#6a4c93'];
  colors.forEach((col, i) => {
    ctx.strokeStyle = col;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(cx, cy, r - i * 10, Math.PI, 0);
    ctx.stroke();
  });
}

function drawCloud(ctx, x, y, r) {
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x - r * 0.6, y + 4, r * 0.65, 0, Math.PI * 2);
  ctx.arc(x + r * 0.6, y + 4, r * 0.65, 0, Math.PI * 2);
  ctx.arc(x, y - r * 0.25, r * 0.8, 0, Math.PI * 2);
  ctx.fill();
}

function drawLake(ctx, x, y, rx, ry, timeSec) {
  ctx.fillStyle = '#5ec8f2';
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#c8f2ff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(x - 12 + Math.sin(timeSec * 2) * 3, y - 8, rx * 0.55, ry * 0.4, 0, 0.2, 2.4);
  ctx.stroke();

  ctx.fillStyle = '#0c4f6e';
  ctx.font = 'bold 13px "Comic Sans MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('🌊 Wash Lake', x, y + ry + 16);
}

function drawMudPuddle(ctx, x, y, rx, ry) {
  ctx.fillStyle = '#8b5a2b';
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#a06b3b';
  ctx.beginPath();
  ctx.ellipse(x - rx * 0.2, y - ry * 0.15, rx * 0.55, ry * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawEllipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawFlower(ctx, x, y, color) {
  ctx.fillStyle = color;
  for (let i = 0; i < 5; i++) {
    const a = (i * Math.PI * 2) / 5;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * 6.5, y + Math.sin(a) * 6.5, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffe066';
  ctx.beginPath();
  ctx.arc(x, y, 4, 0, Math.PI * 2);
  ctx.fill();
}

function drawHouse(ctx, cozyGlow) {
  const { x, y, w, h } = HOUSE;
  if (cozyGlow) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 224, 90, 0.85)';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.roundRect(x - 10, y - 35, w + 20, h + 45, 24);
    ctx.stroke();
    ctx.restore();
  }

  ctx.fillStyle = '#fff3d6';
  ctx.strokeStyle = '#c68b59';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#e76f51';
  ctx.beginPath();
  ctx.moveTo(x - 14, y + 6);
  ctx.lineTo(x + w / 2, y - 40);
  ctx.lineTo(x + w + 14, y + 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#7f4f24';
  ctx.beginPath();
  ctx.roundRect(x + w / 2 - 20, y + 16, 40, 42, [18, 18, 4, 4]);
  ctx.fill();

  ctx.fillStyle = '#5c3a1b';
  ctx.font = 'bold 14px "Comic Sans MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('🏠 Cozy Home', x + w / 2, y + h - 12);
}

function drawUnicorn(ctx, x, y, scale, bodyColor, maneColor) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Body
  ctx.fillStyle = bodyColor;
  ctx.strokeStyle = '#d8b4e2';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, 8, 22, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Legs
  ctx.strokeStyle = bodyColor;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-12, 18);
  ctx.lineTo(-12, 30);
  ctx.moveTo(10, 18);
  ctx.lineTo(10, 30);
  ctx.stroke();

  // Mane & Tail
  ctx.fillStyle = maneColor;
  ctx.beginPath();
  ctx.arc(-22, 6, 7, 0, Math.PI * 2);
  ctx.arc(8, -14, 7, 0, Math.PI * 2);
  ctx.fill();

  // Head
  ctx.fillStyle = bodyColor;
  ctx.beginPath();
  ctx.arc(16, -8, 11, 0, Math.PI * 2);
  ctx.fill();

  // Magic Horn
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.moveTo(16, -18);
  ctx.lineTo(24, -33);
  ctx.lineTo(23, -15);
  ctx.closePath();
  ctx.fill();

  // Eye
  ctx.fillStyle = '#333';
  ctx.beginPath();
  ctx.arc(20, -9, 2.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawWingedGoat(ctx, x, y, facing, timeSec) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing, 1);

  const flap = Math.sin(timeSec * 10) * 6;

  // Wings
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#b8e1ff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(-2, -10 + flap * 0.4, 14, 8, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Goat body
  ctx.fillStyle = '#f5ebe0';
  ctx.strokeStyle = '#c9ada7';
  ctx.beginPath();
  ctx.ellipse(0, 4, 16, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Head
  ctx.beginPath();
  ctx.arc(14, -4, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Little horns
  ctx.strokeStyle = '#b08968';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(11, -11);
  ctx.lineTo(8, -19);
  ctx.moveTo(16, -11);
  ctx.lineTo(19, -19);
  ctx.stroke();

  // Eye
  ctx.fillStyle = '#222';
  ctx.beginPath();
  ctx.arc(17, -5, 1.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawMamaDuck(ctx, x, y, facing, waddle, hasWings, isMuddy, isSwimming, timeSec) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing, 1);

  const bob = Math.sin(waddle) * 2;

  if (isSwimming) {
    // Water ripples around Mama while swimming (wings off!)
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, 14, 26 + Math.sin(timeSec * 6) * 3, 9, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    drawEllipse(ctx, 0, 22, 22, 7);

    ctx.fillStyle = '#ff8c24';
    ctx.beginPath();
    ctx.ellipse(-7, 19 + bob * 0.4, 7, 4, 0, 0, Math.PI * 2);
    ctx.ellipse(7, 19 - bob * 0.4, 7, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Magic Flying Wings!
  if (hasWings) {
    const flap = Math.sin(timeSec * 11) * 7;
    ctx.fillStyle = '#ffe5ff';
    ctx.strokeStyle = '#ff99e6';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(-6, -12 + flap * 0.5, 18, 9, -0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Body
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#d9d9d9';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(-2, 4 + bob, 23, 17, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Mud spots if muddy!
  if (isMuddy) {
    ctx.fillStyle = '#8b5a2b';
    ctx.beginPath();
    ctx.arc(-8, 6 + bob, 5, 0, Math.PI * 2);
    ctx.arc(4, 9 + bob, 4, 0, Math.PI * 2);
    ctx.arc(-1, -1 + bob, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Head
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(13, -12 + bob, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Pink bow
  ctx.fillStyle = '#ff6b9d';
  ctx.beginPath();
  ctx.arc(8, -24 + bob, 4.5, 0, Math.PI * 2);
  ctx.arc(15, -24 + bob, 4.5, 0, Math.PI * 2);
  ctx.fill();

  // Beak & Eye
  ctx.fillStyle = '#ff9f1c';
  ctx.beginPath();
  ctx.ellipse(26, -10 + bob, 8, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#222';
  ctx.beginPath();
  ctx.arc(17, -14 + bob, 2.6, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawDuckling(ctx, x, y, facing, hasWings, isMuddy, timeSec) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing, 1);

  ctx.fillStyle = 'rgba(0,0,0,0.1)';
  drawEllipse(ctx, 0, 14, 13, 5);

  if (hasWings) {
    const flap = Math.sin(timeSec * 12) * 5;
    ctx.fillStyle = '#ffe5ff';
    ctx.strokeStyle = '#ff99e6';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(-4, -8 + flap * 0.4, 10, 5, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.fillStyle = '#ffe047';
  ctx.strokeStyle = '#e8b923';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(-1, 3, 13, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (isMuddy) {
    ctx.fillStyle = '#8b5a2b';
    ctx.beginPath();
    ctx.arc(-3, 5, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = '#ffe047';
  ctx.beginPath();
  ctx.arc(8, -7, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#ff8c24';
  ctx.beginPath();
  ctx.ellipse(17, -6, 5, 3, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#222';
  ctx.beginPath();
  ctx.arc(11, -9, 2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawSpeechTag(ctx, x, y, text) {
  ctx.save();
  ctx.font = 'bold 12px "Comic Sans MS", sans-serif';
  const w = ctx.measureText(text).width + 14;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
  ctx.strokeStyle = '#f4c95d';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x - w / 2, y - 13, w, 22, 11);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#5c3a1b';
  ctx.textAlign = 'center';
  ctx.fillText(text, x, y + 3);
  ctx.restore();
}

function drawGoingHomeGroup(ctx, timeSec) {
  const cx = HOUSE.x + HOUSE.w / 2;
  const cy = HOUSE.y + HOUSE.h / 2 + 8;

  // Everyone gathered happily & resting at home!
  drawUnicorn(ctx, cx - 95, cy - 10, 0.75, '#ffffff', '#ff7eb9');
  drawWingedGoat(ctx, cx + 95, cy - 12, -1, timeSec);
  drawMamaDuck(ctx, cx - 20, cy + 4, 1, 0, true, false, false, timeSec);
  drawDuckling(ctx, cx + 18, cy + 8, 1, true, false, timeSec);
  drawDuckling(ctx, cx + 38, cy + 12, 1, true, false, timeSec);

  ctx.fillStyle = '#5c3a1b';
  ctx.font = 'bold 18px "Comic Sans MS", sans-serif';
  ctx.textAlign = 'center';
  const zY = cy - 46 - ((timeSec * 18) % 18);
  ctx.fillText('Home Sweet Home! 💤🌈', cx, zY);
}
