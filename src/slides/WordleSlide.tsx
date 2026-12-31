import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { tileNotes } from "../audio/climb.ts";
import { TILES } from "../audio/volumes.ts";
import type { SlideOf } from "../content/schema.ts";
import { usePlayback } from "../engine/playback.ts";
import { PosterTitle } from "./PosterTitle.tsx";
import { ENTRY_GAP, heightOf, layOut, score, TILE_GAP } from "./wordle.ts";

type Props = { slide: SlideOf<"top5">; step: number };

/** Seconds between two tiles turning over. Long jokes go faster, so no row takes much over a second. */
const stagger = (count: number) => Math.min(0.12, 1.2 / count);
const FLIP_SECONDS = 0.5;
/** In hundredths of the stage's width: the room inside the slide's edges, and what is left of its height for title and tiles. Matches .wordle. */
const WIDTH = 84;
const HEIGHT = (100 * 16) / 9 - 13 - 10 - 8;
const LEAST_TITLE = 36;

/** Empty tiles, then one press per row from fifth place down to first. Colours compare each row with the winner. */
export function WordleSlide({ slide, step }: Props) {
  const area = useRef<HTMLDivElement>(null);
  const [shape, setShape] = useState(0);
  useLayoutEffect(() => setShape(area.current!.offsetHeight / area.current!.offsetWidth));

  const guesses = slide.entries.map(({ label }) => label).reverse();
  const winner = guesses.at(-1)!;
  const { lines, tile } = layOut(guesses, shape);
  const { muted } = usePlayback();
  const quiet = useRef(muted);
  quiet.current = muted;
  const hush = useRef<() => void>(undefined);
  useEffect(() => {
    if (step === 0 || quiet.current) return;
    const marks = score(guesses[step - 1], winner);
    const pace = stagger(marks.length);
    // Each tile shows its colour halfway through its turn, and the winner hops when all have turned.
    const notes = marks.map((mark, i) => ({ at: i * pace + FLIP_SECONDS / 2, bright: mark === "hit" }));
    hush.current = tileNotes(notes, TILES, step === guesses.length ? marks.length * pace + FLIP_SECONDS : undefined);
    return () => hush.current?.();
  }, [step]);
  useEffect(() => {
    if (muted) hush.current?.();
  }, [muted]);

  // The title gets whatever height the tiles cannot use, because their size is limited by the width.
  const widest = layOut(guesses, Infinity);
  const titleHeight = Math.max(LEAST_TITLE, HEIGHT - heightOf(widest.lines) * widest.tile * WIDTH);
  const size = { "--size": `${tile * 100}cqw`, "--gap": TILE_GAP, "--entry-gap": ENTRY_GAP } as CSSProperties;
  return (
    <div className="slide wordle">
      <PosterTitle text={slide.title ?? ""} width={WIDTH} height={titleHeight} />
      <div ref={area} className="wordle-area" style={size}>
        <div className="wordle-grid">
          {lines.map((entry, row) => {
            const marks = score(guesses[row], winner);
            const pace = stagger(marks.length);
            const won = row === lines.length - 1;
            let count = 0;
            return (
              <div key={row} className="wordle-entry">
                {entry.map((line, l) => (
                  <div key={l} className="wordle-line">
                    {[...line].map((letter, i) => {
                      if (letter === " ") return <span key={i} className="tile-space" />;
                      const at = count++;
                      if (row >= step) return <span key={i} className="tile" />;
                      const times = {
                        "--flip": `${at * pace}s`,
                        "--hop": `${marks.length * pace + FLIP_SECONDS + at * 0.06}s`,
                      } as CSSProperties;
                      return <span key={i} className={`tile ${marks[at]}${won ? " won" : ""}`} style={times}>{letter}</span>;
                    })}
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
