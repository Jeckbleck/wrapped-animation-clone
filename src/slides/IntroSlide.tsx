import type { CSSProperties } from "react";
import type { SlideOf } from "../content/schema.ts";
import { PATHS } from "./Ribbon.tsx";

const COLOURS = ["#6d4bff", "#d8432a", "#a3158f"];

/** Loops until someone presses anywhere on it. */
export function IntroSlide({ slide }: { slide: SlideOf<"intro"> }) {
  let letter = 0;
  // Words never break, so a long one makes the whole title smaller.
  const longest = Math.max(...slide.title.split(" ").map((word) => word.length));
  return (
    <div className="slide intro">
      <svg className="ribbon intro-ribbons" viewBox="0 0 90 160" aria-hidden>
        {PATHS.map((path, i) => (
          <path key={path} d={path} pathLength={1} style={{ stroke: COLOURS[i], "--i": i } as CSSProperties} />
        ))}
      </svg>
      <h1 className="heading" aria-label={slide.title} style={{ fontSize: `${Math.min(27, 240 / longest)}cqw` }}>
        {slide.title.split(" ").map((word, w) => (
          <span key={w} className="intro-word" aria-hidden>
            {[...word].map((character, c) => (
              <span key={c} style={{ "--i": letter++ } as CSSProperties}>{character}</span>
            ))}
          </span>
        ))}
      </h1>
      <p className="caption">{slide.subtitle}</p>
      <p className="intro-start">{slide.startLabel}</p>
    </div>
  );
}
