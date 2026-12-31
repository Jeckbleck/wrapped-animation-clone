import { animate, motion } from "motion/react";
import { useEffect, useRef, type CSSProperties } from "react";
import { climb, fanfare } from "../audio/climb.ts";
import { PIE } from "../audio/volumes.ts";
import type { SlideOf } from "../content/schema.ts";
import { usePlayback } from "../engine/playback.ts";
import type { Phase } from "../engine/state.ts";
import { Confetti } from "./Confetti.tsx";
import { decimalsOf, formatNumber } from "./number.ts";
import { vsAt } from "./vs.ts";
import { VsTeam } from "./VsTeam.tsx";

const COUNT_SECONDS = 5;
const CONFETTI = ["#ff6a4d", "#d8f03c", "#ffd23f", "#ffffff", "#8a6bff", "#ff5a9c"];

type Props = { slide: SlideOf<"vs">; phase: Phase; onFinish: () => void };

export function VsSlide({ slide, phase, onFinish }: Props) {
  const { left, right } = slide;
  const pie = useRef<HTMLDivElement>(null);
  const counts = { left: useRef<HTMLDivElement>(null), right: useRef<HTMLDivElement>(null) };
  const teams = { left: useRef<HTMLDivElement>(null), right: useRef<HTMLDivElement>(null) };
  const finish = useRef(onFinish);
  finish.current = onFinish;

  const { muted } = usePlayback();
  const quiet = useRef(muted);
  quiet.current = muted;

  const decimals = Math.max(decimalsOf(left.value), decimalsOf(right.value));
  const format = (value: number) => formatNumber(value, decimals);

  useEffect(() => {
    // Held here, because stopping early sends one last value after the final numbers are on screen.
    const elements = [pie.current, counts.left.current, counts.right.current] as const;
    const [chart, leftCount, rightCount] = elements;
    if (phase !== "revealing" || !chart || !leftCount || !rightCount) return;
    const tick = climb(PIE);
    const count = animate(0, 1, {
      duration: COUNT_SECONDS,
      ease: "linear",
      onUpdate: (t) => {
        const now = vsAt(left.value, right.value, t);
        if (t > 0 && !quiet.current) tick(Math.max(now.left, now.right) / Math.max(left.value, right.value), now.left > now.right ? 0 : 1);
        chart.style.setProperty("--share", String(now.share));
        leftCount.textContent = format(now.left);
        rightCount.textContent = format(now.right);
      },
      onComplete: () => finish.current(),
    });
    return () => count.stop();
  }, [phase]);

  useEffect(() => {
    if (phase === "done" && !quiet.current) fanfare(PIE);
  }, [phase]);

  const share = vsAt(left.value, right.value, phase === "done" ? 1 : 0).share;
  // Sized for the longest final number, so nothing jumps while counting.
  const size = Math.min(26, 90 / Math.max(format(left.value).length, format(right.value).length));

  const best = left.value === right.value ? undefined : left.value > right.value ? "left" : "right";
  /** Only a side with photos has something to celebrate with. */
  const winner = phase === "done" && best && slide[best].photos ? best : undefined;

  const side = (name: "left" | "right") => {
    const { label, value, photos } = slide[name];
    const lost = phase === "done" && value < Math.max(left.value, right.value);
    return (
      <div className={`vs-side vs-${name}${lost ? " lost" : ""}${name === winner ? " won" : ""}`}>
        {photos && <VsTeam photos={photos} box={teams[name]} />}
        <div key={phase} ref={counts[name]} className="vs-count" style={{ "--size": size } as CSSProperties}>
          {phase === "setup" ? "?" : phase === "done" ? format(value) : format(0)}
        </div>
        <p className="caption">{label}</p>
      </div>
    );
  };

  return (
    <div className={`slide vs${left.photos || right.photos ? " with-teams" : ""}`}>
      <h2 className="heading">{slide.title}</h2>
      <div key={phase} ref={pie} className="vs-pie" style={{ "--share": share } as CSSProperties} />
      <div className="vs-sides">
        {side("left")}
        {side("right")}
      </div>
      {slide.caption && (
        // Always there, so its space is kept and the pie does not jump when it appears.
        <motion.p
          className="caption vs-caption"
          style={{ visibility: phase === "done" ? "visible" : "hidden" }}
          initial={false}
          animate={phase === "done" ? { opacity: 1, y: 0 } : { opacity: 0, y: 24 }}
        >
          {slide.caption}
        </motion.p>
      )}
      {winner && <Confetti from={teams[winner]} colours={CONFETTI} />}
    </div>
  );
}
