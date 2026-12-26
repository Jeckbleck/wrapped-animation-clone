import { animate, motion } from "motion/react";
import { useEffect, useRef, type CSSProperties } from "react";
import { mediaUrl } from "../content/media.ts";
import type { SlideOf } from "../content/schema.ts";
import type { Phase } from "../engine/state.ts";
import { Ribbon } from "./Ribbon.tsx";

const COUNT_SECONDS = 1.8;

type Props = { slide: SlideOf<"stat">; index: number; phase: Phase; onFinish: () => void };

export function StatSlide({ slide, index, phase, onFinish }: Props) {
  const number = useRef<HTMLDivElement>(null);
  const finish = useRef(onFinish);
  finish.current = onFinish;

  const decimals = String(slide.value).split(".")[1]?.length ?? 0;
  const format = (value: number) =>
    value.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  const final = format(slide.value);

  useEffect(() => {
    // Held here, because stopping early sends one last value after the final number is on screen.
    const counting = number.current;
    if (phase !== "revealing" || !counting) return;
    const count = animate(0, slide.value, {
      duration: COUNT_SECONDS,
      ease: [0.1, 0.7, 0.2, 1],
      onUpdate: (value) => {
        counting.textContent = format(value);
      },
      onComplete: () => finish.current(),
    });
    return () => count.stop();
  }, [phase]);

  // Sized for the final number, so it does not jump while counting.
  const size = phase === "setup" ? 95 : Math.min(80, 190 / final.length);

  return (
    <div className="slide stat">
      <Ribbon index={index} />
      <h2 className="heading">{slide.kicker}</h2>
      <div className="stat-value">
        <div key={phase} ref={number} className="stat-number" style={{ "--size": size } as CSSProperties}>
          {phase === "setup" ? "?" : phase === "done" ? final : format(0)}
        </div>
        <div className="stat-unit">{slide.unit}</div>
      </div>
      <div className="stat-end">
        {phase === "done" && (
          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }}>
            {slide.image && <img src={mediaUrl(slide.image)} alt="" draggable={false} />}
            <p className="caption">{slide.caption}</p>
          </motion.div>
        )}
      </div>
    </div>
  );
}
