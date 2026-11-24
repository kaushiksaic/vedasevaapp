"use client";

import { useRef, useState } from "react";
import FallbackImg from "@/components/site/FallbackImg";
import { SITE } from "@/lib/site";

const IDS = [1, 2, 3, 10, 11, 12, 13, 14];

export default function Gallery() {
  const dlg = useRef<HTMLDialogElement>(null);
  const [missing, setMissing] = useState<Record<number, boolean>>({});
  const [src, setSrc] = useState("");

  return (
    <>
      <div className="gal">
        {IDS.map((n) => {
          const url = `${SITE.galleryBase}${n}.png`;
          return (
            <button
              key={n}
              type="button"
              className={missing[n] ? "missing" : undefined}
              aria-label={missing[n] ? "Photo unavailable" : `Enlarge gallery photo ${n}`}
              onClick={() => {
                if (missing[n]) return;
                setSrc(url);
                dlg.current?.showModal();
              }}
            >
              <FallbackImg
                src={url}
                alt={`Vedamātā gallery photo ${n}`}
                loading="lazy"
                onMissing={() => setMissing((m) => (m[n] ? m : { ...m, [n]: true }))}
              />
            </button>
          );
        })}
      </div>
      <dialog
        className="lb"
        ref={dlg}
        onClick={(e) => {
          if (e.target === dlg.current) dlg.current?.close();
        }}
      >
        <button className="x" type="button" aria-label="Close" onClick={() => dlg.current?.close()}>
          ✕
        </button>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {src && <img src={src} alt="Gallery photo enlarged" />}
      </dialog>
    </>
  );
}
