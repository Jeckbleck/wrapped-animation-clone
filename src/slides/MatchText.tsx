import { useEffect, useRef } from "react";
import { matchPicture } from "./colour.ts";
import { still } from "./useRatio.ts";

/** Pixels along each side. Plenty to find the main colour. */
const SIZE = 24;
const LOOK_AGAIN_MS = 900;

/** Colours the text on a full-screen photo or video to match it. Keeps following a video while it plays. */
export function MatchText({ src }: { src: string }) {
  const marker = useRef<HTMLElement>(null);
  useEffect(() => {
    const slide = marker.current!.parentElement!;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = SIZE;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) return;
    const match = (source: CanvasImageSource) => {
      context.drawImage(source, 0, 0, SIZE, SIZE);
      const { title, body } = matchPicture(context.getImageData(0, 0, SIZE, SIZE).data);
      slide.style.setProperty("--match-title", title);
      slide.style.setProperty("--match-body", body);
    };

    let live = true;
    const image = new Image();
    image.onload = () => live && match(image);
    image.src = still(src);
    const timer = setInterval(() => {
      const video = slide.querySelector("video");
      if (video && !video.paused && video.readyState >= 2) match(video);
    }, LOOK_AGAIN_MS);
    return () => {
      live = false;
      clearInterval(timer);
    };
  }, [src]);
  return <i ref={marker} hidden />;
}
