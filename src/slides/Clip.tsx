import { useIsPresent } from "motion/react";
import { useEffect, useRef } from "react";
import { VIDEO } from "../audio/volumes.ts";
import { mediaUrl, posterUrl } from "../content/media.ts";
import { usePlayback } from "../engine/playback.ts";

type Props = { src: string; alt?: string; hasSound?: boolean; className: string; paused?: boolean; loop?: boolean; start?: number; end?: number; onEnded?: () => void };

/** A video that plays once and holds its last frame, unless it loops. Space pauses and resumes. `start` and `end` play only a part of it, in seconds. */
export function Clip({ src, alt, hasSound = false, className, paused = false, loop = false, start = 0, end = Infinity, onEnded }: Props) {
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
    if (start) ref.current!.currentTime = start;
  }, [start]);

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
      if (event.code !== "Space" || event.repeat || video.ended || video.currentTime >= end) return;
      if (video.paused) play();
      else video.pause();
    };
    const onEnd = () => ended.current?.();
    const onTime = () => {
      if (video.paused || video.currentTime < end) return;
      video.pause();
      onEnd();
    };
    const loud = () => hasSound && onVideoSound(true);
    const quiet = () => hasSound && onVideoSound(false);
    video.addEventListener("ended", onEnd);
    video.addEventListener("timeupdate", onTime);
    video.addEventListener("playing", loud);
    video.addEventListener("pause", quiet); // Browsers send this at the end too.
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("keydown", onKey);
    return () => {
      video.removeEventListener("ended", onEnd);
      video.removeEventListener("timeupdate", onTime);
      video.removeEventListener("playing", loud);
      video.removeEventListener("pause", quiet);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("keydown", onKey);
      video.pause();
      quiet();
    };
  }, [present, paused, hasSound, end, onVideoSound]);

  return (
    <video
      ref={ref}
      className={className}
      src={mediaUrl(src)}
      poster={posterUrl(src)}
      aria-label={alt}
      muted={muted || !hasSound}
      loop={loop}
      playsInline
      preload="auto"
    />
  );
}
