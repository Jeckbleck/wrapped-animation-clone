import { motion } from "motion/react";
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { useSound } from "../audio/useSound.ts";
import { CARD_FLIP } from "../audio/volumes.ts";
import { mediaKind, mediaUrl, posterUrl } from "../content/media.ts";
import type { SlideOf } from "../content/schema.ts";
import { STACK_STEPS } from "../engine/state.ts";
import { Clip } from "./Clip.tsx";
import { arrange, type Spot } from "./collage.ts";
import { Ribbon } from "./Ribbon.tsx";
import { Swipeable } from "./Swipeable.tsx";

type Entry = SlideOf<"top5">["entries"][number];
type Props = { slide: SlideOf<"top5">; index: number; step: number; onNext: () => void; onEnded: () => void };

/** By rank, first place first. */
const TILT = [-3, 6, -8, 4, -6];
const NUDGE = [[0, 0], [3, -2], [-4, 2], [4, 3], [-2, -3]];
/** Landscape photos and videos are this much larger, because their width leaves them looking small. */
const LANDSCAPE = 1.3;
const PILE_TILT = [-3, 5, -6, 7, -5];

/** Shape of the photo or video, needed to size a card around it without cropping. */
function useRatio({ media }: Entry): number {
  const [ratio, setRatio] = useState(0.8);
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

const still = (media: string) => (mediaKind(media) === "video" ? posterUrl(media) : mediaUrl(media));

/** Photos in a crooked stack, fifth place on top. Slide each one away, then see all five with the list. */
export function StackSlide({ slide, index, step, onNext, onEnded }: Props) {
  const area = useRef<HTMLDivElement>(null);
  const finished = step === STACK_STEPS;
  const topRank = STACK_STEPS - step;
  useSound(slide.cardSound, step, CARD_FLIP);
  // Hooks need a fixed number of calls, and the schema guarantees five entries.
  const [a, b, c, d, e] = slide.entries;
  const ratios = [useRatio(a), useRatio(b), useRatio(c), useRatio(d), useRatio(e)];

  return (
    <div className="slide stack">
      <Ribbon index={index} />
      {slide.title && <h2 className="heading">{slide.title}</h2>}
      <div ref={area} className="stack-area">
        {slide.entries.map((entry, i) => (
          <Card key={i} entry={entry} rank={i + 1} ratio={ratios[i]} topRank={topRank} onNext={onNext} onEnded={onEnded} />
        ))}
        {finished && <Pile entries={slide.entries} ratios={ratios} area={area.current!} />}
      </div>
      {finished ? (
        <ol className="stack-list">
          {slide.entries.map(({ label }, i) => (
            <motion.li
              key={i}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 + (4 - i) * 0.12 }}
            >
              <b>{i + 1}</b>
              <span>{label}</span>
            </motion.li>
          ))}
        </ol>
      ) : (
        <motion.div key={step} className="stack-label" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <b>{topRank}</b>
          <p>{slide.entries[topRank - 1].label}</p>
        </motion.div>
      )}
    </div>
  );
}

type CardProps = { entry: Entry; rank: number; ratio: number; topRank: number; onNext: () => void; onEnded: () => void };

function Card({ entry, rank, ratio, topRank, onNext, onEnded }: CardProps) {
  const [left, top] = NUDGE[rank - 1];
  const landscape = ratio > 1;
  return (
    <Swipeable
      rank={rank}
      topRank={topRank}
      tilt={TILT[rank - 1]}
      className="photo-card"
      style={{ "--ratio": ratio, "--grow": landscape ? LANDSCAPE : 1, "--left": landscape ? 0 : left, "--top": top } as CSSProperties}
      onNext={onNext}
    >
      <Picture entry={entry} rank={rank} playing={rank === topRank} started={rank >= topRank} onEnded={onEnded} />
    </Swipeable>
  );
}

type PictureProps = { entry: Entry; rank: number; playing?: boolean; started?: boolean; onEnded?: () => void };

/** Videos show a still until they reach the top, and hold their frame once slid away. */
function Picture({ entry: { media, alt, hasSound }, rank, playing = false, started = false, onEnded }: PictureProps) {
  if (!media) return <div className="no-photo"><b>{rank}</b></div>;
  if (mediaKind(media) === "video" && started) {
    return <Clip src={media} alt={alt} hasSound={hasSound} paused={!playing} className="photo" onEnded={onEnded} />;
  }
  return <img className="photo" src={still(media)} alt={alt ?? ""} draggable={false} />;
}

function Pile({ entries, ratios, area }: { entries: Entry[]; ratios: number[]; area: HTMLElement }) {
  const [spots, setSpots] = useState<Spot[]>([]);
  const shapes = ratios.join();
  // Measured after the list below has taken its space.
  useLayoutEffect(() => setSpots(arrange(ratios, area.offsetWidth / area.offsetHeight)), [shapes, area]);

  return spots.map(({ x, y, width, height }, i) => (
    <motion.div
      key={i}
      className="pile-photo"
      style={{
        left: `${(x - width / 2) * 100}%`,
        top: `${(y - height / 2) * 100}%`,
        width: `${width * 100}%`,
        height: `${height * 100}%`,
        zIndex: 10 - i,
      }}
      initial={{ opacity: 0, scale: 1.5, rotate: PILE_TILT[i] * 3 }}
      animate={{ opacity: 1, scale: 1, rotate: PILE_TILT[i] }}
      transition={{ type: "spring", bounce: 0.25, duration: 0.6, delay: 0.3 + (4 - i) * 0.12 }}
    >
      <Picture entry={entries[i]} rank={i + 1} />
    </motion.div>
  ));
}
