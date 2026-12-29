import { useEffect, useRef } from "react";
import { mediaRefs, mediaUrl, posterUrl } from "../content/media.ts";
import type { Story } from "../content/schema.ts";

const AHEAD = 2;

/**
 * Loads the photos and video stills of this slide and the next two, and lets go of anything older.
 * Only one video per upcoming slide, because browsers share six connections between all downloads.
 */
export function usePreload(story: Story, index: number) {
  const held = useRef(new Map<string, HTMLImageElement | HTMLVideoElement>());
  useEffect(() => {
    const next = new Map<string, HTMLImageElement | HTMLVideoElement>();
    const image = (url: string) => {
      const element = (held.current.get(url) as HTMLImageElement | undefined) ?? new Image();
      if (!element.src) element.src = url;
      next.set(url, element);
    };
    const video = (url: string) => {
      const element = (held.current.get(url) as HTMLVideoElement | undefined) ?? document.createElement("video");
      if (!element.src) {
        element.preload = "auto";
        element.src = url;
      }
      next.set(url, element);
    };
    for (let i = index; i <= index + AHEAD && i < story.slides.length; i++) {
      const refs = mediaRefs({ ...story, slides: [story.slides[i]] });
      for (const { src, kind } of refs) {
        if (kind === "image") image(mediaUrl(src));
        if (kind === "video") image(posterUrl(src));
      }
      const first = refs.find((ref) => ref.kind === "video");
      if (first && i > index) video(mediaUrl(first.src));
    }
    held.current = next;
  }, [story, index]);
}
