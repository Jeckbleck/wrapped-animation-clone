import { motion } from "motion/react";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { mediaUrl } from "../content/media.ts";
import type { SlideOf } from "../content/schema.ts";
import { longestWord } from "./text.ts";

type Song = SlideOf<"vote">["songs"][number];
type Props = { slide: SlideOf<"vote">; onChoose: (song: string) => void; onFinish: () => void };

/** All in cqw. The rows match .song in the theme. */
const ROW = { top: 50, height: 41 };
const SLEEVE = 38;
const RECORD = 35;
/** Where the chosen sleeve stops, and how much both grow. */
const CENTRE = { x: 50, y: 98 };
const GROWN = 1.45;
/** Big enough to cover the slide from the middle. */
const COVERING = 6.5;

/** Seconds: the sleeve moves to the middle, the record comes out and plays, then it swallows the slide. */
const COVER_AT = 3;
const COVER = 0.7;
const TIMES = [0, 0.16, 0.34, COVER_AT / (COVER_AT + COVER), 1];
const timing = { duration: COVER_AT + COVER, times: TIMES, ease: "easeInOut" as const };

const COLOURS = ["#ff6a4d", "#4a2ad0", "#a3158f"];

/** Three records to choose from. The chosen one comes out of its sleeve, plays, and opens the next slide. */
export function VoteSlide({ slide, onChoose, onFinish }: Props) {
  const [picked, setPicked] = useState<number | null>(null);
  const finish = useRef(onFinish);
  finish.current = onFinish;

  const choose = (i: number) => {
    if (picked !== null || !slide.songs[i]) return;
    setPicked(i);
    onChoose(slide.songs[i].song);
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!event.repeat && /^[1-3]$/.test(event.key)) choose(Number(event.key) - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  useEffect(() => {
    if (picked === null) return;
    const timer = setTimeout(() => finish.current(), (COVER_AT + COVER) * 1000);
    return () => clearTimeout(timer);
  }, [picked]);

  return (
    <div className={picked === null ? "slide vote" : "slide vote chosen"}>
      <motion.header initial={false} animate={picked === null ? { opacity: 1, y: 0 } : { opacity: 0, y: -60 }}>
        <h2 className="heading">{slide.title}</h2>
        {slide.text && <p className="caption">{slide.text}</p>}
      </motion.header>
      {slide.songs.map((song, i) => (
        <Row key={i} song={song} place={i} state={picked === null ? "waiting" : picked === i ? "chosen" : "lost"} onPick={() => choose(i)} />
      ))}
      {picked !== null && (
        <motion.div
          className="vote-result"
          initial={{ opacity: 0, y: 40, scale: 0.7 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ type: "spring", bounce: 0.5, duration: 0.7, delay: 0.9 }}
        >
          <p className="caption">{slide.chosenText}</p>
          <p className="heading" style={{ fontSize: `${Math.min(18, 84 / (0.46 * longestWord(slide.songs[picked].title)))}cqw` }}>
            {slide.songs[picked].title}
          </p>
        </motion.div>
      )}
    </div>
  );
}

type RowProps = { song: Song; place: number; state: "waiting" | "chosen" | "lost"; onPick: () => void };

function Row({ song: { title, artist, cover }, place, state, onPick }: RowProps) {
  // Sleeves take turns standing left and right, with the record peeking out towards the title.
  const right = place % 2 === 1;
  const side = right ? -1 : 1;
  const sleeveX = right ? 92 - SLEEVE / 2 : 8 + SLEEVE / 2;
  const middle = ROW.height / 2;
  const peek = sleeveX + side * 14;
  const down = CENTRE.y - (ROW.top + place * ROW.height) - middle;
  const chosen = state === "chosen";
  const cqw = (values: number[]) => values.map((value) => `${value}cqw`);
  const toCentre = CENTRE.x - sleeveX;

  return (
    <motion.button
      type="button"
      className={`song${chosen ? " song-chosen" : ""}`}
      style={{ top: `${ROW.top + place * ROW.height}cqw`, "--colour": COLOURS[place], "--side": side } as object}
      initial={{ opacity: 0, x: `${side * -60}cqw` }}
      animate={state === "lost" ? { opacity: 0, x: `${side * -110}cqw` } : { opacity: 1, x: "0cqw" }}
      transition={state === "lost" ? { duration: 0.45, ease: "easeIn" } : { type: "spring", bounce: 0.3, duration: 0.7, delay: 0.15 + place * 0.12 }}
      onClick={onPick}
    >
      <motion.div
        className="song-record"
        style={{ left: `${peek - RECORD / 2}cqw`, top: `${middle - RECORD / 2}cqw`, width: `${RECORD}cqw`, height: `${RECORD}cqw` }}
        initial={false}
        animate={chosen ? {
          x: cqw([0, CENTRE.x - peek, CENTRE.x - peek, CENTRE.x - peek, CENTRE.x - peek]),
          y: cqw([0, down, down - 34, down - 34, down - 9]),
          scale: [1, GROWN, GROWN, GROWN, COVERING],
        } : { x: "0cqw", y: "0cqw", scale: 1 }}
        transition={timing}
      >
        {chosen && [0, 1, 2].map((i) => <i key={i} className="song-wave" style={{ "--i": i } as CSSProperties} />)}
        <Record />
      </motion.div>
      <motion.div
        className="song-sleeve"
        style={{ left: `${sleeveX - SLEEVE / 2}cqw`, top: `${middle - SLEEVE / 2}cqw`, width: `${SLEEVE}cqw`, height: `${SLEEVE}cqw` }}
        initial={false}
        animate={chosen ? {
          x: cqw([0, toCentre, toCentre, toCentre, toCentre]),
          y: cqw([0, down, down, down, down + 110]),
          scale: [1, GROWN, GROWN, GROWN, GROWN],
          rotate: [side * -3, 0, 0, 0, 0],
        } : { x: "0cqw", y: "0cqw", scale: 1, rotate: side * -3 }}
        transition={timing}
      >
        {cover ? <img src={mediaUrl(cover)} alt="" draggable={false} /> : <DrawnCover place={place} />}
      </motion.div>
      <motion.span
        className="song-text"
        style={{ left: right ? "8cqw" : "63cqw" }}
        initial={false}
        animate={{ opacity: chosen ? 0 : 1 }}
        transition={{ duration: 0.2 }}
      >
        <b>{place + 1}</b>
        <span style={{ fontSize: `${Math.min(9, 29 / (0.46 * longestWord(title)))}cqw` }}>{title}</span>
        {artist && <small>{artist}</small>}
      </motion.span>
    </motion.button>
  );
}

/** Flat shapes only: gradients and blurred shadows freeze the show the first time they are drawn. */
function Record() {
  return (
    <svg className="record" viewBox="0 0 100 100" aria-hidden>
      <circle cx="50" cy="50" r="50" fill="#14131c" />
      {[45, 39, 33, 27].map((r) => <circle key={r} cx="50" cy="50" r={r} fill="none" stroke="#34323f" strokeWidth="0.8" />)}
      <path d="M50 50 L36 2 A50 50 0 0 1 58 0.6 Z M50 50 L64 98 A50 50 0 0 1 42 99.4 Z" fill="#ffffff1f" />
      <g className="record-label">
        <circle cx="50" cy="50" r="18" fill="var(--colour)" />
        <path d="M38 50 a12 12 0 0 1 12 -12" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="50" cy="50" r="3" fill="#14131c" />
      </g>
    </svg>
  );
}

/** Stands in until the song has cover art. */
function DrawnCover({ place }: { place: number }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden>
      <rect width="100" height="100" fill="var(--colour)" />
      {place === 0 && (
        <g fill="#ffd23f">
          <circle cx="50" cy="56" r="28" />
          <g fill="var(--colour)">{[58, 66, 74].map((y, i) => <rect key={y} y={y} width="100" height={2.5 + i} />)}</g>
        </g>
      )}
      {place === 1 && (
        <g fill="none" stroke="#d8f03c" strokeWidth="7" strokeLinecap="round">
          {[26, 44, 62, 80].map((y) => <path key={y} d={`M-5 ${y} q14 -14 28 0 t28 0 t28 0 t28 0`} />)}
        </g>
      )}
      {place === 2 && (
        <g fill="#fff3df">
          {[0, 60, 120].map((a) => <rect key={a} x="44" y="12" width="12" height="76" rx="6" transform={`rotate(${a} 50 50)`} />)}
          <circle cx="50" cy="50" r="15" fill="#ff6a4d" />
        </g>
      )}
    </svg>
  );
}
