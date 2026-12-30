import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import type { SlideOf } from "../content/schema.ts";
import { ENTRY_GAP, layOut, score, TILE_GAP } from "./wordle.ts";

type Props = { slide: SlideOf<"top5">; step: number };

/** Seconds between two tiles turning over. Long jokes go faster, so no row takes much over a second. */
const stagger = (count: number) => Math.min(0.12, 1.2 / count);
const FLIP_SECONDS = 0.5;

/** Empty tiles, then one press per row from fifth place down to first. Colours compare each row with the winner. */
export function WordleSlide({ slide, step }: Props) {
  const area = useRef<HTMLDivElement>(null);
  const [shape, setShape] = useState(0);
  useLayoutEffect(() => setShape(area.current!.offsetHeight / area.current!.offsetWidth), [slide]);

  const guesses = slide.entries.map(({ label }) => label).reverse();
  const winner = guesses.at(-1)!;
  const { lines, tile } = layOut(guesses, shape);
  const size = { "--size": `${tile * 100}cqw`, "--gap": TILE_GAP, "--entry-gap": ENTRY_GAP } as CSSProperties;
  return (
    <div className="slide wordle">
      <h2 className="heading">{slide.title}</h2>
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
