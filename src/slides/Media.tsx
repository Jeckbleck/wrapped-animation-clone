import { mediaKind, mediaUrl, posterUrl } from "../content/media.ts";
import { Clip } from "./Clip.tsx";

type Props = { src: string; alt?: string; hasSound?: boolean; onEnded?: () => void };

/** A photo or video, whichever the file is. */
export function Media({ className, ...media }: Props & { className: string }) {
  return mediaKind(media.src) === "video" ? (
    <Clip {...media} className={className} />
  ) : (
    <img className={className} src={mediaUrl(media.src)} alt={media.alt ?? ""} draggable={false} />
  );
}

/** Fills the slide without cropping: the whole picture over a blurred copy of itself. */
export function FramedMedia(media: Props) {
  const still = mediaKind(media.src) === "video" ? posterUrl(media.src) : mediaUrl(media.src);
  return (
    <>
      <img className="media-blur" src={still} alt="" draggable={false} />
      <Media {...media} className="media-whole" />
    </>
  );
}
