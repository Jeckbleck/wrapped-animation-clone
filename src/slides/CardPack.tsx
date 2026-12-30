import { motion } from "motion/react";
import { useState, type ReactNode } from "react";
import foilBody from "../assets/foil-body.webp";
import foilTop from "../assets/foil-top.webp";
import type { SlideOf } from "../content/schema.ts";
import { PACK_IN_MS } from "../engine/state.ts";
import { longestWord } from "./text.ts";

/** The top strip comes off whole: it rips open from the left, hinged at its right end, then flies away. */
const TORN = { x: ["0%", "0%", "45%"], y: ["0%", "0%", "-450%"], rotate: [0, 13, 38], opacity: [1, 1, 0] };
const TEAR = { duration: 0.9, times: [0, 0.6, 1], ease: ["easeInOut", "easeIn"] as ["easeInOut", "easeIn"] };
const DROP = { delay: 0.75, duration: 0.95, ease: [0.5, 0, 0.3, 1] as const };
/** Two full turns on the way in from the right. */
const SPIN_IN = {
  initial: { x: "125cqw", rotateY: 720, transformPerspective: 1400 },
  animate: { x: "0cqw", rotateY: 0, transformPerspective: 1400 },
  transition: { delay: 0.2, duration: PACK_IN_MS / 1000 - 0.2, ease: [0.2, 0.6, 0.3, 1] as const },
};
/** Sits a little higher while sealed, to leave room for the hint below. */
const SEALED_Y = "-4%";

// The foil is a picture, not CSS gradients, which freeze the show the first time they are drawn. Loaded ahead of time.
for (const src of [foilTop, foilBody]) new Image().src = src;

type Props = { slide: SlideOf<"cards">; open: boolean; onOpen: () => void; children: ReactNode };

/** A sealed foil pack around the deck, which spins in from the right. When it opens, the top tears off, the pack drops and the cards are left. */
export function CardPack({ slide: { brand, title, packLabel, hint, entries }, open, onOpen, children }: Props) {
  const drop = { initial: false, animate: { y: open ? "150%" : SEALED_Y }, transition: DROP } as const;
  const [landed, setLanded] = useState(false);
  return (
    <>
      <motion.div className={landed ? "pack-spin landed" : "pack-spin"} {...SPIN_IN} onAnimationComplete={() => setLanded(true)}>
        {!landed && (
          <div className="pack-back">
            <div className="pack" style={{ transform: `translateY(${SEALED_Y})` }}>
              <div className="pack-body" style={{ backgroundImage: `url(${foilBody})` }}>
                <p className="pack-brand">{brand}</p>
              </div>
              <div className="pack-top" style={{ backgroundImage: `url(${foilTop})` }} />
            </div>
          </div>
        )}
        <div className="pack-face">
          <motion.div className="pack pack-inside" {...drop} />
          <motion.div className="pack-deck" initial={false} animate={{ y: open ? "0%" : SEALED_Y }} transition={DROP}>
            {/* Only ever moves. Growing the cards would redraw all eight and freeze the opening. */}
            {children}
          </motion.div>
          <motion.div className={open ? "pack pack-front open" : "pack pack-front"} {...drop} onPanEnd={open ? undefined : onOpen}>
            <div className="pack-body" style={{ backgroundImage: `url(${foilBody})` }}>
              <h2 className="heading" style={{ fontSize: `${Math.min(27, 172 / longestWord(title))}cqw` }}>{title}</h2>
              <p className="pack-brand">{brand}</p>
              <p className="pack-label">
                <span>{packLabel}</span>
                <span>#1-{entries.length}</span>
              </p>
            </div>
            <motion.div
              className="pack-top"
              style={{ backgroundImage: `url(${foilTop})` }}
              initial={false}
              animate={open ? TORN : { x: "0%", y: "0%", rotate: 0, opacity: 1 }}
              transition={TEAR}
              aria-hidden
            />
          </motion.div>
        </div>
      </motion.div>
      {hint && (
        <motion.p className="pack-hint" initial={{ opacity: 0 }} animate={{ opacity: landed && !open ? 1 : 0 }} transition={{ duration: 0.2 }}>
          {hint}
        </motion.p>
      )}
    </>
  );
}
