import { useIsPresent } from "motion/react";
import { useEffect, useRef } from "react";
import { VIDEO } from "../audio/volumes.ts";
import { mediaUrl, posterUrl } from "../content/media.ts";
import { usePlayback } from "../engine/playback.ts";

type Props = { src: string; alt?: string; hasSound?: boolean; className: string; paused?: boolean; onEnded?: () => void };

/** A video that plays once and holds its last frame. Space pauses and resumes. */
export function Clip({ src, alt, hasSound = false, className, paused = false, onEnded }: Props) {
  const ref = useRef<HTMLVideoElement>(null);
  const ended = useRef(onEnded);
  ended.current = onEnded;
  const present = useIsPresent();
  const { muted, onVideoSound } = usePlayback();

  // Before it starts playing, so it never begins too loud.
  useEffect(() => {
    ref.current!.volume = VIDEO;
  }, [VIDEO]);

  useEffect(() => {
    const video = ref.current!;
    if (!present || paused) return video.pause();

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
    const onEnd = () => ended.current?.();
    const loud = () => hasSound && onVideoSound(true);
    const quiet = () => hasSound && onVideoSound(false);
    video.addEventListener("ended", onEnd);
    video.addEventListener("playing", loud);
    video.addEventListener("pause", quiet); // Browsers send this at the end too.
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("keydown", onKey);
    return () => {
      video.removeEventListener("ended", onEnd);
      video.removeEventListener("playing", loud);
      video.removeEventListener("pause", quiet);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("keydown", onKey);
      video.pause();
      quiet();
    };
  }, [present, paused, hasSound, onVideoSound]);

  return (
    <video
      ref={ref}
      className={className}
      src={mediaUrl(src)}
      poster={posterUrl(src)}
      aria-label={alt}
      muted={muted || !hasSound}
      playsInline
      preload="auto"
    />
  );
}
