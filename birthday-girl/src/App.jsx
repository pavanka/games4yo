import React, { useEffect, useRef, useState } from 'react';
import PartyScene from './components/PartyScene';
import SleepoverScene from './components/SleepoverScene';
import BedtimeScene from './components/BedtimeScene';
import MorningGiftScene from './components/MorningGiftScene';
import {
  UnifiedPuzzleCard,
  generateAdaptivePuzzle,
  getMuted,
  getSuggestedTimeLimit,
  playBlowCandle,
  playClick,
  playHappyBirthday,
  playLevelComplete,
  playLullaby,
  playSplash,
  playTwinkle,
  setMuted,
} from '@aira/puzzle-engine';

const LEVEL_INFO = [
  { id: 1, title: 'Birthday Party', icon: '🎂', desc: 'Blow 4 candles & cut the cake!' },
  { id: 2, title: 'Tent Sleepover', icon: '⛺', desc: 'See shooting stars under the night sky!' },
  { id: 3, title: 'Bedtime Routine', icon: '🌙', desc: 'Brush, eat, bath, read & sleep!' },
  { id: 4, title: 'Morning Gifts', icon: '🎁', desc: 'Lift gift boxes & find the duck picture!' },
];

const MORNING_GIFTS = [
  { label: 'Lift Gift #1 to see the surprise inside!', reveal: 'A Picture of a Duck! 🦆' },
  { label: 'Lift Gift #2 to see what you got!', reveal: 'A Cuddly Teddy Bear! 🧸' },
  { label: 'Lift Gift #3 for your last morning surprise!', reveal: 'A Sparkly Storybook! 📖' },
];

const BEDTIME_STEPS = [
  { label: 'Brush your teeth!', word: 'BRUSH', sound: 'click' },
  { label: 'Eat your yummy meal!', word: 'EAT', sound: 'click' },
  { label: 'Splash in the bubble bath!', word: 'BATH', sound: 'splash' },
  { label: 'Read a book with Mom & Dad!', word: 'BOOK', sound: 'click' },
  { label: 'Tuck in and go to sleep!', word: 'SLEEP', sound: 'lullaby' },
];

const SLEEPOVER_PROMPTS = [
  { label: 'Set up the cozy tent!', word: 'TENT' },
  { label: 'Make a wish on a shooting star!', word: 'STAR' },
  { label: 'Look at the glowing moon!', word: 'MOON' },
  { label: 'Cozy up in your sleeping bag!', word: 'CAMP' },
  { label: 'Catch one more shooting star!', word: 'GLOW' },
];

