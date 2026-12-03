import React from 'react';

export default function SleepoverScene({ starsLit = 0, totalStars = 5, shootingStarKey = 0 }) {
  return (
    <div className="scene-box sleepover-scene">
      <svg viewBox="0 0 600 320" className="scene-svg" aria-label="Sleepover under the stars in a tent">
        <defs>
          <linearGradient id="nightSky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0f172a" />
            <stop offset="65%" stopColor="#1e1b4b" />
            <stop offset="100%" stopColor="#312e81" />
          </linearGradient>
          <radialGradient id="tentGlow" cx="50%" cy="60%" r="55%">
            <stop offset="0%" stopColor="#fef08a" />
            <stop offset="100%" stopColor="#f59e0b" />
          </radialGradient>
        </defs>

        {/* Night Sky */}
        <rect x="0" y="0" width="600" height="255" fill="url(#nightSky)" rx="16" />

        {/* Grassy backyard */}
        <rect x="0" y="245" width="600" height="75" fill="#14532d" />
        <ellipse cx="300" cy="250" rx="280" ry="18" fill="#166534" />

        {/* Crescent Moon */}
        <circle cx="515" cy="60" r="26" fill="#fef08a" />
        <circle cx="527" cy="54" r="22" fill="#0f172a" />

        {/* Background twinkling stars */}
        {[
          [60, 42], [130, 85], [210, 38], [290, 72], [375, 45],
          [440, 88], [95, 140], [175, 125], [420, 138], [550, 128],
        ].map(([x, y], i) => (
          <circle
            key={i}
            cx={x}
            cy={y}
            r={i % 2 === 0 ? 2.2 : 1.5}
            fill="#e2e8f0"
            opacity="0.7"
          />
        ))}

        {/* Big Wish Stars earned */}
        {[
          [110, 62],
          [225, 58],
          [320, 42],
          [400, 68],
          [470, 110],
        ]
          .slice(0, totalStars)
          .map(([x, y], idx) => {
            const earned = idx < starsLit;
            return (
              <g key={idx} transform={`translate(${x}, ${y})`}>
                <text
                  x="0"
                  y="0"
                  textAnchor="middle"
                  fontSize={earned ? '26' : '20'}
                  opacity={earned ? '1' : '0.28'}
                >
                  {earned ? '🌟' : '⭐'}
                </text>
              </g>
            );
          })}

        {/* Animated Shooting Star */}
        {shootingStarKey > 0 && (
          <g key={shootingStarKey} className="shooting-star">
            <line x1="80" y1="35" x2="180" y2="85" stroke="#fde047" strokeWidth="3" strokeLinecap="round" />
            <text x="180" y="92" fontSize="24">🌠</text>
          </g>
        )}

        {/* Cozy Tent */}
        <g transform="translate(185, 132)">
          {/* Tent outer */}
          <polygon points="115,0 0,130 230,130" fill="#fb7185" stroke="#ffe4e6" strokeWidth="3" />
          <polygon points="115,0 115,130 230,130" fill="#f43f5e" />
          {/* Glowing Tent Door */}
          <polygon points="115,35 72,130 158,130" fill="url(#tentGlow)" />
          {/* Girls inside the tent in sleeping bags */}
          <circle cx="98" cy="108" r="11" fill="#f7c8a0" />
          <path d="M 87 106 Q 98 92 109 106" fill="#3b2314" />
          <circle cx="132" cy="110" r="11" fill="#d99b72" />
          <path d="M 121 108 Q 132 94 143 108" fill="#2c1e16" />
          {/* Sleeping bags */}
          <rect x="85" y="118" width="26" height="12" rx="5" fill="#60a5fa" />
          <rect x="119" y="118" width="26" height="12" rx="5" fill="#a78bfa" />
        </g>

        {/* Campfire / Lantern glow */}
        <g transform="translate(465, 225)">
          <rect x="-12" y="0" width="24" height="30" rx="5" fill="#475569" />
          <rect x="-7" y="6" width="14" height="18" rx="3" fill="#fde047" />
        </g>
      </svg>
    </div>
  );
}
