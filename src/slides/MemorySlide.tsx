import type { SlideOf } from "../content/schema.ts";
import { FramedMedia } from "./Media.tsx";

export function MemorySlide({ slide }: { slide: SlideOf<"memory"> }) {
  return (
    <div className="slide over-photo">
      <FramedMedia src={slide.src} alt={slide.alt} hasSound={slide.hasSound} />
      <p className="photo-caption">{slide.caption}</p>
    </div>
  );
}
