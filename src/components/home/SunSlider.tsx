"use client";

import { useState } from "react";

const P0 = [60, 270];
const P1 = [400, -60];
const P2 = [740, 270];
const KEYS: [number, string, string][] = [
  [0, "#F6B98A", "#FBE3B8"],
  [0.15, "#8EC5E8", "#E9F4FA"],
  [0.5, "#4FA6E3", "#CDE9F7"],
  [0.85, "#F2A65A", "#F9D6A0"],
  [1, "#2B2F5E", "#C66B3D"],
];
const PHASES = [
  {
    sk: "प्रातःसन्ध्या",
    title: "Prātaḥ Sandhyā",
    text: "Begin the day with Sandhyavandanam. Level 1 teaches the Swara-sahita mantras so that the daily practice is recited correctly from the first lesson.",
  },
  {
    sk: "माध्याह्निकम्",
    title: "Madhyāhnika",
    text: "At midday the practice continues. Classes introduce the full process of the Nitya and Naimittika Karmas, so each step has its place.",
  },
  {
    sk: "सायंसन्ध्या",
    title: "Sāyaṃ Sandhyā",
    text: "Close the day with the evening Sandhyā. A few quiet minutes of Nitya Swadhyaya at home keep the week’s lessons alive.",
  },
];

const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.substr(i, 2), 16));
function mix(a: string, b: string, t: number) {
  const x = hex(a);
  const y = hex(b);
  return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * t)).join(",")})`;
}
function sky(t: number, k: 1 | 2) {
  for (let i = 0; i < KEYS.length - 1; i++) {
    if (t <= KEYS[i + 1][0]) {
      const l = (t - KEYS[i][0]) / (KEYS[i + 1][0] - KEYS[i][0]);
      return mix(KEYS[i][k], KEYS[i + 1][k], l);
    }
  }
  return KEYS[4][k];
}

export default function SunSlider() {
  const [v, setV] = useState(8);
  const t = v / 100;
  const u = 1 - t;
  const x = u * u * P0[0] + 2 * u * t * P1[0] + t * t * P2[0];
  const y = u * u * P0[1] + 2 * u * t * P1[1] + t * t * P2[1];
  const phase = PHASES[t < 0.33 ? 0 : t < 0.66 ? 1 : 2];

  return (
    <div className="sky-grid">
      <div>
        <div className="sky">
          <svg viewBox="0 0 800 330" role="img" aria-label="Sun moving across the sky">
            <defs>
              <linearGradient id="sg" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor={sky(t, 1)} />
                <stop offset="1" stopColor={sky(t, 2)} />
              </linearGradient>
              <radialGradient id="glow">
                <stop offset="0" stopColor="#FFE29A" stopOpacity=".9" />
                <stop offset="1" stopColor="#FFE29A" stopOpacity="0" />
              </radialGradient>
            </defs>
            <rect width="800" height="330" fill="url(#sg)" />
            <path d="M60 270 Q400 -60 740 270" fill="none" stroke="rgba(255,255,255,.55)" strokeWidth="2" strokeDasharray="4 8" />
            <circle cx={x} cy={y} r="70" fill="url(#glow)" />
            <circle cx={x} cy={y} r="24" fill="#FFD46B" />
            <path d="M0 290 Q120 250 240 282 T480 276 T800 270 V330 H0Z" fill="#1F4D3F" />
            <path d="M0 308 Q200 280 400 306 T800 296 V330 H0Z" fill="#0F2A21" />
            <g fill="#0F2A21">
              <path d="M610 280 l14 -46 l14 46Z" />
              <rect x="617" y="228" width="14" height="6" />
              <path d="M640 282 l22 -70 l22 70Z" />
              <rect x="653" y="204" width="18" height="8" />
              <path d="M684 280 l12 -38 l12 38Z" />
            </g>
          </svg>
        </div>
        <div className="slider">
          <label htmlFor="day">Drag to move through the day</label>
          <input id="day" type="range" min="0" max="100" value={v} onChange={(e) => setV(Number(e.target.value))} />
        </div>
      </div>
      <div className="sandhya" aria-live="polite">
        <div className="deva">{phase.sk}</div>
        <h3>{phase.title}</h3>
        <p>{phase.text}</p>
        <div className="chips">
          <span>Sandhyavandanam · Level 1</span>
          <span>Brahmayajnam · Level 1</span>
          <span>Nitya Swadhyaya · any quiet hour</span>
        </div>
      </div>
    </div>
  );
}
