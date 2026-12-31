import { AnimatePresence, motion, useIsPresent, useReducedMotion } from "motion/react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { whoosh } from "../audio/whoosh.ts";
import { sameFile, thumbUrl } from "../content/media.ts";
import type { SlideOf } from "../content/schema.ts";
import { usePlayback } from "../engine/playback.ts";
import { GRID_OPEN_MS, GRID_SCATTER, GRID_STEPS } from "../engine/state.ts";
import { along, COLUMNS, findWay, nearest, ROWS, shuffle, sizeAt, spread, takeNext, type Point } from "./grid.ts";
import { library } from "./library.ts";
import { Place } from "./Top5Slide.tsx";

type Props = { slide: SlideOf<"top5">; index: number; step: number; onEnded: () => void; onScattered: () => void };

/** Shares of the stage's width: a picture at rest, and the distance between two. */
const PICTURE = { width: 0.17, height: 0.2125 };
const CELL = { x: 0.19, y: 0.235 };

/** Seconds: pull back from the last moment, wander, rest on the one found, zoom in. GRID_MS covers all four. */
const PULL_BACK = 0.3;
const WANDER = 1.4;
const REST = 0.2;
const ZOOM = 0.6;
/** Seconds, after the last moment: zoom out to the whole grid, then every picture flies off, the outer ones first. */
const ZOOM_OUT = 0.7;
const HOLD = 0.1;
const STAGGER = 0.3;
const SCATTER = 0.8;
/** How far each one flies, in stage widths. Enough to clear the corners from the middle. */
const AWAY = 1.5;
/** Seconds: the last slide fades to dark, then each picture flies out of the middle, the furthest ones last. */
const DARK = 0.3;
const FLY = 0.85;
const OPENED = GRID_OPEN_MS / 1000;
/** How far the grid itself zooms, until the middle picture is as wide as the stage. */
const CLOSE_UP = 1 / (PICTURE.width * 2);
const EASE = [0.6, 0, 0.3, 1] as const;

const clamp = (t: number) => Math.min(1, Math.max(0, t));
const smooth = (t: number) => t * t * (3 - 2 * t);
const burst = (t: number) => 1 - (1 - t) ** 3;

