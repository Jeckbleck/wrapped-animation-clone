import { motion, useReducedMotion } from "motion/react";

export const PATHS = [
  "M-10 96 C30 78 96 116 82 84 C68 54 14 78 26 50 C36 28 78 44 104 24",
  "M112 120 C70 128 10 116 34 88 S108 84 72 54 S-6 60 -12 30",
  "M-12 40 C24 24 74 34 58 62 S4 92 42 108 S96 96 112 132",
];

/** Party streamer that unrolls behind the text. */
export function Ribbon({ index }: { index: number }) {
  const still = useReducedMotion();
  return (
    <svg className="ribbon" viewBox="0 0 90 160" aria-hidden>
      <motion.path
        d={PATHS[index % PATHS.length]}
        initial={{ pathLength: still ? 1 : 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 1.4, ease: "easeInOut" }}
      />
    </svg>
  );
}
