import type { CSSProperties } from "react";
import { mediaKind, mediaUrl } from "../content/media.ts";
import { Clip } from "./Clip.tsx";
import { still, useRatio } from "./useRatio.ts";

type Props = { src: string; alt?: string; hasSound?: boolean; start?: number; end?: number; onEnded?: () => void };

/** A photo or video, whichever the file is. */
export function Media({ className, ...media }: Props & { className: string }) {
  return mediaKind(media.src) === "video" ? (
    <Clip {...media} className={className} />
  ) : (
    <img className={className} src={mediaUrl(media.src)} alt={media.alt ?? ""} draggable={false} />
  );
}

/** The whole picture, as large as its space allows, lit from behind in the colours of the backdrop. */
export function LitMedia(media: Props) {
  const ratio = useRatio(media.src);
  return (
    <div className="lit">
      <div className="lit-frame" style={{ "--ratio": ratio ?? 1, opacity: ratio ? 1 : 0 } as CSSProperties}>
        <i className="glow" />
        <Media {...media} className="lit-media" />
      </div>
    </div>
  );
}

/** Fills the slide without cropping: the whole picture over a blurred copy of itself. */
export function FramedMedia(media: Props) {
  return (
    <>
      <img className="media-blur" src={still(media.src)} alt="" draggable={false} />
      <Media {...media} className="media-whole" />
    </>
  );
}
