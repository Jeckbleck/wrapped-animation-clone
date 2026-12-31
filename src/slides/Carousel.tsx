import { motion } from "motion/react";
import type { CSSProperties } from "react";
import { mediaKind, mediaUrl } from "../content/media.ts";
import { Clip } from "./Clip.tsx";

/** In cqw. Every frame is 3:2, whatever the shape of its picture. */
const WIDTH = 60;
const GAP = 5;
/** Fewer frames than this leave holes in the ring, so the pictures repeat. */
const FEWEST = 7;
/** On the way in, the ring spins past and slows to its usual pace. */
const SPIN_IN = { initial: { rotateY: 200 }, animate: { rotateY: 0 }, transition: { duration: 2.4, ease: [0.1, 0.7, 0.2, 1] as const } };

/** Landscape pictures on a ring that keeps turning, tipped forward so the far side shows above the near one. Videos play in silence, over and over. */
export function Carousel({ pictures }: { pictures: string[] }) {
  const frames = Array.from({ length: Math.ceil(FEWEST / pictures.length) }, () => pictures).flat();
  const radius = (WIDTH + GAP) / 2 / Math.tan(Math.PI / frames.length);
  return (
    <div className="carousel" style={{ "--radius": `${radius}cqw`, "--width": `${WIDTH}cqw` } as CSSProperties}>
      <div className="carousel-tilt">
        <motion.div className="carousel-spin" {...SPIN_IN}>
          <div className="carousel-ring">
            {frames.map((picture, i) => (
              <div key={i} className="carousel-frame" style={{ transform: `rotateY(${(i * 360) / frames.length}deg) translateZ(var(--radius))` }}>
                <i className="glow" />
                {mediaKind(picture) === "video" ? (
                  <>
                    {/* Seen from both sides, because a second copy for the far side would double the work. */}
                    <Clip src={picture} className="carousel-video" loop />
                    <div className="carousel-back carousel-shade" />
                  </>
                ) : (
                  <>
                    <img src={mediaUrl(picture)} alt="" draggable={false} />
                    {/* The far side, darker and turned the right way round. */}
                    <div className="carousel-back">
                      <img src={mediaUrl(picture)} alt="" draggable={false} />
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
