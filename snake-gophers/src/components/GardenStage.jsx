import { FIELD_HEIGHT, FIELD_WIDTH } from '../game/engine.js';

function FoodIcon({ food, elapsed }) {
  const bob = Math.sin(elapsed * 3.2 + food.x * 0.05) * 2;
  const transform = `translate(${food.x}, ${food.y + bob})`;

  if (food.kind === 'apple') {
    return (
      <g transform={transform}>
        <ellipse cx="0" cy="11" rx="9" ry="3.5" fill="rgba(60, 95, 55, 0.16)" />
        <path d="M 0 -7 Q 2 -13 6 -13" stroke="#7f5539" strokeWidth="2.4" fill="none" strokeLinecap="round" />
        <ellipse cx="5" cy="-10" rx="4.5" ry="2.5" transform="rotate(-25 5 -10)" fill="#70c167" />
        <circle cx="-3.5" cy="1" r="8.5" fill="#ff6b6b" />
        <circle cx="3.5" cy="1" r="8.5" fill="#ff6b6b" />
        <ellipse cx="-3" cy="-2" rx="2.5" ry="4" transform="rotate(-20 -3 -2)" fill="#ffa6a6" opacity="0.7" />
      </g>
    );
  }

  if (food.kind === 'carrot') {
    return (
      <g transform={transform}>
        <ellipse cx="0" cy="12" rx="8" ry="3" fill="rgba(60, 95, 55, 0.16)" />
        <path d="M -3 -7 Q -6 -14 -2 -14 Q 0 -10 0 -7" fill="#5ec269" />
        <path d="M 0 -7 Q 0 -15 3 -14 Q 3 -10 1 -7" fill="#46a853" />
        <path d="M 2 -7 Q 7 -13 6 -10 Q 4 -7 2 -6" fill="#5ec269" />
        <path d="M -7 -5 Q 0 -8 7 -5 L 1.5 10 Q 0 12 -1.5 10 Z" fill="#ff9f43" />
        <path d="M -3 -2 L 1 -2 M -2 2 L 2 2" stroke="#e67e22" strokeWidth="1.4" strokeLinecap="round" />
      </g>
    );
  }

  // Berry
  return (
    <g transform={transform}>
      <ellipse cx="0" cy="11" rx="8.5" ry="3" fill="rgba(60, 95, 55, 0.16)" />
      <circle cx="-4" cy="2" r="6" fill="#9b72cf" />
      <circle cx="4" cy="2" r="6" fill="#8b5fbf" />
      <circle cx="0" cy="-2" r="6.5" fill="#a882dd" />
      <ellipse cx="-2" cy="-4" rx="2" ry="1.4" fill="#d8c3f5" />
      <path d="M -5 -8 L 0 -6 L 5 -8 L 2 -11 L -2 -11 Z" fill="#63c168" />
    </g>
  );
}

function GopherSprite({ gopher, elapsed }) {
  const scale =
    gopher.state === 'emerging' || gopher.state === 'retreating'
      ? Math.max(0.2, gopher.popProgress)
      : 1;
  const waddle =
    gopher.state === 'seeking' || gopher.state === 'returning'
      ? Math.sin(elapsed * 12 + gopher.id) * 2
      : 0;
  const flip = gopher.vx < -4 ? -1 : 1;

  return (
    <g transform={`translate(${gopher.x}, ${gopher.y + waddle}) scale(${flip * scale}, ${scale})`}>
      {/* Soft shadow */}
      <ellipse cx="0" cy="14" rx="14" ry="5" fill="rgba(60, 95, 55, 0.2)" />
      {/* Cute round ears */}
      <circle cx="-9" cy="-12" r="5" fill="#b07d56" />
      <circle cx="-9" cy="-12" r="2.6" fill="#f7b2bd" />
      <circle cx="9" cy="-12" r="5" fill="#b07d56" />
      <circle cx="9" cy="-12" r="2.6" fill="#f7b2bd" />
      {/* Chubby body */}
      <ellipse cx="0" cy="3" rx="14" ry="12" fill="#c68f65" />
      <ellipse cx="0" cy="5" rx="9" ry="8" fill="#f3d5b5" />
      {/* Head */}
      <circle cx="0" cy="-5" r="12" fill="#c68f65" />
      {/* Rosy cheeks */}
      <circle cx="-7.5" cy="-2.5" r="3" fill="#ff9ebb" opacity="0.75" />
      <circle cx="7.5" cy="-2.5" r="3" fill="#ff9ebb" opacity="0.75" />
      {/* Big sparkly eyes */}
      <circle cx="-4.5" cy="-7" r="2.6" fill="#2b2d42" />
      <circle cx="4.5" cy="-7" r="2.6" fill="#2b2d42" />
      <circle cx="-3.8" cy="-7.8" r="0.9" fill="#ffffff" />
      <circle cx="5.2" cy="-7.8" r="0.9" fill="#ffffff" />
      {/* Cute nose & buck teeth */}
      <ellipse cx="0" cy="-3.5" rx="2.8" ry="2" fill="#ff758f" />
      <rect x="-2.4" y="-1" width="2.2" height="3.5" rx="0.8" fill="#ffffff" />
      <rect x="0.2" y="-1" width="2.2" height="3.5" rx="0.8" fill="#ffffff" />
      {/* Little paws */}
      <ellipse cx="-8" cy="12" rx="4" ry="2.5" fill="#a47148" />
      <ellipse cx="8" cy="12" rx="4" ry="2.5" fill="#a47148" />
    </g>
  );
}

