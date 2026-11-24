"use client";

import { useState } from "react";

type Next = number | "R0" | "R1" | "R2" | "R3";

const QUESTIONS: [string, (yes: boolean) => Next][] = [
  ["Have you undergone Upanayana Sanskaram?", (y) => (y ? 1 : "R0")],
  ["Do you recite the Sandhyavandanam mantras with correct swara?", (y) => (y ? 2 : "R1")],
  ["Have you learnt the Mukhya Sooktas, Sri Rudram and Brahmayajnam?", (y) => (y ? 3 : "R1")],
  ["Have you completed Mahaanyaasam, Aruna Prashna and both Upanishads?", (y) => (y ? "R3" : "R2")],
];

const RESULTS: Record<string, string> = {
  R0: "Our classes are meant for Dvijas who have undergone Upanayana. Write to us and we will guide you.",
  R1: "Start with Level 1. You will build swara-correct Sandhyavandanam, the Mukhya Sooktas and Sri Rudram.",
  R2: "You are ready for Level 2: Mahaanyaasam, Aruna Prashna, the Upanishads and Udaka Shanti.",
  R3: "Level 3 is your path: advanced lessons from Krishna Yajurvedam.",
};

export const PREFILL_EVENT = "vm:contact-prefill";

export default function LevelFinder() {
  const [step, setStep] = useState(0);
  const [result, setResult] = useState<string | null>(null);

  const answer = (yes: boolean) => {
    const n = QUESTIONS[step][1](yes);
    if (typeof n === "number") setStep(n);
    else setResult(n);
  };

  return (
    <div>
      <div className="bar">
        <i style={{ width: result ? "100%" : `${(step / 4) * 100}%` }} />
      </div>
      {result ? (
        <>
          <div className="q res" aria-live="polite">{RESULTS[result]}</div>
          <div className="ans">
            <a
              className="btn sun"
              href="#contact"
              onClick={() =>
                window.dispatchEvent(
                  new CustomEvent(PREFILL_EVENT, { detail: `I would like to join. Level finder suggests: ${RESULTS[result]}` }),
                )
              }
            >
              Write to us →
            </a>
            <button
              className="btn ghost"
              type="button"
              onClick={() => {
                setStep(0);
                setResult(null);
              }}
            >
              Start again
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="q" aria-live="polite">{QUESTIONS[step][0]}</div>
          <div className="ans">
            <button className="btn fill" type="button" onClick={() => answer(true)}>
              Yes
            </button>
            <button className="btn ghost" type="button" onClick={() => answer(false)}>
              Not yet
            </button>
          </div>
        </>
      )}
    </div>
  );
}
