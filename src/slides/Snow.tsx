import type { CSSProperties } from "react";

const FLAKES = 26;
/** Scattered evenly, but the same every time. */
const spot = (i: number, step: number) => (i * step) % 1;

/** Slow, sparse snow in front of everything. */
export function Snow() {
  return (
    <div className="snow" aria-hidden>
      {Array.from({ length: FLAKES }, (_, i) => {
        const near = spot(i, 0.618);
        return (
          <i
            key={i}
            style={{
              left: `${spot(i, 0.377) * 100}%`,
              width: `${0.7 + near * 1.3}cqw`,
              opacity: 0.45 + near * 0.45,
              "--fall": `${11 - near * 5}s`,
              "--from": `${-spot(i, 0.733) * 11}s`,
              "--drift": `${(spot(i, 0.291) - 0.5) * 24}cqw`,
            } as CSSProperties}
          />
        );
      })}
    </div>
  );
}
