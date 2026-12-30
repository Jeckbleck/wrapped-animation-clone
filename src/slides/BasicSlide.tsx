import type { CSSProperties } from "react";
import type { SlideOf } from "../content/schema.ts";
import { CountUp } from "./CountUp.tsx";
import { Media } from "./Media.tsx";
import { Ribbon } from "./Ribbon.tsx";
import { longestWord } from "./text.ts";

export function BasicSlide({ slide, index }: { slide: SlideOf<"basic">; index: number }) {
  const counts = slide.value !== undefined;
  return (
    <div className={`slide basic${slide.media ? " with-media" : ""}${counts ? " with-count" : ""}`}>
      <Ribbon index={index} />
      {slide.media && <Media src={slide.media} alt={slide.alt} hasSound={slide.hasSound} className="basic-media" />}
      <h2 className="heading" style={{ "--fit": `${84 / (0.47 * longestWord(slide.title))}cqw` } as CSSProperties}>{slide.title}</h2>
      {slide.value !== undefined && (
        <p className="basic-count">
          <CountUp value={slide.value} className="basic-number" />
          {slide.unit && <span>{slide.unit}</span>}
        </p>
      )}
      {slide.text && <p className="caption">{slide.text}</p>}
    </div>
  );
}
