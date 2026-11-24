"use client";

import { useEffect, useState } from "react";

export default function MobileDonateBar() {
  const [hide, setHide] = useState(false);

  useEffect(() => {
    const sec = document.getElementById("donate");
    if (!sec) return;
    const io = new IntersectionObserver((es) => setHide(es[0].isIntersecting), { threshold: 0.1 });
    io.observe(sec);
    return () => io.disconnect();
  }, []);

  return (
    <div className={`mbar${hide ? " hide" : ""}`}>
      <a className="btn sun lg" href="#donate">Donate to the Trust →</a>
    </div>
  );
}
