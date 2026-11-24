"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/* Adds .in to .rv elements as they scroll into view and animates [data-count] numbers. */
export default function RevealObserver() {
  const pathname = usePathname();

  useEffect(() => {
    const reveal = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("in");
            reveal.unobserve(e.target);
          }
        });
      },
      { threshold: 0.15 },
    );
    document.querySelectorAll(".rv:not(.in)").forEach((el) => reveal.observe(el));

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const counter = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          counter.unobserve(e.target);
          const el = e.target as HTMLElement;
          const to = Number(el.dataset.count);
          if (reduce) {
            el.textContent = String(to);
            return;
          }
          const t0 = performance.now();
          const tick = (t: number) => {
            const p = Math.min((t - t0) / 1200, 1);
            el.textContent = String(Math.round(to * (1 - Math.pow(1 - p, 3))));
            if (p < 1) requestAnimationFrame(tick);
          };
          el.textContent = "0";
          requestAnimationFrame(tick);
        });
      },
      { threshold: 0.6 },
    );
    document.querySelectorAll("[data-count]").forEach((el) => counter.observe(el));

    return () => {
      reveal.disconnect();
      counter.disconnect();
    };
  }, [pathname]);

  return null;
}
