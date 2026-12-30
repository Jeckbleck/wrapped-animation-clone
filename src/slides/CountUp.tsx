import { animate } from "motion/react";
import { useEffect, useRef } from "react";
import { decimalsOf, formatNumber } from "./number.ts";

const COUNT_SECONDS = 2.5;
/** Lets the slide finish fading in first. */
const DELAY_SECONDS = 0.35;

/** Counts from 0 as soon as it appears. Takes the final number's width from the start, so nothing shifts. */
export function CountUp({ value, className, seconds = COUNT_SECONDS }: { value: number; className: string; seconds?: number }) {
  const number = useRef<HTMLSpanElement>(null);
  const format = (now: number) => formatNumber(now, decimalsOf(value));

  useEffect(() => {
    const count = animate(0, value, {
      duration: seconds,
      delay: DELAY_SECONDS,
      ease: [0.35, 0.1, 0.3, 1],
      onUpdate: (now) => {
        if (number.current) number.current.textContent = format(now);
      },
    });
    return () => count.stop();
  }, [value]);

  return (
    <span className={`count-up ${className}`}>
      <span className="count-up-space" aria-hidden>{format(value)}</span>
      <span ref={number}>{format(0)}</span>
    </span>
  );
}
