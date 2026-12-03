// Game layout, 4 ducklings, muddy puddles, lake, magic rainbow, unicorns, goats, and number puzzles

export const CANVAS_W = 900;
export const CANVAS_H = 580;
export const GAME_DURATION_SECONDS = 240; // 4 minutes (generous for 4 ducklings + lake + rainbow!)

export const HOUSE = {
  x: 375,
  y: 445,
  w: 150,
  h: 110,
  doorX: 450,
  doorY: 465,
};

// Sparkling Lake where Mama Duck can swim, take off her wings, and wash off mud
export const LAKE = {
  x: 165,
  y: 345,
  rx: 105,
  ry: 68,
};

// Muddy puddles (puddle 0 surrounds Duckling #4 so at least one duckling requires getting muddy!)
export const MUD_PUDDLES = [
  { x: 745, y: 315, rx: 95, ry: 68 },
  { x: 345, y: 265, rx: 52, ry: 34 },
];

// Magic Rainbow zone at the top (no rain, just magic rainbow + clouds!)
export const RAINBOW = {
  centerX: 450,
  centerY: 165,
  radius: 175,
  playX: 450,
  playY: 108,
};

export const CLOUDS = [
  { x: 250, y: 112, r: 34 },
  { x: 650, y: 112, r: 34 },
  { x: 450, y: 58, r: 36 },
];

const DUCKLING_NAMES = ['Pip', 'Squeak', 'Fluffy', 'Sunny'];

const SAFE_DUCKLING_SPOTS = [
  { x: 110, y: 215 },
  { x: 585, y: 270 },
  { x: 145, y: 495 },
  { x: 675, y: 485 },
];

export function createInitialDucklings() {
  const shuffled = [...SAFE_DUCKLING_SPOTS].sort(() => Math.random() - 0.5);
  // First 3 ducklings in the sunny meadow, 4th duckling ("Sunny") in the middle of the big muddy puddle!
  const spots = [
    shuffled[0],
    shuffled[1],
    shuffled[2],
    { x: MUD_PUDDLES[0].x, y: MUD_PUDDLES[0].y },
  ];

  return spots.map((pos, i) => ({
    id: i,
    name: DUCKLING_NAMES[i],
    x: pos.x,
    y: pos.y,
    rescued: false,
    bobPhase: i * 1.4,
  }));
}

export function isPointInEllipse(px, py, ex, ey, rx, ry) {
  const dx = (px - ex) / rx;
  const dy = (py - ey) / ry;
  return dx * dx + dy * dy <= 1;
}

export function formatTime(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}
