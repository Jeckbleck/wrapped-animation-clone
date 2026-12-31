import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { tileNotes } from "../audio/climb.ts";
import { useSound } from "../audio/useSound.ts";
import { DOOR, NUMBERS } from "../audio/volumes.ts";
import { usePlayback } from "../engine/playback.ts";
import type { SlideOf } from "../content/schema.ts";
import { CALENDAR_STEPS, DOOR_OPEN_MS, DOOR_SHUT_MS, doorIsOpen } from "../engine/state.ts";
import { BOXES, FIRST_DAY, LAST, opened, STAGE_HEIGHT, type Box } from "./calendar.ts";
import { Snow } from "./Snow.tsx";
import { FramedMedia, Media } from "./Media.tsx";
import { still } from "./useRatio.ts";

type Props = { slide: SlideOf<"calendar">; step: number; onNext: () => void; onLast: () => void; onEnded: () => void };

/** Seconds: the door swings, then the video behind it grows. */
const SWING = 0.5;
const GROW = DOOR_OPEN_MS / 1000 - SWING;
/** Seconds from the start until the numbers appear, between two of them, and until the last door gets its own. Match theme.css. */
const NUMBERS_FROM = 1.8;
const NUMBER_EVERY = 0.074;
const STAMPED = 2.95;
/** A second click on the last door within this time opens it early. */
const INSIST_MS = 3000;

/** The full-size video, shrunk to lie exactly over the still behind its door. */
function behind({ x, y, width, height }: Box) {
  const scale = width / 100;
  const hidden = 50 * (1 - height / (STAGE_HEIGHT * scale));
  return {
    x: `${x + width / 2 - 50}%`,
    y: `${((y + height / 2) / STAGE_HEIGHT - 0.5) * 100}%`,
    scale,
    clipPath: `inset(${hidden}% 0%)`,
  };
}

/** An advent calendar for the last days of the year. The room picks a door, its video fills the screen, and the door shuts and turns grey. */
export function CalendarSlide({ slide, step, onNext, onLast, onEnded }: Props) {
  const [clicked, setClicked] = useState<number[]>([]);
  const [locked, setLocked] = useState(false);
  const refused = useRef(-Infinity);
  const final = step === CALENDAR_STEPS;
  const isOpen = doorIsOpen(step);
  // Going to the last door early skips steps, so the doors before it are counted from here.
  const count = useRef(0);
  if (!final) count.current = Math.ceil(step / 2);
  const doors = opened(clicked, count.current);
  const current = final ? LAST : doors.at(-1);
  useSound(slide.doorSound, Math.ceil(step / 2), DOOR);

  const { muted } = usePlayback();
  const quiet = useRef(muted);
  quiet.current = muted;
  const hush = useRef<() => void>(undefined);
  useEffect(() => {
    if (quiet.current) return;
    hush.current = tileNotes(Array.from({ length: LAST }, (_, i) => ({ at: NUMBERS_FROM + i * NUMBER_EVERY, bright: false })), NUMBERS, STAMPED);
    return () => hush.current?.();
  }, []);
  useEffect(() => {
    if (muted) hush.current?.();
  }, [muted]);

  /** The step whose door has swung open. */
  const [swung, setSwung] = useState(0);
  useEffect(() => {
    if (!isOpen) return;
    const timer = setTimeout(() => setSwung(step), SWING * 1000);
    return () => clearTimeout(timer);
  }, [step, isOpen]);

  const click = (door: number) => {
    if (isOpen || doors.includes(door)) return;
    if (door !== LAST) {
      setClicked([...doors, door]);
      return onNext();
    }
    if (doors.length === LAST) return onNext();
    if (performance.now() - refused.current < INSIST_MS) return onLast();
    refused.current = performance.now();
    setLocked(true);
  };

  const entry = current === undefined ? undefined : slide.doors[current];
  return (
    <div className="slide">
      <motion.div
        className="wall"
        initial={{ y: "-115%", rotate: -7 }}
        animate={{ y: "0%", rotate: 0 }}
        transition={{ y: { type: "spring", bounce: 0.22, duration: 0.8, delay: 0.55 }, rotate: { type: "spring", bounce: 0.65, duration: 1.1, delay: 0.6 } }}
      >
      {slide.doors.map(({ media }, door) => {
        const { x, y, width, height } = BOXES[door];
        const last = door === LAST;
        const open = isOpen && door === current;
        const seen = !open && doors.includes(door);
        const ready = last && !open && !isOpen && doors.length === LAST;
        return (
          <div
            key={door}
            className={`door${last ? " last" : ""}${open ? " open" : ""}${seen ? " seen" : ""}${last && locked ? " locked" : ""}${ready ? " ready" : ""}`}
            style={{ left: `${x}cqw`, top: `${y}cqw`, width: `${width}cqw`, height: `${height}cqw`, "--turn": door } as CSSProperties}
            onClick={() => click(door)}
            onAnimationEnd={() => setLocked(false)}
          >
            <img className="door-inside" src={still(media)} alt="" draggable={false} />
            <div className="door-leaf">
              <div className="door-back" />
              <div className="door-front">
                {slide.picture && <img src={still(slide.picture)} style={{ left: `${-x}cqw`, top: `${-y}cqw` }} alt="" draggable={false} />}
                <b>{FIRST_DAY + door}</b>
              </div>
            </div>
          </div>
        );
      })}
      {slide.picture && <img className="wall-whole" src={still(slide.picture)} alt="" draggable={false} />}
      </motion.div>
      <Snow />
      <AnimatePresence>
        {entry && isOpen && swung === step && (
          <motion.div
            key={step}
            className="door-video"
            initial={behind(BOXES[current!])}
            animate={{ x: "0%", y: "0%", scale: 1, clipPath: "inset(0% 0%)" }}
            exit={{ ...behind(BOXES[current!]), opacity: 0, transition: { duration: DOOR_SHUT_MS / 1000, ease: "easeInOut", opacity: { delay: (DOOR_SHUT_MS / 1000) * 0.75, duration: (DOOR_SHUT_MS / 1000) * 0.25 } } }}
            transition={{ duration: GROW, ease: [0.6, 0, 0.3, 1] }}
          >
            <OpenDoor entry={entry} onEnded={onEnded} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function OpenDoor({ entry: { media, fit, ...rest }, onEnded }: { entry: SlideOf<"calendar">["doors"][number]; onEnded: () => void }) {
  const shown = { ...rest, src: media, onEnded };
  return fit === "contain" ? <FramedMedia {...shown} /> : <Media {...shown} className="media-cover" />;
}
