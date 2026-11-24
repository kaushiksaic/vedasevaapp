"use client";

import { useEffect, useRef, useState } from "react";

/* Illustrative split. Replace with the Trust's actual figures. */
const SPLIT: [string, number, string][] = [
  ["Free classes & teachers", 45, "#E0932B"],
  ["Study material & recordings", 20, "#7DBBE6"],
  ["Weekend classes & venue", 20, "#9CC9A5"],
  ["Outreach & events", 10, "#D98F7A"],
  ["Administration", 5, "#cfd6c8"],
];

export default function FundSplit() {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (es) => {
        if (es[0].isIntersecting) {
          setShown(true);
          io.disconnect();
        }
      },
      { threshold: 0.5 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <>
      <div className="split" ref={ref} role="img" aria-label={SPLIT.map((s) => `${s[0]} ${s[1]}%`).join(", ")}>
        {SPLIT.map((s) => (
          <i key={s[0]} style={{ background: s[2], flex: shown ? s[1] : 0 }} />
        ))}
      </div>
      <ul className="leg">
        {SPLIT.map((s) => (
          <li key={s[0]} style={{ "--c": s[2] } as React.CSSProperties}>
            <span>{s[0]}</span>
            <b>{s[1]}%</b>
          </li>
        ))}
      </ul>
    </>
  );
}
