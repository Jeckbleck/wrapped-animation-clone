import { animate } from "motion/react";
import { useEffect, useRef, type CSSProperties } from "react";
import type { SlideOf } from "../content/schema.ts";
import type { Phase } from "../engine/state.ts";
import { CountUp } from "./CountUp.tsx";
import { decimalsOf, formatNumber } from "./number.ts";
import { planRace, progress } from "./race.ts";
import { longestWord } from "./text.ts";

/** How long after the slide opens the bars start to rise. The total has finished counting by then. */
const DELAY_SECONDS = 1;
const RACE_SECONDS = 7;
const TOTAL_SECONDS = 0.65;
/** Room for the chart and the space between its bars, in cqw. Matches .bars-chart. */
const CHART_WIDTH = 90;
const GAP = 1.5;

type Props = { slide: SlideOf<"bars">; phase: Phase; onFinish: () => void };

export function BarsSlide({ slide, phase, onFinish }: Props) {
  const { entries } = slide;
  const chart = useRef<HTMLOListElement>(null);
  const finish = useRef(onFinish);
  finish.current = onFinish;

  const done = phase === "done";
  const highest = Math.max(...entries.map((entry) => entry.value));
  const decimals = Math.max(...entries.map((entry) => decimalsOf(entry.value)));
  const format = (value: number) => formatNumber(value, decimals);

  useEffect(() => {
    if (done || !chart.current) return;
    const columns = [...chart.current.children] as HTMLElement[];
    // Stopping early sends one last value, which must not replace the final numbers.
    let live = true;
    const paces = planRace(entries.map((entry) => entry.value));
    const rise = animate(0, 1, {
      duration: RACE_SECONDS,
      delay: DELAY_SECONDS,
      ease: "linear",
      onUpdate: (t) => {
        if (!live) return;
        const now = entries.map(({ value }, i) => value * progress(paces[i], t));
        const ahead = t > 0 ? now.indexOf(Math.max(...now)) : -1;
        columns.forEach((column, i) => {
          column.style.setProperty("--rise", String(now[i] / highest));
          column.querySelector("b")!.textContent = format(now[i]);
          column.className = i === ahead ? "leading" : "";
        });
      },
      onComplete: () => finish.current(),
    });
    return () => {
      live = false;
      rise.stop();
    };
  }, [done]);

  // Sized for the longest name and number, so they stay inside their column.
  const width = (CHART_WIDTH - GAP * (entries.length - 1)) / entries.length;
  const nameSize = Math.min(9, width / (0.44 * Math.max(...entries.map((entry) => longestWord(entry.label)))));
  const countSize = Math.min(12, width / (0.46 * format(highest).length));

  return (
    <div className="slide bars">
      <div className="bars-total">
        <CountUp value={slide.value} seconds={TOTAL_SECONDS} className="bars-number" />
        <h2 className="heading">{slide.title}</h2>
      </div>
      {slide.text && <p className="caption">{slide.text}</p>}
      <ol ref={chart} className="bars-chart" style={{ "--name": nameSize, "--count": countSize } as CSSProperties}>
        {entries.map(({ label, value }, i) => (
          <li
            key={i}
            className={done ? (value === highest ? "won" : "settled") : undefined}
            style={{ "--rise": done ? value / highest : 0 } as CSSProperties}
          >
            <div className="bars-column">
              <b>{format(done ? value : 0)}</b>
              <i />
            </div>
            <span>{label}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
