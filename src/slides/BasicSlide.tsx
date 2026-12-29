import type { SlideOf } from "../content/schema.ts";
import { Media } from "./Media.tsx";
import { Ribbon } from "./Ribbon.tsx";

export function BasicSlide({ slide, index }: { slide: SlideOf<"basic">; index: number }) {
  return (
    <div className={slide.media ? "slide basic with-media" : "slide basic"}>
      <Ribbon index={index} />
      {slide.media && <Media src={slide.media} alt={slide.alt} hasSound={slide.hasSound} className="basic-media" />}
      <h2 className="heading">{slide.title}</h2>
      {slide.text && <p className="caption">{slide.text}</p>}
    </div>
  );
}
