import React from 'react';

const GIFTS = [
  { id: 0, boxColor: '#f472b6', ribbonColor: '#fde047', emoji: '🦆', title: 'Picture of a Duck!' },
  { id: 1, boxColor: '#60a5fa', ribbonColor: '#fbcfe8', emoji: '🧸', title: 'Cuddly Teddy Bear!' },
  { id: 2, boxColor: '#a78bfa', ribbonColor: '#fde047', emoji: '📖', title: 'Sparkly Storybook!' },
];

export default function MorningGiftScene({
  giftsOpened = [false, false, false],
  readyToOpenIndex = null,
  onOpenGift,
}) {
  return (
    <div className="scene-box morning-scene">
      <svg viewBox="0 0 600 320" className="scene-svg" aria-label="Sunny morning gift opening">
        <defs>
          <linearGradient id="morningWall" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fef9c3" />
            <stop offset="100%" stopColor="#ffedd5" />
          </linearGradient>
        </defs>

        {/* Sunny morning room */}
        <rect x="0" y="0" width="600" height="235" fill="url(#morningWall)" rx="16" />
        <rect x="0" y="230" width="600" height="90" fill="#fed7aa" />

        {/* Window with morning sun */}
        <rect x="440" y="24" width="115" height="105" rx="14" fill="#bae6fd" stroke="#f59e0b" strokeWidth="5" />
        <circle cx="515" cy="60" r="22" fill="#fde047" />
        <line x1="440" y1="76" x2="555" y2="76" stroke="#f59e0b" strokeWidth="3" />
        <line x1="497" y1="24" x2="497" y2="129" stroke="#f59e0b" strokeWidth="3" />

        {/* Cozy round rug */}
        <ellipse cx="300" cy="265" rx="235" ry="38" fill="#fbcfe8" stroke="#f472b6" strokeWidth="3" />

        {/* Birthday girl smiling in the morning */}
        <g transform="translate(80, 125)">
          <rect x="16" y="42" width="44" height="52" rx="16" fill="#fb7185" />
          <circle cx="38" cy="24" r="22" fill="#f7c8a0" />
          <path d="M 16 20 Q 38 -8 60 20" fill="#3b2314" />
          <circle cx="31" cy="23" r="2.5" fill="#333" />
          <circle cx="45" cy="23" r="2.5" fill="#333" />
          <path d="M 31 32 Q 38 39 45 32" stroke="#b5336a" strokeWidth="2.4" fill="none" />
          <text x="68" y="18" fontSize="22">☀️</text>
        </g>

        {/* 3 Gift Boxes */}
        {GIFTS.map((gift, idx) => {
          const x = 185 + idx * 125;
          const y = 185;
          const isOpened = giftsOpened[idx];
          const isReady = readyToOpenIndex === idx && !isOpened;

          return (
            <g
              key={gift.id}
              transform={`translate(${x}, ${y})`}
              style={{ cursor: isReady ? 'pointer' : 'default' }}
              onClick={() => isReady && onOpenGift && onOpenGift(idx)}
            >
              {/* Glow when ready to lift lid */}
              {isReady && (
                <circle cx="42" cy="36" r="54" fill="rgba(253, 224, 71, 0.45)" />
              )}

              {/* Gift Box Base */}
              <rect x="6" y="24" width="72" height="58" rx="10" fill={gift.boxColor} />
              <rect x="36" y="24" width="12" height="58" fill={gift.ribbonColor} />

              {isOpened ? (
                <>
                  {/* Lifted Lid floating cheerfully to the side */}
                  <g transform="translate(-8, -32) rotate(-18)">
                    <rect x="0" y="0" width="80" height="16" rx="6" fill={gift.boxColor} />
                    <rect x="34" y="0" width="12" height="16" fill={gift.ribbonColor} />
                  </g>
                  {/* Picture frame / prize revealed */}
                  <rect x="12" y="-20" width="60" height="54" rx="12" fill="#ffffff" stroke="#fbbf24" strokeWidth="3" />
                  <text x="42" y="18" textAnchor="middle" fontSize="34">
                    {gift.emoji}
                  </text>
                </>
              ) : (
                <>
                  {/* Closed Lid (easy to lift!) */}
                  <rect
                    x="0"
                    y={isReady ? '6' : '12'}
                    width="84"
                    height="18"
                    rx="7"
                    fill={gift.boxColor}
                    stroke="#ffffff"
                    strokeWidth="2"
                  />
                  <rect
                    x="36"
                    y={isReady ? '6' : '12'}
                    width="12"
                    height="18"
                    fill={gift.ribbonColor}
                  />
                  {/* Bow */}
                  <text x="42" y={isReady ? '4' : '10'} textAnchor="middle" fontSize="22">
                    🎀
                  </text>
                </>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
