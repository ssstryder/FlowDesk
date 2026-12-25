import { useId } from "react";

/** The logo's folder, redrawn as line art: a back plate and a leaning glass front. */
export function Folder({ size = 64, open = false }: { size?: number; open?: boolean }) {
  const id = useId();
  return (
    <svg width={size} height={size * 0.82} viewBox="0 0 88 72" fill="none" aria-hidden className="shrink-0 overflow-visible">
      <defs>
        <linearGradient id={`${id}b`} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#5f6fe0" />
          <stop offset="1" stopColor="#2f3aa6" />
        </linearGradient>
        <linearGradient id={`${id}f`} x1="0" y1="1" x2="1" y2="0">
          <stop stopColor="#8b5cf6" />
          <stop offset=".55" stopColor="#6d7bf7" />
          <stop offset="1" stopColor="#5ed0fb" />
        </linearGradient>
      </defs>
      <path
        d="M4 58V12c0-4.400 2.800-8 8-8h17c2.600 0 4.600 1 6.400 3l3.600 4h35c5 0 8 3 8 8v39c0 5-3 8-8 8H12c-5 0-8-3-8-8Z"
        fill={`url(#${id}b)`}
      />
      <path
        d="M12 22h64c5 0 8 3 8 8v28c0 5-3 8-8 8H12c-5 0-8-3-8-8V30c0-5 3-8 8-8Z"
        fill={`url(#${id}f)`}
        fillOpacity=".92"
        stroke="#fff"
        strokeOpacity=".45"
        style={{ transition: "transform .5s var(--ease-out)", transformOrigin: "44px 66px", transform: open ? "skewX(-13deg) scaleY(.86)" : "none" }}
      />
    </svg>
  );
}
