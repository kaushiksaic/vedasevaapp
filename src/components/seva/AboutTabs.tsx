"use client";

import { useState } from "react";

const TABS = [
  {
    id: "t1",
    label: "Mission",
    body: (
      <>
        <p>
          To inspire every Dvija, especially those engaged in worldly life, to commit to meaningful Vedic study, and to make that
          study freely accessible.
        </p>
        <p>To encourage the daily practice of Nitya and Naimittika Karmas and Nitya Swadhyaya within the home.</p>
      </>
    ),
  },
  {
    id: "t2",
    label: "Vision",
    body: (
      <p>
        A society transformed by homes where the Veda is chanted, studied and lived every day, and a tradition handed on, vibrant,
        to future generations.
      </p>
    ),
  },
  {
    id: "t3",
    label: "Our values",
    body: (
      <>
        <p>
          <b>Guru parampara.</b> Learning with the blessings of the Sringeri and Kanchi Jagadgurus.
        </p>
        <p>
          <b>Seva.</b> Teaching free of cost. <b>Accuracy.</b> Swara-correct, step by step.
        </p>
      </>
    ),
  },
];

export default function AboutTabs() {
  const [sel, setSel] = useState("t1");
  return (
    <>
      <div className="tabs" role="tablist">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            id={`tab-${t.id}`}
            aria-controls={t.id}
            aria-selected={sel === t.id}
            onClick={() => setSel(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>
      {TABS.map((t) => (
        <div key={t.id} className={`tp${sel === t.id ? " on" : ""}`} id={t.id} role="tabpanel" aria-labelledby={`tab-${t.id}`}>
          {t.body}
        </div>
      ))}
    </>
  );
}
