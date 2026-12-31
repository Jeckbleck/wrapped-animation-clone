import type { CSSProperties } from "react";
import type { SlideOf } from "../content/schema.ts";
import { Carousel } from "./Carousel.tsx";
import { CountUp } from "./CountUp.tsx";
import { LitMedia } from "./Media.tsx";
import { useTitleLook } from "../engine/titleLook.ts";
import { measureTitle } from "./measure.ts";
import { PosterTitle } from "./PosterTitle.tsx";
import { Ribbon } from "./Ribbon.tsx";
import { longestWord } from "./text.ts";

export function BasicSlide({ slide, index }: { slide: SlideOf<"basic">; index: number }) {
  const look = useTitleLook();
  const widest = 0.47 * longestWord(slide.title);
  // Capitals and extra space make words wider than the usual estimate.
  const word = look.caps || look.letters ? Math.max(widest, ...slide.title.split(/[\s-]/).map((part) => measureTitle(part, look))) : widest;
  const counts = slide.value !== undefined;
  return (
    <div className={`slide basic${slide.media || slide.pictures ? " with-media" : ""}${counts ? " with-count" : ""}`}>
      <Ribbon index={index} />
      {slide.media && <LitMedia src={slide.media} alt={slide.alt} hasSound={slide.hasSound} />}
      {slide.pictures && <Carousel pictures={slide.pictures} />}
      {slide.fill ? (
        <PosterTitle text={slide.title} width={84} height={148} />
      ) : (
        <h2 className="heading" style={{ "--fit": `${84 / word}cqw` } as CSSProperties}>{slide.title}</h2>
      )}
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
