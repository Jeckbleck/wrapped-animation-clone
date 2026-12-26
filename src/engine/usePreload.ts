import { useEffect, useRef } from "react";
import { mediaRefs, mediaUrl, posterUrl } from "../content/media.ts";
import type { Story } from "../content/schema.ts";

const AHEAD = 2;

/** Loads the media of the next two slides, and lets go of anything older. */
export function usePreload(story: Story, index: number) {
  const held = useRef(new Map<string, HTMLImageElement | HTMLVideoElement>());
  useEffect(() => {
    const upcoming = { ...story, music: undefined, slides: story.slides.slice(index + 1, index + 1 + AHEAD) };
    const next = new Map<string, HTMLImageElement | HTMLVideoElement>();
    const image = (url: string) => {
      const element = (held.current.get(url) as HTMLImageElement | undefined) ?? new Image();
      if (!element.src) element.src = url;
      next.set(url, element);
    };
    for (const { src, kind } of mediaRefs(upcoming)) {
      const url = mediaUrl(src);
      if (kind === "image") {
        image(url);
        continue;
      }
      const video = (held.current.get(url) as HTMLVideoElement | undefined) ?? document.createElement("video");
      if (!video.src) {
        video.preload = "auto";
        video.src = url;
      }
      next.set(url, video);
      image(posterUrl(src));
    }
    held.current = next;
  }, [story, index]);
}