/** A camera drifts over an endless grid of pictures. Each press sends it to the next moment, fifth place to first. After that the pictures scatter. */
export function GridSlide({ slide, index, step, onEnded, onScattered }: Props) {
  const plane = useRef<HTMLDivElement>(null);
  const camera = useRef<Point>({ x: 0, y: 0 });
  /** The last moment the camera zoomed in on, by step. */
  const [found, setFound] = useState(0);
  const still = useReducedMotion();
  const leaving = step === GRID_SCATTER;
  const present = useIsPresent();
  const scattered = useRef(onScattered);
  scattered.current = onScattered;
  useEffect(() => {
    if (!leaving || !present) return;
    const timer = setTimeout(() => scattered.current(), (ZOOM_OUT + HOLD + (still ? 0 : STAGGER + SCATTER)) * 1000);
    return () => clearTimeout(timer);
  }, [leaving, present, still]);
  const [entered] = useState(() => performance.now());

  /** Pictures waiting their turn. The five moments only turn up when the camera finds them. */
  const [queue] = useState(() => {
    const moments = slide.entries.flatMap(({ media }) => media ?? []);
    const others = library.filter((name) => !moments.some((moment) => sameFile(name, moment)));
    return shuffle(others.length ? others : moments);
  });
  /** For each picture on hand, the cell it stands in and the file it shows. */
  const standing = useRef<{ x: number; y: number; shows?: string }[]>([]);

  // The camera makes a sound on its way to each moment.
  const { muted } = usePlayback();
  const quiet = useRef(muted);
  quiet.current = muted;
  const hush = useRef<() => void>(undefined);
  useEffect(() => {
    if (step === 0 || quiet.current) return;
    hush.current = leaving
      ? whoosh({ pullBack: ZOOM_OUT, wander: 0.05, rest: HOLD, zoom: STAGGER + SCATTER, thud: false })
      : whoosh({ pullBack: step > 1 ? PULL_BACK : 0, wander: still ? 0.1 : WANDER, rest: REST, zoom: ZOOM });
    return () => hush.current?.();
  }, [step, leaving, still]);
  useEffect(() => {
    if (muted) hush.current?.();
  }, [muted]);

  // Moves the pictures directly, because React would be too slow to do it on every frame.
  useLayoutEffect(() => {
    const from = { ...camera.current };
    const way = step > 0 && !leaving ? findWay(from, step) : null;
    const target = way?.at(-1);
    const moment = way ? slide.entries[GRID_STEPS - step].media : undefined;
    const start = performance.now();
    const pullBack = step > 1 ? PULL_BACK : 0;
    const arrived = pullBack + (still ? 0 : WANDER) + REST;
    let frame = 0;

    const draw = (now: number) => {
      const time = Math.max(0, now - start) / 1000;
      let zoom = 1;
      if (way) {
        camera.current = along(way, still ? 1 : smooth(clamp((time - pullBack) / WANDER)));
        zoom += (CLOSE_UP - 1) * (smooth(clamp((time - arrived) / ZOOM)) + (step > 1 ? 1 - smooth(clamp(time / PULL_BACK)) : 0));
        if (time >= arrived) setFound(step);
      } else if (leaving) {
        zoom += (CLOSE_UP - 1) * (1 - smooth(clamp(time / ZOOM_OUT)));
      } else if (!still) {
        // Holds still until the grid is open, then gathers speed over a second.
        const moving = Math.max(0, time - OPENED);
        const drift = moving < 1 ? (moving * moving) / 2 : moving - 0.5;
        camera.current = { x: from.x + drift * 0.5, y: from.y + drift * 0.3 + 0.5 * Math.sin(drift * 0.6) };
      }
      const { x, y } = camera.current;
      const unit = plane.current!.clientWidth * zoom;
      const inside = (now - entered) / 1000 - DARK;
      [...plane.current!.children].forEach((picture, i) => {
        const cell = { x: nearest(i % COLUMNS, x, COLUMNS), y: nearest(Math.floor(i / COLUMNS), y, ROWS) };
        const before = standing.current[i];
        const found = cell.x === target?.x && cell.y === target.y;
        // Off screen at this point: it has just moved to the far side, or the camera has just been sent to it.
        if (before?.x !== cell.x || before.y !== cell.y || (found && before.shows !== moment)) {
          const beside = standing.current.filter((s) => Math.abs(s.x - cell.x) + Math.abs(s.y - cell.y) === 1).map((s) => s.shows);
          const shows = found ? moment : takeNext(queue, standing.current.map((s) => s.shows), beside);
          standing.current[i] = { ...cell, shows };
          if (shows) (picture as HTMLImageElement).src = thumbUrl(shows);
          else picture.removeAttribute("src");
        }
        const dx = cell.x - x;
        const dy = cell.y - y;
        const wait = Math.min(1, Math.hypot(dx * CELL.x, dy * CELL.y)) * (OPENED - DARK - FLY);
        const out = still ? 1 : burst(clamp((inside - wait) / FLY));
        // The one in the middle has no side of its own, so it goes up.
        const angle = Math.hypot(dx, dy) > 0.01 ? Math.atan2(dy * CELL.y, dx * CELL.x) : -Math.PI / 2;
        const lag = STAGGER * (1 - Math.min(1, Math.hypot(dx * CELL.x, dy * CELL.y)));
        const gone = leaving && !still ? clamp((time - ZOOM_OUT - HOLD - lag) / SCATTER) ** 2 : 0;
        const flown = gone * AWAY * unit;
        const turn = gone * (i % 2 ? 50 : -50);
        // Drawn at double size and shrunk, so the middle one is sharp.
        (picture as HTMLElement).style.transform =
          `translate(${spread(dx) * CELL.x * unit * out + Math.cos(angle) * flown}px, ${spread(dy) * CELL.y * unit * out + Math.sin(angle) * flown}px) rotate(${turn}deg) scale(${(sizeAt(dx, dy) / 2) * zoom * out})`;
      });
      // The moment covers everything by then, so nothing needs to move behind it.
      if (!way || time < arrived + ZOOM) frame = requestAnimationFrame(draw);
    };
    draw(start);
    return () => cancelAnimationFrame(frame);
  }, [step, leaving, slide, queue, still]);

  // The full-size moment starts exactly over the picture in the middle of the grid.
  const small = {
    scale: PICTURE.width * 2,
    clipPath: `inset(${50 - ((PICTURE.height / PICTURE.width) * 9 * 100) / 16 / 2}% 0% round 6cqw)`,
    opacity: 0,
  };
  const size = { width: `${PICTURE.width * 200}cqw`, height: `${PICTURE.height * 200}cqw` };
  return (
    <div className="slide">
      <div ref={plane} className="grid-plane">
        {Array.from({ length: COLUMNS * ROWS }, (_, i) => <img key={i} style={size} alt="" draggable={false} />)}
      </div>
      <AnimatePresence custom={leaving ? ZOOM_OUT : PULL_BACK}>
        {step > 0 && !leaving && found === step && (
          <motion.div
            key={step}
            className="grid-moment"
            initial={small}
            animate={{ scale: 1, clipPath: "inset(0% 0% round 0cqw)", opacity: 1 }}
            variants={{ gone: (out: number) => ({ ...small, transition: { duration: out, ease: "easeInOut", opacity: { delay: out * 0.6, duration: out * 0.4 } } }) }}
            exit="gone"
            transition={{ duration: ZOOM, ease: EASE, opacity: { duration: 0.12 } }}
          >
            <Place slide={slide} index={index} rank={GRID_STEPS + 1 - step} onEnded={onEnded} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
