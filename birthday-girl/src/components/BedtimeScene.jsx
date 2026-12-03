import React from 'react';

const STEPS_META = [
  { id: 'brush', title: 'Brush Teeth', emoji: '🪥', bg: '#e0f7fa', accent: '#00acc1' },
  { id: 'eat', title: 'Eat Dinner', emoji: '🍽️', bg: '#fff8e1', accent: '#fb8c00' },
  { id: 'bath', title: 'Bubble Bath', emoji: '🛁', bg: '#e3f2fd', accent: '#1e88e5' },
  { id: 'read', title: 'Read with Mom & Dad', emoji: '📖', bg: '#f3e5f5', accent: '#8e24aa' },
  { id: 'sleep', title: 'Go to Sleep', emoji: '😴', bg: '#1a237e', accent: '#7986cb' },
];

export default function BedtimeScene({ currentStepIndex = 0, completedSteps = [] }) {
  const active = STEPS_META[currentStepIndex] || STEPS_META[0];
  const isSleep = active.id === 'sleep';

  return (
    <div className="scene-box bedtime-scene">
      {/* Progress icons across top */}
      <div className="routine-track">
        {STEPS_META.map((step, i) => {
          const done = completedSteps.includes(i);
          const current = i === currentStepIndex;
          return (
            <div
              key={step.id}
              className={`routine-pill ${done ? 'routine-done' : ''} ${
                current ? 'routine-active' : ''
              }`}
            >
              <span>{step.emoji}</span>
              <span className="routine-label">{step.title}</span>
              {done && <span>✅</span>}
            </div>
          );
        })}
      </div>

      <svg viewBox="0 0 600 265" className="scene-svg" aria-label={active.title}>
        <rect
          x="0"
          y="0"
          width="600"
          height="265"
          rx="16"
          fill={active.bg}
        />

        {active.id === 'brush' && (
          <g>
            {/* Mirror */}
            <rect x="190" y="25" width="220" height="145" rx="24" fill="#ffffff" stroke="#80deea" strokeWidth="6" />
            <circle cx="300" cy="100" r="38" fill="#f7c8a0" />
            <path d="M 262 96 Q 300 50 338 96" fill="#3b2314" />
            <circle cx="287" cy="96" r="3.5" fill="#333" />
            <circle cx="313" cy="96" r="3.5" fill="#333" />
            {/* Sparkling clean smile */}
            <path d="M 284 114 Q 300 126 316 114" stroke="#fff" strokeWidth="6" strokeLinecap="round" fill="none" />
            <text x="355" y="70" fontSize="28">✨</text>
            <text x="225" y="75" fontSize="26">🪥</text>
            <rect x="160" y="185" width="280" height="30" rx="10" fill="#b2ebf2" />
          </g>
        )}

        {active.id === 'eat' && (
          <g>
            {/* Table */}
            <rect x="110" y="170" width="380" height="70" rx="12" fill="#ffe0b2" stroke="#ffb74d" strokeWidth="4" />
            {/* Girl */}
            <circle cx="300" cy="105" r="34" fill="#f7c8a0" />
            <path d="M 266 100 Q 300 58 334 100" fill="#3b2314" />
            <circle cx="289" cy="102" r="3" fill="#333" />
            <circle cx="311" cy="102" r="3" fill="#333" />
            <path d="M 290 116 Q 300 125 310 116" stroke="#b5336a" strokeWidth="2.5" fill="none" />
            {/* Plate & Food */}
            <ellipse cx="300" cy="192" rx="52" ry="18" fill="#ffffff" stroke="#e0e0e0" strokeWidth="3" />
            <text x="285" y="198" fontSize="28">🍝</text>
            <text x="375" y="195" fontSize="28">🥛</text>
            <text x="200" y="195" fontSize="26">🍎</text>
          </g>
        )}

        {active.id === 'bath' && (
          <g>
            {/* Bathtub */}
            <path d="M 150 135 L 450 135 L 430 220 Q 300 238 170 220 Z" fill="#ffffff" stroke="#64b5f6" strokeWidth="5" />
            {/* Bubbles */}
            {[190, 230, 270, 320, 365, 405].map((x, idx) => (
              <circle key={idx} cx={x} cy={130 - (idx % 2) * 8} r="22" fill="#e3f2fd" stroke="#90caf9" strokeWidth="2" />
            ))}
            {/* Girl in bath */}
            <circle cx="290" cy="105" r="28" fill="#f7c8a0" />
            <path d="M 262 100 Q 290 66 318 100" fill="#3b2314" />
            <circle cx="281" cy="103" r="2.8" fill="#333" />
            <circle cx="299" cy="103" r="2.8" fill="#333" />
            <path d="M 282 114 Q 290 121 298 114" stroke="#b5336a" strokeWidth="2.2" fill="none" />
            {/* Rubber ducky & floating bubbles */}
            <text x="375" y="122" fontSize="30">🐥</text>
            <text x="210" y="70" fontSize="24">🫧</text>
            <text x="355" y="65" fontSize="26">🫧</text>
          </g>
        )}

        {active.id === 'read' && (
          <g>
            {/* Cozy couch */}
            <rect x="115" y="135" width="370" height="95" rx="22" fill="#ce93d8" />
            {/* Mom (left), Daughter (middle), Dad (right) */}
            <circle cx="205" cy="105" r="28" fill="#f5c6a5" />
            <path d="M 176 105 Q 205 65 234 105" fill="#4a2c18" />
            <circle cx="300" cy="118" r="24" fill="#f7c8a0" />
            <path d="M 276 115 Q 300 82 324 115" fill="#3b2314" />
            <circle cx="395" cy="105" r="28" fill="#f1c27d" />
            <path d="M 367 100 Q 395 66 423 100" fill="#2c1e16" />
            {/* Open Book */}
            <rect x="262" y="152" width="76" height="44" rx="6" fill="#ffffff" stroke="#8e24aa" strokeWidth="3" />
            <line x1="300" y1="152" x2="300" y2="196" stroke="#8e24aa" strokeWidth="2" />
            <text x="275" y="180" fontSize="20">🌟</text>
            <text x="310" y="180" fontSize="20">🦄</text>
          </g>
        )}

        {isSleep && (
          <g>
            {/* Window with moon & stars */}
            <rect x="440" y="28" width="95" height="95" rx="12" fill="#0f172a" stroke="#7986cb" strokeWidth="4" />
            <text x="462" y="68" fontSize="26">🌙</text>
            <text x="498" y="92" fontSize="18">⭐</text>

            {/* Cozy Bed */}
            <rect x="130" y="145" width="320" height="85" rx="16" fill="#5c6bc0" />
            {/* Pillow */}
            <rect x="148" y="132" width="75" height="32" rx="12" fill="#ffffff" />
            {/* Sleeping Girl */}
            <circle cx="195" cy="138" r="22" fill="#f7c8a0" />
            <path d="M 173 134 Q 195 106 217 134" fill="#3b2314" />
            {/* Closed eyes */}
            <path d="M 184 139 Q 189 143 194 139" stroke="#333" strokeWidth="2" fill="none" />
            <path d="M 199 139 Q 204 143 209 139" stroke="#333" strokeWidth="2" fill="none" />
            {/* Blanket */}
            <rect x="215" y="145" width="235" height="75" rx="14" fill="#ff80ab" />
            <text x="260" y="95" fontSize="28" fill="#fff59d">💤 Sweet Dreams...</text>
          </g>
        )}
      </svg>
    </div>
  );
}
