import { sound } from './sound.js';

export const FIELD_WIDTH = 800;
export const FIELD_HEIGHT = 500;

export const LEVELS = [
  {
    level: 1,
    title: 'Sunny Garden',
    subtitle: 'Help Sammy catch 3 playful gophers!',
    goalGophers: 3,
    bgTint: '#d9f5cf',
  },
  {
    level: 2,
    title: 'Berry Patch',
    subtitle: 'Catch 4 gophers nibbling in the berries!',
    goalGophers: 4,
    bgTint: '#d5f2df',
  },
  {
    level: 3,
    title: 'Rainbow Meadow',
    subtitle: 'Final garden party! Catch 5 gophers!',
    goalGophers: 5,
    bgTint: '#e3f6d3',
  },
];

export const SPEED_PRESETS = {
  gentle: {
    label: 'Gentle',
    snakeSpeed: 112,
    gopherSpeed: 42,
    gopherReturnSpeed: 54,
  },
  normal: {
    label: 'Normal',
    snakeSpeed: 168,
    gopherSpeed: 66,
    gopherReturnSpeed: 82,
  },
};

const SEGMENT_SPACING = 11;
const INITIAL_SEGMENTS = 10;
const MAX_SEGMENTS = 30;
const MAX_FOOD = 5;
const MAX_GOPHERS = 3;

let nextId = 1;

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function dist(ax, ay, bx, by) {
  return Math.hypot(bx - ax, by - ay);
}

function createFlowers() {
  const colors = ['#ffb3c6', '#ffd166', '#cdb4db', '#a2d2ff', '#ffcad4'];
  const flowers = [];
  for (let i = 0; i < 24; i++) {
    const x = Math.floor(((i * 157.3) % (FIELD_WIDTH - 80)) + 40);
    const y = Math.floor(((i * 271.7) % (FIELD_HEIGHT - 80)) + 40);
    flowers.push({
      id: i + 1,
      x,
      y,
      color: colors[i % colors.length],
      size: 6 + (i % 3) * 2,
    });
  }
  return flowers;
}

function createHoles() {
  const coords = [
    { x: 120, y: 110 },
    { x: 400, y: 90 },
    { x: 680, y: 115 },
    { x: 150, y: 265 },
    { x: 650, y: 260 },
    { x: 125, y: 405 },
    { x: 405, y: 415 },
    { x: 675, y: 400 },
  ];
  return coords.map((c, idx) => ({
    id: idx + 1,
    x: c.x,
    y: c.y,
  }));
}

function spawnFoodItem(holes, existingFood) {
  const kinds = ['apple', 'carrot', 'berry'];
  for (let attempt = 0; attempt < 25; attempt++) {
    const x = 60 + Math.random() * (FIELD_WIDTH - 120);
    const y = 60 + Math.random() * (FIELD_HEIGHT - 120);
    const nearHole = holes.some((h) => dist(x, y, h.x, h.y) < 62);
    const nearFood = existingFood.some((f) => dist(x, y, f.x, f.y) < 48);
    if (!nearHole && !nearFood) {
      return {
        id: nextId++,
        x,
        y,
        kind: kinds[Math.floor(Math.random() * kinds.length)],
      };
    }
  }
  return {
    id: nextId++,
    x: 140 + Math.random() * (FIELD_WIDTH - 280),
    y: 120 + Math.random() * (FIELD_HEIGHT - 240),
    kind: 'apple',
  };
}

function createSnake() {
  const startX = FIELD_WIDTH / 2;
  const startY = FIELD_HEIGHT / 2;
  const segments = [];
  for (let i = 0; i < INITIAL_SEGMENTS; i++) {
    segments.push({ x: startX - i * SEGMENT_SPACING, y: startY });
  }
  return {
    segments,
    targetLength: INITIAL_SEGMENTS,
    angle: 0,
  };
}

export function createInitialState(levelIndex = 0) {
  const levelConfig = LEVELS[levelIndex] || LEVELS[0];
  const holes = createHoles();
  const foods = [];
  for (let i = 0; i < MAX_FOOD; i++) {
    foods.push(spawnFoodItem(holes, foods));
  }

  return {
    levelIndex,
    levelConfig,
    flowers: createFlowers(),
    holes,
    foods,
    gophers: [],
    particles: [],
    toasts: [],
    snake: createSnake(),
    gophersCaught: 0,
    goalGophers: levelConfig.goalGophers,
    elapsed: 0,
    gopherSpawnTimer: 0.4,
    foodSpawnTimer: 1.5,
    boingCooldown: 0,
  };
}

export function spawnToast(state, x, y, text, tone = 'info') {
  state.toasts.push({
    id: nextId++,
    x: clamp(x, 120, FIELD_WIDTH - 120),
    y: clamp(y, 50, FIELD_HEIGHT - 40),
    text,
    tone,
    life: 1.6,
    maxLife: 1.6,
  });
}

