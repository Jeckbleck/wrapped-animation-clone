import type { SlideOf } from "../content/schema.ts";
import { MatchText } from "./MatchText.tsx";
import { FramedMedia } from "./Media.tsx";

export function MemorySlide({ slide }: { slide: SlideOf<"memory"> }) {
  return (
    <div className="slide over-photo">
      <FramedMedia src={slide.src} alt={slide.alt} hasSound={slide.hasSound} />
      <MatchText src={slide.src} />
      <p className="photo-caption">{slide.caption}</p>
    </div>
  );
}
