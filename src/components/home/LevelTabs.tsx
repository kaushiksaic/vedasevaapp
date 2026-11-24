"use client";

import { useState } from "react";

const LEVELS = [
  {
    n: 1,
    sub: "Foundation of daily practice",
    items: [
      "All Mukhya Sooktas",
      "Sri Rudram",
      "Swara Sahita Sandhya Vandana Mantras",
      "Introduction to all Nitya & Naimittaka Karmas process",
      "Brahmayajnam",
    ],
  },
  {
    n: 2,
    sub: "Depth in Yajurveda texts",
    items: ["Mahaanyaasam", "Aruna Prashna", "Taittariya Upanishad", "Maha Narayana Upanishad", "Udaka Shanti"],
  },
  { n: 3, sub: "Advanced Krishna Yajurvedam", items: ["Advanced lessons from Krishna Yajurvedam"] },
];

export default function LevelTabs() {
  const [sel, setSel] = useState(1);
  return (
    <div className="path-grid">
      <div className="steps" role="tablist" aria-label="Levels">
        {LEVELS.map((l) => (
          <button
            key={l.n}
            className="lvl"
            type="button"
            role="tab"
            id={`tab-p${l.n}`}
            aria-controls={`p${l.n}`}
            aria-selected={sel === l.n}
            onClick={() => setSel(l.n)}
          >
            <span className="n">{l.n}</span>
            <span>
              <b>Level {l.n}</b>
              <small>{l.sub}</small>
            </span>
          </button>
        ))}
      </div>
      <div className="leaf" style={{ padding: "34px 62px" }}>
        {LEVELS.map((l) => (
          <div
            key={l.n}
            className={`panel${sel === l.n ? " on" : ""}`}
            id={`p${l.n}`}
            role="tabpanel"
            aria-labelledby={`tab-p${l.n}`}
          >
            <h3>Level {l.n}</h3>
            <ul>
              {l.items.map((i) => (
                <li key={i}>{i}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