export default function App() {
  const [screen, setScreen] = useState('start'); // 'start' | 'play' | 'levelDone' | 'victory'
  const [level, setLevel] = useState(1);
  const [score, setScore] = useState(0);
  const [muted, setMutedState] = useState(getMuted());

  // Level 1 state
  const [candlesLit, setCandlesLit] = useState([true, true, true, true]);
  const [readyToBlowIndex, setReadyToBlowIndex] = useState(null);
  const [cakeCut, setCakeCut] = useState(false);
  const [isSinging, setIsSinging] = useState(false);
  const [lyricIndex, setLyricIndex] = useState(0);
  const stopSongRef = useRef(null);

  // Level 2 state
  const [sleepoverStep, setSleepoverStep] = useState(0);
  const [shootingStarKey, setShootingStarKey] = useState(0);

  // Level 3 state
  const [bedtimeStep, setBedtimeStep] = useState(0);
  const [bedtimeCompleted, setBedtimeCompleted] = useState([]);

  // Level 4 state (Morning Gifts)
  const [giftsOpened, setGiftsOpened] = useState([false, false, false]);
  const [readyToOpenGift, setReadyToOpenGift] = useState(null);

  // Current active puzzle
  const [puzzle, setPuzzle] = useState(null);

  const stopHappyBirthday = () => {
    if (stopSongRef.current) {
      stopSongRef.current();
      stopSongRef.current = null;
    }
    setIsSinging(false);
  };

  useEffect(() => {
    return () => stopHappyBirthday();
  }, []);

  // Spacebar / Enter shortcuts for non-puzzle screens & candle/gift opening
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key !== ' ' && e.key !== 'Enter') return;
      if (document.activeElement?.tagName === 'BUTTON') return;

      if (screen === 'start') {
        e.preventDefault();
        handleStartGame();
      } else if (screen === 'play' && level === 1 && readyToBlowIndex !== null) {
        e.preventDefault();
        handleBlowCandle(readyToBlowIndex);
      } else if (screen === 'play' && level === 4 && readyToOpenGift !== null) {
        e.preventDefault();
        handleOpenGift(readyToOpenGift);
      } else if (screen === 'levelDone') {
        e.preventDefault();
        playClick();
        startLevel(level + 1);
      } else if (screen === 'victory') {
        e.preventDefault();
        handleStartGame();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    setMutedState(next);
    if (next) stopHappyBirthday();
  };

  const startLevel = (lvl) => {
    stopHappyBirthday();
    setLevel(lvl);
    setScreen('play');

    if (lvl === 1) {
      setCandlesLit([true, true, true, true]);
      setReadyToBlowIndex(null);
      setCakeCut(false);
      setPuzzle(generateAdaptivePuzzle({ theme: 'party', kind: 'math', promptPrefix: 'Candle 1:' }));
      setIsSinging(true);
      setLyricIndex(0);
      stopSongRef.current = playHappyBirthday((phrase) => setLyricIndex(phrase));
    } else if (lvl === 2) {
      setSleepoverStep(0);
      setShootingStarKey(0);
      setPuzzle(
        generateAdaptivePuzzle({
          theme: 'sleepover',
          kind: 'reading',
          preferredWord: SLEEPOVER_PROMPTS[0].word,
        })
      );
    } else if (lvl === 3) {
      setBedtimeStep(0);
      setBedtimeCompleted([]);
      setPuzzle(
        generateAdaptivePuzzle({
          theme: 'bedtime',
          kind: 'reading',
          preferredWord: BEDTIME_STEPS[0].word,
        })
      );
    } else if (lvl === 4) {
      setGiftsOpened([false, false, false]);
      setReadyToOpenGift(null);
      setPuzzle(generateAdaptivePuzzle({ theme: 'party', kind: 'odd-one-out' }));
    }
  };

  const handleStartGame = () => {
    playClick();
    setScore(0);
    startLevel(1);
  };

  const handlePuzzleSolved = (points) => {
    setScore((s) => s + points);

    if (level === 1) {
      const nextLitIdx = candlesLit.findIndex((lit) => lit);
      if (nextLitIdx !== -1) {
        // Let her blow out this candle!
        setReadyToBlowIndex(nextLitIdx);
      } else if (!cakeCut) {
        // Cut the cake!
        setCakeCut(true);
        playLevelComplete();
        setTimeout(() => {
          stopHappyBirthday();
          setScreen('levelDone');
        }, 1400);
      }
    } else if (level === 2) {
      playTwinkle();
      setShootingStarKey((k) => k + 1);
      const nextStep = sleepoverStep + 1;
      if (nextStep >= SLEEPOVER_PROMPTS.length) {
        setSleepoverStep(nextStep);
        playLevelComplete();
        setTimeout(() => setScreen('levelDone'), 1400);
      } else {
        setSleepoverStep(nextStep);
        const preferKind = nextStep % 2 === 1 ? 'math' : 'auto';
        setPuzzle(
          generateAdaptivePuzzle({
            theme: 'sleepover',
            kind: preferKind,
            preferredWord: SLEEPOVER_PROMPTS[nextStep].word,
          })
        );
      }
    } else if (level === 3) {
      const stepMeta = BEDTIME_STEPS[bedtimeStep];
      if (stepMeta?.sound === 'splash') playSplash();
      if (stepMeta?.sound === 'lullaby') playLullaby();

      setBedtimeCompleted((prev) => [...prev, bedtimeStep]);
      const nextStep = bedtimeStep + 1;

      if (nextStep >= BEDTIME_STEPS.length) {
        playLevelComplete();
        setTimeout(() => setScreen('levelDone'), 1800);
      } else {
        setBedtimeStep(nextStep);
        const preferKind = nextStep % 2 === 1 ? 'math' : 'auto';
        setPuzzle(
          generateAdaptivePuzzle({
            theme: 'bedtime',
            kind: preferKind,
            preferredWord: BEDTIME_STEPS[nextStep].word,
          })
        );
      }
    } else if (level === 4) {
      const nextGiftIdx = giftsOpened.findIndex((opened) => !opened);
      if (nextGiftIdx !== -1) {
        setReadyToOpenGift(nextGiftIdx);
      }
    }
  };

  const handleOpenGift = (idx) => {
    if (readyToOpenGift !== idx) return;
    playTwinkle();
    const updated = [...giftsOpened];
    updated[idx] = true;
    setGiftsOpened(updated);
    setReadyToOpenGift(null);

    const remaining = updated.filter((o) => !o).length;
    if (remaining > 0) {
      setPuzzle(
        generateAdaptivePuzzle({
          theme: 'party',
          kind: remaining === 1 ? 'odd-one-out' : 'auto',
        })
      );
    } else {
      playLevelComplete();
      setTimeout(() => setScreen('victory'), 1500);
    }
  };

  const handleBlowCandle = (idx) => {
    if (readyToBlowIndex !== idx) return;
    playBlowCandle();
    const updated = [...candlesLit];
    updated[idx] = false;
    setCandlesLit(updated);
    setReadyToBlowIndex(null);

    const remaining = updated.filter(Boolean).length;
    if (remaining > 0) {
      const nextCandleNum = 4 - remaining + 1;
      setPuzzle(
        generateAdaptivePuzzle({
          theme: 'party',
          kind: nextCandleNum === 2 ? 'odd-one-out' : nextCandleNum % 2 === 0 ? 'auto' : 'math',
          promptPrefix: `Candle ${nextCandleNum}:`,
        })
      );
    } else {
      // All 4 candles blown! Now puzzle to cut the cake
      setPuzzle(
        generateAdaptivePuzzle({
          theme: 'party',
          kind: 'reading',
          preferredWord: 'CAKE',
        })
      );
    }
  };

  const singAgain = () => {
    stopHappyBirthday();
    setIsSinging(true);
    setLyricIndex(0);
    stopSongRef.current = playHappyBirthday((phrase) => setLyricIndex(phrase));
  };

  return (
    <div className="app-shell">
      <header className="top-bar">
        <div className="brand" onClick={() => { stopHappyBirthday(); setScreen('start'); }}>
          🎂 <span>Birthday Adventure</span>
        </div>

        <div className="hud-pills">
          {screen !== 'start' && (
            <div className="hud-pill">Level {level} / 4</div>
          )}
          <div className="hud-pill score-pill">⭐ {score} pts</div>
          <button type="button" className="mute-btn" onClick={toggleMute}>
            {muted ? '🔇 Muted' : '🔊 Sound On'}
          </button>
        </div>
      </header>

      <main className="main-stage">
        {screen === 'start' && (
          <div className="card start-card">
            <div className="hero-emoji">🎂🎉⛺🌠🌙</div>
            <h1>Happy 4th Birthday!</h1>
            <p className="lead-text">
              Join your friends for a birthday party, a starry tent sleepover, and a cozy bedtime routine!
              Solve fun reading and addition puzzles along the way.
            </p>

            <button type="button" className="primary-btn big-btn" onClick={handleStartGame}>
              🎈 Start Birthday Party! <span className="space-hint">Spacebar ␣</span>
            </button>

            <div className="level-select-row">
              {LEVEL_INFO.map((lvl) => (
                <button
                  key={lvl.id}
                  type="button"
                  className="level-pick-btn"
                  onClick={() => {
                    playClick();
                    startLevel(lvl.id);
                  }}
                >
                  <span className="lvl-icon">{lvl.icon}</span>
                  <strong>Level {lvl.id}: {lvl.title}</strong>
                  <small>{lvl.desc}</small>
                </button>
              ))}
            </div>
          </div>
        )}

        {screen === 'play' && (
          <div className="game-layout">
            <div className="scene-column">
              {level === 1 && (
                <>
                  <PartyScene
                    candlesLit={candlesLit}
                    cakeCut={cakeCut}
                    isSinging={isSinging}
                    lyricIndex={lyricIndex}
                    readyToBlowIndex={readyToBlowIndex}
                    onBlowCandle={handleBlowCandle}
                  />
                  <div className="scene-controls">
                    <button type="button" className="secondary-btn" onClick={singAgain}>
                      🎵 Sing “Happy Birthday”
                    </button>
                    <span className="status-chip">
                      🕯️ Candles left: {candlesLit.filter(Boolean).length} / 4
                    </span>
                  </div>
                </>
              )}

              {level === 2 && (
                <>
                  <SleepoverScene
                    starsLit={sleepoverStep}
                    totalStars={SLEEPOVER_PROMPTS.length}
                    shootingStarKey={shootingStarKey}
                  />
                  <div className="scene-controls">
                    <span className="status-chip">
                      🌠 Shooting Stars: {sleepoverStep} / {SLEEPOVER_PROMPTS.length}
                    </span>
                  </div>
                </>
              )}

              {level === 3 && (
                <>
                  <BedtimeScene
                    currentStepIndex={bedtimeStep}
                    completedSteps={bedtimeCompleted}
                  />
                  <div className="scene-controls">
                    <span className="status-chip">
                      🌙 Step {bedtimeStep + 1} of {BEDTIME_STEPS.length}:{' '}
                      {BEDTIME_STEPS[bedtimeStep]?.label}
                    </span>
                  </div>
                </>
              )}

              {level === 4 && (
                <>
                  <MorningGiftScene
                    giftsOpened={giftsOpened}
                    readyToOpenIndex={readyToOpenGift}
                    onOpenGift={handleOpenGift}
                  />
                  <div className="scene-controls">
                    <span className="status-chip">
                      🎁 Gifts opened: {giftsOpened.filter(Boolean).length} / 3
                    </span>
                  </div>
                </>
              )}
            </div>

            <div className="puzzle-column">
              {level === 1 && readyToBlowIndex !== null ? (
                <div className="blow-prompt-card">
                  <div className="blow-emoji">🌬️🕯️</div>
                  <h2>Make a wish!</h2>
                  <p>
                    You solved the puzzle! Press <strong>Spacebar</strong> (or tap below) to blow out Candle #{readyToBlowIndex + 1}!
                  </p>
                  <button
                    type="button"
                    className="primary-btn big-btn"
                    onClick={() => handleBlowCandle(readyToBlowIndex)}
                  >
                    💨 Blow Candle #{readyToBlowIndex + 1}! <span className="space-hint">Spacebar ␣</span>
                  </button>
                </div>
              ) : level === 1 && cakeCut ? (
                <div className="blow-prompt-card">
                  <div className="blow-emoji">🍰🥳</div>
                  <h2>Yum! Cake for everyone!</h2>
                  <p>All your friends got a slice of birthday cake!</p>
                </div>
              ) : level === 4 && readyToOpenGift !== null ? (
                <div className="blow-prompt-card">
                  <div className="blow-emoji">🎁✨</div>
                  <h2>Lift the Gift Box!</h2>
                  <p>
                    Press <strong>Spacebar</strong> (or tap below) to lift the lid on Gift #{readyToOpenGift + 1}!
                  </p>
                  <button
                    type="button"
                    className="primary-btn big-btn"
                    onClick={() => handleOpenGift(readyToOpenGift)}
                  >
                    🎁 Open Gift #{readyToOpenGift + 1}! <span className="space-hint">Spacebar ␣</span>
                  </button>
                </div>
              ) : level === 4 && giftsOpened.every(Boolean) ? (
                <div className="blow-prompt-card">
                  <div className="blow-emoji">🦆🧸📖</div>
                  <h2>Yay! You opened all your morning gifts!</h2>
                  <p>Look at that cute duck picture!</p>
                </div>
              ) : (
                puzzle && (
                  <UnifiedPuzzleCard
                    game="birthday-girl"
                    puzzle={puzzle}
                    timeLimit={getSuggestedTimeLimit(puzzle, level === 1 ? 35 : level === 2 ? 40 : 45)}
                    onSolved={handlePuzzleSolved}
                    actionLabel={
                      level === 1
                        ? candlesLit.some(Boolean)
                          ? `Solve to blow Candle #${candlesLit.findIndex(Boolean) + 1}!`
                          : 'Solve to cut the birthday cake!'
                        : level === 2
                        ? SLEEPOVER_PROMPTS[sleepoverStep]?.label
                        : level === 3
                        ? BEDTIME_STEPS[bedtimeStep]?.label
                        : MORNING_GIFTS[giftsOpened.filter(Boolean).length]?.label || 'Open your gift!'
                    }
                  />
                )
              )}
            </div>
          </div>
        )}

        {screen === 'levelDone' && (
          <div className="card celebration-card">
            <div className="hero-emoji">
              {level === 1 ? '🍰🎉' : level === 2 ? '🌠⛺' : '☀️🎁'}
            </div>
            <h2>
              {level === 1
                ? 'Hooray! Birthday Cake Time!'
                : level === 2
                ? 'What a Magical Starry Sleepover!'
                : 'Good Morning! Gift Time!'}
            </h2>
            <p className="lead-text">
              {level === 1
                ? 'You blew out all 4 candles and shared cake with your friends! Next up: a sleepover in the tent under the stars!'
                : level === 2
                ? 'You spotted all the shooting stars from your tent! Now it’s time for your cozy bedtime routine.'
                : 'You had sweet dreams all night! Now wake up in the morning to open your birthday gifts—including a picture of a duck!'}
            </p>
            <div className="score-banner">⭐ Total Score: {score} pts</div>
            <button
              type="button"
              className="primary-btn big-btn"
              onClick={() => {
                playClick();
                startLevel(level + 1);
              }}
            >
              ➡️ Go to Level {level + 1}: {LEVEL_INFO[level]?.title} <span className="space-hint">Spacebar ␣</span>
            </button>
          </div>
        )}

        {screen === 'victory' && (
          <div className="card celebration-card">
            <div className="hero-emoji">🌙✨😴🏆</div>
            <h2>Goodnight, Birthday Star!</h2>
            <p className="lead-text">
              You celebrated your 4th birthday, watched shooting stars in the tent, brushed your teeth, ate dinner, took a bath, read with Mom &amp; Dad, and went to sleep!
            </p>
            <div className="score-banner">🏆 Final Score: {score} pts</div>
            <div className="victory-actions">
              <button type="button" className="primary-btn big-btn" onClick={handleStartGame}>
                🔄 Play Again!
              </button>
              <button
                type="button"
                className="secondary-btn"
                onClick={() => setScreen('start')}
              >
                🏠 Home Menu
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