function spawnSparkles(particles, x, y, count, color = '#ffd166') {
  for (let i = 0; i < count; i++) {
    const a = (Math.PI * 2 * i) / count + Math.random() * 0.4;
    const spd = 28 + Math.random() * 52;
    particles.push({
      id: nextId++,
      x,
      y,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd,
      size: 4 + Math.random() * 4,
      color,
      life: 0.55,
      maxLife: 0.55,
    });
  }
}

function findNearest(x, y, list) {
  if (!list.length) return null;
  let best = list[0];
  let bestD = dist(x, y, best.x, best.y);
  for (let i = 1; i < list.length; i++) {
    const d = dist(x, y, list[i].x, list[i].y);
    if (d < bestD) {
      bestD = d;
      best = list[i];
    }
  }
  return best;
}

export function stepGame(state, dt, input, speedMode = 'gentle', muted = false) {
  const safeDt = Math.min(dt, 0.05);
  state.elapsed += safeDt;
  state.boingCooldown = Math.max(0, state.boingCooldown - safeDt);

  const preset = SPEED_PRESETS[speedMode] || SPEED_PRESETS.gentle;

  // 1. Update Snake Movement
  const snake = state.snake;
  const head = snake.segments[0];

  let dx = 0;
  let dy = 0;
  if (input.up) dy -= 1;
  if (input.down) dy += 1;
  if (input.left) dx -= 1;
  if (input.right) dx += 1;

  if (dx === 0 && dy === 0 && input.pointerActive) {
    const pdx = input.pointerX - head.x;
    const pdy = input.pointerY - head.y;
    const pdist = Math.hypot(pdx, pdy);
    if (pdist > 14) {
      dx = pdx / pdist;
      dy = pdy / pdist;
    }
  } else if (dx !== 0 || dy !== 0) {
    const len = Math.hypot(dx, dy);
    dx /= len;
    dy /= len;
  } else {
    dx = Math.cos(snake.angle);
    dy = Math.sin(snake.angle);
  }

  const targetAngle = Math.atan2(dy, dx);
  let angleDiff = targetAngle - snake.angle;
  while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
  while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
  snake.angle += angleDiff * Math.min(1, safeDt * 12);

  let nextX = head.x + Math.cos(snake.angle) * preset.snakeSpeed * safeDt;
  let nextY = head.y + Math.sin(snake.angle) * preset.snakeSpeed * safeDt;

  // Gentle fence bounce instead of harsh wall death
  const margin = 26;
  let bounced = false;
  let vx = Math.cos(snake.angle);
  let vy = Math.sin(snake.angle);

  if (nextX < margin) {
    nextX = margin + 2;
    vx = Math.abs(vx);
    bounced = true;
  } else if (nextX > FIELD_WIDTH - margin) {
    nextX = FIELD_WIDTH - margin - 2;
    vx = -Math.abs(vx);
    bounced = true;
  }

  if (nextY < margin) {
    nextY = margin + 2;
    vy = Math.abs(vy);
    bounced = true;
  } else if (nextY > FIELD_HEIGHT - margin) {
    nextY = FIELD_HEIGHT - margin - 2;
    vy = -Math.abs(vy);
    bounced = true;
  }

  if (bounced) {
    snake.angle = Math.atan2(vy, vx);
    if (state.boingCooldown <= 0) {
      state.boingCooldown = 1.0;
      sound.boing(muted);
      spawnToast(state, nextX, nextY - 12, "Boing! Let's turn around!", 'boing');
      spawnSparkles(state.particles, nextX, nextY, 5, '#ffd166');
    }
  }

  head.x = nextX;
  head.y = nextY;

  // Follow-the-leader segment chain
  for (let i = 1; i < snake.segments.length; i++) {
    const prev = snake.segments[i - 1];
    const curr = snake.segments[i];
    const segDx = prev.x - curr.x;
    const segDy = prev.y - curr.y;
    const d = Math.hypot(segDx, segDy);
    if (d > SEGMENT_SPACING) {
      const pull = (d - SEGMENT_SPACING) / d;
      curr.x += segDx * pull;
      curr.y += segDy * pull;
    }
  }

  while (snake.segments.length < snake.targetLength) {
    const tail = snake.segments[snake.segments.length - 1];
    snake.segments.push({ x: tail.x, y: tail.y });
  }

  // 2. Spawn Garden Treats
  state.foodSpawnTimer -= safeDt;
  if (state.foodSpawnTimer <= 0) {
    if (state.foods.length < MAX_FOOD) {
      state.foods.push(spawnFoodItem(state.holes, state.foods));
    }
    state.foodSpawnTimer = 2.0;
  }

  // 3. Spawn Playful Gophers
  state.gopherSpawnTimer -= safeDt;
  if (state.gopherSpawnTimer <= 0) {
    if (state.gophers.length < MAX_GOPHERS) {
      const hole = state.holes[Math.floor(Math.random() * state.holes.length)];
      const holeBusy = state.gophers.some((g) => dist(g.x, g.y, hole.x, hole.y) < 32);
      if (!holeBusy) {
        state.gophers.push({
          id: nextId++,
          x: hole.x,
          y: hole.y,
          vx: 0,
          vy: 0,
          state: 'emerging',
          popProgress: 0,
          stateTimer: 0,
          age: 0,
          targetHole: hole,
          targetFoodId: null,
        });
        sound.gopherPop(muted);
      }
    }
    state.gopherSpawnTimer = 1.25;
  }

  // 4. Update Gophers & Check Friendly Catch
  let caughtGopher = false;
  const remainingGophers = [];
  for (let i = 0; i < state.gophers.length; i++) {
    const g = state.gophers[i];
    g.age += safeDt;

    const canCatch = g.state !== 'emerging' || g.popProgress > 0.45;
    if (!caughtGopher && canCatch && dist(head.x, head.y, g.x, g.y) < 28) {
      caughtGopher = true;
      state.gophersCaught += 1;
      snake.targetLength = Math.min(MAX_SEGMENTS, snake.targetLength + 2);
      spawnSparkles(state.particles, g.x, g.y, 10, '#ff8fab');
      spawnToast(state, g.x, g.y - 16, 'Yay! Found a gopher!', 'yay');
      sound.catchGopher(muted);
      continue;
    }

    if (g.state === 'emerging') {
      g.popProgress += safeDt * 2.4;
      if (g.popProgress >= 1) {
        g.popProgress = 1;
        g.state = 'seeking';
      }
    } else if (g.state === 'seeking') {
      let targetFood = state.foods.find((f) => f.id === g.targetFoodId);
      if (!targetFood) {
        targetFood = findNearest(g.x, g.y, state.foods);
        g.targetFoodId = targetFood ? targetFood.id : null;
      }

      if (targetFood && g.age < 12) {
        const fdx = targetFood.x - g.x;
        const fdy = targetFood.y - g.y;
        const fd = Math.hypot(fdx, fdy);
        if (fd < 16) {
          g.state = 'eating';
          g.stateTimer = 0.45;
          g.vx = 0;
          g.vy = 0;
          state.foods = state.foods.filter((f) => f.id !== targetFood.id);
          spawnSparkles(state.particles, targetFood.x, targetFood.y, 5, '#ffd166');
          sound.gopherNibble(muted);
        } else {
          g.vx = (fdx / fd) * preset.gopherSpeed;
          g.vy = (fdy / fd) * preset.gopherSpeed;
          g.x = clamp(g.x + g.vx * safeDt, 28, FIELD_WIDTH - 28);
          g.y = clamp(g.y + g.vy * safeDt, 28, FIELD_HEIGHT - 28);
        }
      } else {
        g.targetHole = findNearest(g.x, g.y, state.holes);
        g.state = 'returning';
      }
    } else if (g.state === 'eating') {
      g.stateTimer -= safeDt;
      if (g.stateTimer <= 0) {
        g.targetHole = findNearest(g.x, g.y, state.holes);
        g.state = 'returning';
      }
    } else if (g.state === 'returning') {
      const hole = g.targetHole || findNearest(g.x, g.y, state.holes);
      const hdx = hole.x - g.x;
      const hdy = hole.y - g.y;
      const hd = Math.hypot(hdx, hdy);
      if (hd < 10) {
        g.state = 'retreating';
        g.vx = 0;
        g.vy = 0;
      } else {
        g.vx = (hdx / hd) * preset.gopherReturnSpeed;
        g.vy = (hdy / hd) * preset.gopherReturnSpeed;
        g.x += g.vx * safeDt;
        g.y += g.vy * safeDt;
      }
    } else if (g.state === 'retreating') {
      g.popProgress -= safeDt * 3.0;
      if (g.popProgress <= 0) {
        continue;
      }
    }

    remainingGophers.push(g);
  }
  state.gophers = remainingGophers;

  // 5. Update Particles & Toasts
  state.particles = state.particles
    .map((p) => ({
      ...p,
      life: p.life - safeDt,
      x: p.x + p.vx * safeDt,
      y: p.y + p.vy * safeDt,
    }))
    .filter((p) => p.life > 0);

  state.toasts = state.toasts
    .map((t) => ({
      ...t,
      life: t.life - safeDt,
      y: t.y - 14 * safeDt,
    }))
    .filter((t) => t.life > 0);

  return { caughtGopher };
}
