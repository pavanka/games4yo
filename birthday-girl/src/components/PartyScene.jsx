import React from 'react';

const LYRICS = [
  '🎵 Happy Birthday to you!',
  '🎶 Happy Birthday to you!',
  '🎵 Happy Birthday, dear friend!',
  '🎉 Happy Birthday to you!',
];

export default function PartyScene({
  candlesLit = [true, true, true, true],
  cakeCut = false,
  isSinging = false,
  lyricIndex = 0,
  onBlowCandle,
  readyToBlowIndex = null,
}) {
  return (
    <div className="scene-box party-scene">
      {/* Singing banner */}
      {isSinging && (
        <div className="sing-banner">
          {LYRICS[lyricIndex % LYRICS.length]}
        </div>
      )}

      <svg viewBox="0 0 600 320" className="scene-svg" aria-label="Birthday party room">
        <defs>
          <linearGradient id="wallGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fff3e6" />
            <stop offset="100%" stopColor="#ffe0f0" />
          </linearGradient>
          <radialGradient id="flameGrad" cx="50%" cy="60%" r="50%">
            <stop offset="0%" stopColor="#fff7a8" />
            <stop offset="55%" stopColor="#ffaa00" />
            <stop offset="100%" stopColor="#ff4d00" />
          </radialGradient>
        </defs>

        {/* Room background */}
        <rect x="0" y="0" width="600" height="240" fill="url(#wallGrad)" rx="16" />
        <rect x="0" y="235" width="600" height="85" fill="#f7d6b5" />

        {/* Bunting flags */}
        <path d="M 20 20 Q 300 70 580 20" stroke="#e07a5f" strokeWidth="3" fill="none" />
        {[
          { x: 60, y: 28, c: '#ff6b6b' },
          { x: 130, y: 39, c: '#ffd93d' },
          { x: 200, y: 46, c: '#6bcb77' },
          { x: 270, y: 49, c: '#4d96ff' },
          { x: 340, y: 48, c: '#ff6bd6' },
          { x: 410, y: 44, c: '#ff9f1c' },
          { x: 480, y: 36, c: '#6bcb77' },
          { x: 540, y: 27, c: '#4d96ff' },
        ].map((f, i) => (
          <polygon
            key={i}
            points={`${f.x - 16},${f.y} ${f.x + 16},${f.y} ${f.x},${f.y + 28}`}
            fill={f.c}
          />
        ))}

        {/* Balloons */}
        {[
          { cx: 55, cy: 110, c: '#ff6b9d' },
          { cx: 95, cy: 88, c: '#ffd93d' },
          { cx: 510, cy: 95, c: '#6bcb77' },
          { cx: 550, cy: 115, c: '#4d96ff' },
        ].map((b, i) => (
          <g key={i} className="float-balloon">
            <line x1={b.cx} y1={b.cy + 24} x2={b.cx} y2={b.cy + 70} stroke="#aaa" strokeWidth="1.5" />
            <ellipse cx={b.cx} cy={b.cy} rx="18" ry="23" fill={b.c} />
            <ellipse cx={b.cx - 5} cy={b.cy - 7} rx="4" ry="7" fill="rgba(255,255,255,0.45)" />
          </g>
        ))}

        {/* Friends cheering around the table */}
        {[
          { x: 115, y: 178, shirt: '#4d96ff', hair: '#5c3a21', skin: '#f5c6a5' },
          { x: 185, y: 172, shirt: '#6bcb77', hair: '#2c1e16', skin: '#d99b72' },
          { x: 415, y: 172, shirt: '#ff9f1c', hair: '#b5651d', skin: '#ffe0bd' },
          { x: 485, y: 178, shirt: '#b388eb', hair: '#1f1b24', skin: '#f1c27d' },
        ].map((friend, i) => (
          <g key={i}>
            {/* Body */}
            <rect x={friend.x - 18} y={friend.y + 18} width="36" height="40" rx="14" fill={friend.shirt} />
            {/* Head */}
            <circle cx={friend.x} cy={friend.y} r="20" fill={friend.skin} />
            {/* Hair */}
            <path d={`M ${friend.x - 20} ${friend.y - 4} Q ${friend.x} ${friend.y - 30} ${friend.x + 20} ${friend.y - 4}`} fill={friend.hair} />
            {/* Eyes & Smile */}
            <circle cx={friend.x - 6} cy={friend.y - 1} r="2.2" fill="#333" />
            <circle cx={friend.x + 6} cy={friend.y - 1} r="2.2" fill="#333" />
            <path d={`M ${friend.x - 6} ${friend.y + 6} Q ${friend.x} ${friend.y + 12} ${friend.x + 6} ${friend.y + 6}`} stroke="#333" strokeWidth="2" fill="none" />
            {/* Party hat */}
            <polygon points={`${friend.x - 10},${friend.y - 17} ${friend.x + 10},${friend.y - 17} ${friend.x},${friend.y - 38}`} fill="#ff6b9d" />
          </g>
        ))}

        {/* Birthday Girl in the center behind the cake */}
        <g>
          <rect x="275" y="176" width="50" height="46" rx="18" fill="#ff5ca8" />
          <circle cx="300" cy="152" r="24" fill="#f7c8a0" />
          <path d="M 275 150 Q 300 118 325 150" fill="#3b2314" />
          <circle cx="292" cy="150" r="2.5" fill="#333" />
          <circle cx="308" cy="150" r="2.5" fill="#333" />
          <path d="M 292 160 Q 300 168 308 160" stroke="#b5336a" strokeWidth="2.4" fill="none" />
          {/* Birthday Crown */}
          <polygon points="283,132 290,115 300,126 310,115 317,132" fill="#ffd93d" stroke="#e09f00" strokeWidth="1.5" />
        </g>

        {/* Party Table */}
        <rect x="90" y="218" width="420" height="22" rx="8" fill="#ffffff" stroke="#f0c9d8" strokeWidth="3" />
        <rect x="115" y="240" width="370" height="65" rx="6" fill="#ff9ebb" />

        {/* Birthday Cake in center */}
        <g transform="translate(225, 166)">
          {/* Plate */}
          <ellipse cx="75" cy="54" rx="82" ry="12" fill="#e9ecef" />
          {/* Bottom tier */}
          <rect x="10" y="24" width="130" height="30" rx="8" fill="#ff85a1" />
          <path d="M 10 30 Q 26 42 42 30 Q 58 42 74 30 Q 90 42 106 30 Q 122 42 140 30" fill="#fff0f5" />
          {/* Top tier */}
          <rect x="26" y="4" width="98" height="24" rx="7" fill="#ffd166" />
          <path d="M 26 10 Q 42 20 58 10 Q 74 20 90 10 Q 106 20 124 10" fill="#ffffff" />

          {/* 4 Candles for 4 years old */}
          {[38, 62, 86, 110].map((cx, idx) => {
            const lit = candlesLit[idx];
            const isReady = readyToBlowIndex === idx && lit;
            return (
              <g
                key={idx}
                className={isReady ? 'candle-ready' : ''}
                style={{ cursor: isReady ? 'pointer' : 'default' }}
                onClick={() => isReady && onBlowCandle && onBlowCandle(idx)}
              >
                <rect x={cx - 4} y="-22" width="8" height="26" rx="3" fill={['#4d96ff', '#ff6b6b', '#6bcb77', '#b388eb'][idx]} />
                <line x1={cx} y1="-22" x2={cx} y2="-27" stroke="#333" strokeWidth="1.5" />
                {lit ? (
                  <g className="candle-flame">
                    <ellipse cx={cx} cy="-34" rx="6" ry="9" fill="url(#flameGrad)" />
                    {isReady && (
                      <circle cx={cx} cy="-34" r="14" fill="rgba(255, 217, 61, 0.35)" />
                    )}
                  </g>
                ) : (
                  <path
                    d={`M ${cx} -29 Q ${cx - 5} -39 ${cx + 2} -46`}
                    stroke="#adb5bd"
                    strokeWidth="2"
                    fill="none"
                    className="smoke-puff"
                  />
                )}
              </g>
            );
          })}

          {/* Cake slices visual when cut */}
          {cakeCut && (
            <g>
              <line x1="75" y1="4" x2="75" y2="54" stroke="#fff" strokeWidth="2.5" strokeDasharray="3,2" />
              <text x="75" y="-6" textAnchor="middle" fontSize="22">🍰</text>
            </g>
          )}
        </g>

        {/* Extra cake slices for friends when cake is cut */}
        {cakeCut && (
          <g>
            <text x="145" y="212" fontSize="24">🍰</text>
            <text x="200" y="212" fontSize="24">🍰</text>
            <text x="395" y="212" fontSize="24">🍰</text>
            <text x="450" y="212" fontSize="24">🍰</text>
          </g>
        )}
      </svg>
    </div>
  );
}
