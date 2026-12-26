import { useIsPresent } from "motion/react";
import { useEffect, useRef } from "react";
import { mediaUrl, posterUrl } from "../content/media.ts";
import type { SlideOf } from "../content/schema.ts";

type Props = { slide: SlideOf<"memory">; muted: boolean };

export function MemorySlide({ slide, muted }: Props) {
  const isVideo = slide.kind === "video";
  return (
    <div className="slide memory">
      <img className="memory-blur" src={isVideo ? posterUrl(slide.src) : mediaUrl(slide.src)} alt="" draggable={false} />
      {isVideo ? (
        <MemoryVideo slide={slide} muted={muted} />
      ) : (
        <img className="memory-media" src={mediaUrl(slide.src)} alt={slide.alt} draggable={false} />
      )}
      <p className="memory-caption">{slide.caption}</p>
    </div>
  );
}

/** Plays once and holds its last frame. Space pauses and resumes. */
function MemoryVideo({ slide, muted }: Props) {
  const ref = useRef<HTMLVideoElement>(null);
  const present = useIsPresent();

  useEffect(() => {
    const video = ref.current!;
    if (!present) return video.pause();

    const play = () => void video.play().catch(() => {}); // Interrupted by leaving the slide.
    play();

    let resumeOnReturn = false;
    const onVisibility = () => {
      if (document.hidden) {
        resumeOnReturn = !video.paused;
        video.pause();
      } else if (resumeOnReturn) play();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.code !== "Space" || event.repeat || video.ended) return;
      if (video.paused) play();
      else video.pause();
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("keydown", onKey);
    return () => {
      video.pause();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("keydown", onKey);
    };
  }, [present]);

  return (
    <video
      ref={ref}
      className="memory-media"
      src={mediaUrl(slide.src)}
      aria-label={slide.alt}
      muted={muted || !slide.hasSound}
      playsInline
      preload="auto"
    />
  );
}
