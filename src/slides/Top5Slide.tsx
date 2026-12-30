import { motion } from "motion/react";
import type { SlideOf } from "../content/schema.ts";
import { TOP5_STEPS } from "../engine/state.ts";
import { MatchText } from "./MatchText.tsx";
import { FramedMedia } from "./Media.tsx";
import { Ribbon } from "./Ribbon.tsx";

type Props = { slide: SlideOf<"top5">; index: number; step: number };

/** Names to bet on, then one press per place from five to one, then the full list. */
export function Top5Slide({ slide, index, step }: Props) {
  if (step > 0 && step < TOP5_STEPS) return <Place key={step} slide={slide} index={index} rank={TOP5_STEPS - step} />;

  const finished = step === TOP5_STEPS;
  const ranked = slide.entries.map((entry, i) => ({ label: entry.label, rank: i + 1 }));
  // Alphabetical before the reveal, so the order gives nothing away.
  const rows = finished ? ranked : [...ranked].sort((a, b) => a.label.localeCompare(b.label));
  return (
    <div className="slide top5">
      <Ribbon index={index} />
      <h2 className="heading">{slide.title}</h2>
      <ol className="top5-list">
        {rows.map(({ label, rank }, i) => (
          <motion.li
            key={`${finished}-${rank}`}
            className={finished && rank === 1 ? "first" : ""}
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.08 }}
          >
            <b>{finished ? rank : "?"}</b>
            <span>{label}</span>
          </motion.li>
        ))}
      </ol>
    </div>
  );
}

/** One entry filling the slide, with its place. */
export function Place({ slide, index, rank, onEnded }: { slide: SlideOf<"top5">; index: number; rank: number; onEnded?: () => void }) {
  const { label, media, alt, hasSound } = slide.entries[rank - 1];
  return (
    <motion.div
      className={media ? "slide place over-photo" : "slide place"}
      initial={{ opacity: 0, scale: 1.06 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
    >
      {media ? <FramedMedia src={media} alt={alt} hasSound={hasSound} onEnded={onEnded} /> : <Ribbon index={index + rank} />}
      {media && <MatchText src={media} />}
      <div className="place-text">
        <motion.b initial={{ scale: 2.2 }} animate={{ scale: 1 }} transition={{ type: "spring", bounce: 0.45, duration: 0.6 }}>
          {rank}
        </motion.b>
        <p className="heading">{label}</p>
      </div>
    </motion.div>
  );
}
