"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

type Props = React.ImgHTMLAttributes<HTMLImageElement> & { fallback?: ReactNode; onMissing?: () => void };

/* An <img> that swaps to a fallback when the image fails, including failures that happen before hydration. */
export default function FallbackImg({ fallback = null, onMissing, ...img }: Props) {
  const ref = useRef<HTMLImageElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (el && el.complete && el.naturalWidth === 0) {
      setFailed(true);
      onMissing?.();
    }
  }, [onMissing]);

  if (failed) return <>{fallback}</>;
  return (
    // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
    <img
      ref={ref}
      {...img}
      onError={() => {
        setFailed(true);
        onMissing?.();
      }}
    />
  );
}
