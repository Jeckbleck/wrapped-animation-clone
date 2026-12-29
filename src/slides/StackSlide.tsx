import { animate, motion, useMotionValue, useTransform, type PanInfo } from "motion/react";
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { mediaKind, mediaUrl, posterUrl } from "../content/media.ts";
import type { SlideOf } from "../content/schema.ts";
import { STACK_STEPS } from "../engine/state.ts";
import { Clip } from "./Clip.tsx";
import { arrange, type Spot } from "./collage.ts";
import { Ribbon } from "./Ribbon.tsx";

type Entry = SlideOf<"top5">["entries"][number];
type Props = { slide: SlideOf<"top5">; index: number; step: number; onNext: () => void };

/** By rank, first place first. */
const TILT = [-3, 6, -8, 4, -6];
const NUDGE = [[0, 0], [3, -2], [-4, 2], [4, 3], [-2, -3]];
const PILE_TILT = [-3, 5, -6, 7, -5];

/** A photo counts as slid away past this share of the slide's width, or with a quick flick. */
const FAR_ENOUGH = 0.2;
const FLICK = 500;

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
export function StackSlide({ slide, index, step, onNext }: Props) {
  const area = useRef<HTMLDivElement>(null);
  const finished = step === STACK_STEPS;
  const topRank = STACK_STEPS - step;
  // Hooks need a fixed number of calls, and the schema guarantees five entries.
  const [a, b, c, d, e] = slide.entries;
  const ratios = [useRatio(a), useRatio(b), useRatio(c), useRatio(d), useRatio(e)];

  return (
    <div className="slide stack">
      <Ribbon index={index} />
      <h2 className="heading">{slide.title}</h2>
      <div ref={area} className="stack-area">
        {slide.entries.map((entry, i) => (
          <Card key={i} entry={entry} rank={i + 1} ratio={ratios[i]} topRank={topRank} onNext={onNext} />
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

type CardProps = { entry: Entry; rank: number; ratio: number; topRank: number; onNext: () => void };

function Card({ entry, rank, ratio, topRank, onNext }: CardProps) {
  const card = useRef<HTMLDivElement>(null);
  const direction = useRef(1);
  const x = useMotionValue(0);
  const turn = useTransform(x, (value) => TILT[rank - 1] + value / 40);
  const gone = rank > topRank;
  const onTop = rank === topRank;

  useEffect(() => {
    if (!gone) return;
    const stage = card.current!.closest<HTMLElement>(".stage")!.offsetWidth;
    const leave = animate(x, direction.current * stage * 1.5, { duration: 0.45, ease: "easeIn" });
    return () => leave.stop();
  }, [gone, x]);

  const onDragEnd = (_: unknown, { offset, velocity }: PanInfo) => {
    const stage = card.current!.closest<HTMLElement>(".stage")!.offsetWidth;
    // Springs back unless the slide accepts the step, which then sends the photo away instead.
    animate(x, 0, { type: "spring", bounce: 0.3, duration: 0.5 });
    if (Math.abs(offset.x) < stage * FAR_ENOUGH && Math.abs(velocity.x) < FLICK) return;
    direction.current = Math.sign(offset.x) || 1;
    onNext();
  };

  const [left, top] = NUDGE[rank - 1];
  const place = { "--ratio": ratio, "--left": left, "--top": top } as CSSProperties as object;
  return (
    <motion.div
      ref={card}
      className={onTop ? "photo-card on-top" : "photo-card"}
      style={{ x, rotate: turn, zIndex: rank, ...place }}
      drag={onTop ? "x" : false}
      dragMomentum={false}
      onDragEnd={onDragEnd}
    >
      <Picture entry={entry} rank={rank} playing={onTop} started={rank >= topRank} />
    </motion.div>
  );
}

type PictureProps = { entry: Entry; rank: number; playing?: boolean; started?: boolean };

/** Videos show a still until they reach the top, and hold their frame once slid away. */
function Picture({ entry: { media, alt, hasSound }, rank, playing = false, started = false }: PictureProps) {
  if (!media) return <div className="no-photo"><b>{rank}</b></div>;
  if (mediaKind(media) === "video" && started) {
    return <Clip src={media} alt={alt} hasSound={hasSound} paused={!playing} className="photo" />;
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