function SnakeSprite({ snake, elapsed }) {
  const { segments, angle } = snake;
  if (!segments.length) return null;

  const head = segments[0];
  const angleDeg = (angle * 180) / Math.PI;
  const tongueWag = Math.sin(elapsed * 7) > 0;

  return (
    <g>
      {/* Rounded body segments from tail to neck */}
      {[...segments]
        .reverse()
        .slice(0, -1)
        .map((seg, revIdx) => {
          const i = segments.length - 1 - revIdx;
          const t = i / segments.length;
          const r = Math.max(7, 15 * (1 - t * 0.48));
          const isSpot = i % 2 === 0;
          return (
            <g key={i} transform={`translate(${seg.x}, ${seg.y})`}>
              <circle cx="0" cy="3" r={r} fill="rgba(55, 105, 65, 0.14)" />
              <circle cx="0" cy="0" r={r} fill={isSpot ? '#57cc78' : '#70db8d'} />
              {isSpot && <circle cx="0" cy="-1" r={r * 0.42} fill="#ffe66d" opacity="0.65" />}
            </g>
          );
        })}

      {/* Smiling Sammy Head */}
      <g transform={`translate(${head.x}, ${head.y}) rotate(${angleDeg})`}>
        {/* Cute little pink tongue */}
        <path
          d={tongueWag ? 'M 14 0 L 23 0 L 26 -2.5 M 23 0 L 26 2.5' : 'M 14 0 L 19 0'}
          stroke="#ff6b9d"
          strokeWidth="2.4"
          strokeLinecap="round"
          fill="none"
        />
        {/* Head shadow */}
        <ellipse cx="2" cy="3" rx="17" ry="14" fill="rgba(55, 105, 65, 0.18)" />
        {/* Friendly rounded head */}
        <ellipse cx="2" cy="0" rx="17" ry="14" fill="#57cc78" />
        {/* Rosy cheeks */}
        <circle cx="4" cy="-8.5" r="3.4" fill="#ff9ebb" opacity="0.75" />
        <circle cx="4" cy="8.5" r="3.4" fill="#ff9ebb" opacity="0.75" />
        {/* Big friendly eyes */}
        <circle cx="6" cy="-6" r="4.5" fill="#ffffff" />
        <circle cx="6" cy="6" r="4.5" fill="#ffffff" />
        <circle cx="7.4" cy="-6" r="2.4" fill="#2b2d42" />
        <circle cx="7.4" cy="6" r="2.4" fill="#2b2d42" />
        <circle cx="8.2" cy="-6.9" r="0.9" fill="#ffffff" />
        <circle cx="8.2" cy="5.1" r="0.9" fill="#ffffff" />
        {/* Happy smile */}
        <path d="M 11 -3 Q 14.5 0 11 3" stroke="#2c5e3b" strokeWidth="1.8" fill="none" strokeLinecap="round" />
      </g>
    </g>
  );
}

