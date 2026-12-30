import type { SlideOf } from "../content/schema.ts";
import { MatchText } from "./MatchText.tsx";
import { FramedMedia, Media } from "./Media.tsx";

/** Covers the whole frame and moves on by itself when the video ends. */
export function VideoSlide({ slide, onEnded }: { slide: SlideOf<"video">; onEnded: () => void }) {
  const media = { src: slide.src, alt: slide.alt, hasSound: slide.hasSound, onEnded };
  return (
    <div className="slide over-photo">
      {slide.fit === "contain" ? <FramedMedia {...media} /> : <Media {...media} className="media-cover" />}
      {slide.text && <MatchText src={slide.src} />}
      {slide.text && <p className="photo-caption">{slide.text}</p>}
    </div>
  );
}
