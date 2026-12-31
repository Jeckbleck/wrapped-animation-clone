import type { RefObject } from "react";
import { mediaUrl } from "../content/media.ts";

type Props = { photos: string[]; box: RefObject<HTMLDivElement | null> };

/** Cut-out photos floating behind the bar of their side: one alone, or up to four as a group. */
export function VsTeam({ photos, box }: Props) {
  return (
    <div ref={box} className={`vs-team of-${photos.length}`}>
      {photos.map((photo, i) => (
        <div key={i} className="vs-photo">
          <img src={mediaUrl(photo)} alt="" draggable={false} />
        </div>
      ))}
    </div>
  );
}
