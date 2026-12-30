import { useEffect, useState } from "react";
import { mediaKind, mediaUrl, posterUrl } from "../content/media.ts";

/** A photo, or the first frame of a video. */
export const still = (media: string) => (mediaKind(media) === "video" ? posterUrl(media) : mediaUrl(media));

/** Width divided by height of a photo or video. Nothing until it is known. */
export function useRatio(media?: string): number | undefined {
  const [ratio, setRatio] = useState<number>();
  useEffect(() => {
    if (!media) return;
    const image = new Image();
    image.onload = () => setRatio(image.naturalWidth / image.naturalHeight);
    image.src = still(media);
    return () => {
      image.onload = null;
    };
  }, [media]);
  return ratio;
}