export default function GardenStage({ state, onPointerDown, onPointerMove, onPointerUp }) {
  const { levelConfig, flowers, holes, foods, gophers, snake, particles, toasts, elapsed } = state;

  return (
    <svg
      viewBox={`0 0 ${FIELD_WIDTH} ${FIELD_HEIGHT}`}
      className="stage-svg"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onPointerLeave={onPointerUp}
      aria-label="Garden play area"
    >
      <defs>
        <radialGradient id="meadowGlow" cx="50%" cy="45%" r="65%">
          <stop offset="0%" stopColor="#effce8" />
          <stop offset="100%" stopColor={levelConfig.bgTint || '#d9f5cf'} />
        </radialGradient>
      </defs>

      {/* Soft pastel meadow */}
      <rect x="0" y="0" width={FIELD_WIDTH} height={FIELD_HEIGHT} rx="22" fill="url(#meadowGlow)" />

      {/* Gentle decorative garden patches */}
      <ellipse cx="190" cy="170" rx="110" ry="62" fill="#c9efc0" opacity="0.45" />
      <ellipse cx="590" cy="340" rx="130" ry="70" fill="#c9efc0" opacity="0.45" />
      <ellipse cx="420" cy="240" rx="95" ry="50" fill="#e8fae0" opacity="0.6" />

      {/* Soft rounded garden fence border */}
      <rect
        x="10"
        y="10"
        width={FIELD_WIDTH - 20}
        height={FIELD_HEIGHT - 20}
        rx="20"
        fill="none"
        stroke="#a7dca0"
        strokeWidth="8"
        strokeDasharray="18 10"
        strokeLinecap="round"
      />

      {/* Pastel flowers */}
      {flowers.map((fl) => (
        <g key={fl.id} transform={`translate(${fl.x}, ${fl.y})`}>
          <circle cx="0" cy={-fl.size * 0.55} r={fl.size * 0.45} fill={fl.color} opacity="0.85" />
          <circle cx={fl.size * 0.52} cy="0" r={fl.size * 0.45} fill={fl.color} opacity="0.85" />
          <circle cx="0" cy={fl.size * 0.55} r={fl.size * 0.45} fill={fl.color} opacity="0.85" />
          <circle cx={-fl.size * 0.52} cy="0" r={fl.size * 0.45} fill={fl.color} opacity="0.85" />
          <circle cx="0" cy="0" r={fl.size * 0.35} fill="#ffe66d" />
        </g>
      ))}

      {/* Cozy gopher burrows */}
      {holes.map((hole) => (
        <g key={hole.id} transform={`translate(${hole.x}, ${hole.y})`}>
          <ellipse cx="0" cy="3" rx="25" ry="13" fill="#b7d89c" />
          <ellipse cx="0" cy="1" rx="21" ry="10.5" fill="#9c6b49" />
          <ellipse cx="0" cy="0" rx="16" ry="7.5" fill="#5c3d28" />
        </g>
      ))}

      {/* Garden treats (apples, carrots, berries) */}
      {foods.map((food) => (
        <FoodIcon key={food.id} food={food} elapsed={elapsed} />
      ))}

      {/* Cute playful gophers */}
      {gophers.map((gopher) => (
        <GopherSprite key={gopher.id} gopher={gopher} elapsed={elapsed} />
      ))}

      {/* Smiling Sammy the Snake */}
      <SnakeSprite snake={snake} elapsed={elapsed} />

      {/* Sparkle particles */}
      {particles.map((p) => (
        <circle
          key={p.id}
          cx={p.x}
          cy={p.y}
          r={p.size}
          fill={p.color}
          opacity={Math.max(0, p.life / p.maxLife)}
        />
      ))}

      {/* Friendly floating toasts ("Boing! Let's turn around!", "Yay!") */}
      {toasts.map((t) => {
        const opacity = Math.min(1, (t.life / t.maxLife) * 1.4);
        const bg = t.tone === 'boing' ? '#fff3cd' : '#d8f8e1';
        const border = t.tone === 'boing' ? '#f4a261' : '#57cc78';
        return (
          <g key={t.id} transform={`translate(${t.x}, ${t.y})`} opacity={opacity}>
            <rect
              x="-105"
              y="-18"
              width="210"
              height="30"
              rx="15"
              fill={bg}
              stroke={border}
              strokeWidth="2.5"
            />
            <text
              x="0"
              y="2"
              textAnchor="middle"
              fontSize="14"
              fontWeight="800"
              fill="#2c4034"
            >
              {t.text}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
