import { animate, motion, useMotionValue, useTransform, type PanInfo } from "motion/react";
import { useEffect, useLayoutEffect, useRef, type CSSProperties, type ReactNode } from "react";

/** Seconds an item takes to fly in from the right. */
const ENTER = 0.75;
/** Slid away past this share of the slide's width, or with a quick flick. */
const FAR_ENOUGH = 0.2;
const FLICK = 500;

type Props = {
  /** First place is 1 and lies at the bottom. */
  rank: number;
  /** The rank now on top. Anything ranked lower has been slid away. */
  topRank: number;
  tilt?: number;
  /** Seconds to wait before flying in from the right. Without it, the item is there from the start. */
  enterAfter?: number;
  className: string;
  style?: CSSProperties;
  onNext: () => void;
  children: ReactNode;
};

/** One item of a stack. The top one can be dragged left or right, and flies off when the step moves on. */
export function Swipeable({ rank, topRank, tilt = 0, enterAfter, className, style, onNext, children }: Props) {
  const item = useRef<HTMLDivElement>(null);
  const direction = useRef(1);
  const x = useMotionValue(enterAfter === undefined ? 0 : window.innerWidth * 2);
  const rotate = useTransform(x, (value) => tilt + value / 40);
  const gone = rank > topRank;
  const onTop = rank === topRank;
  const stageWidth = () => item.current!.closest<HTMLElement>(".stage")!.offsetWidth;

  useLayoutEffect(() => {
    if (enterAfter === undefined) return;
    const enter = animate(x, [stageWidth() * 1.4, 0], { duration: ENTER, delay: enterAfter, ease: [0.16, 0.8, 0.3, 1] });
    return () => enter.stop();
  }, [enterAfter, x]);

  useEffect(() => {
    if (!gone) return;
    const leave = animate(x, direction.current * stageWidth() * 1.5, { duration: 0.45, ease: "easeIn" });
    return () => leave.stop();
  }, [gone, x]);

  const onDragEnd = (_: unknown, { offset, velocity }: PanInfo) => {
    // Springs back unless the slide accepts the step, which then sends the item away instead.
    animate(x, 0, { type: "spring", bounce: 0.3, duration: 0.5 });
    if (Math.abs(offset.x) < stageWidth() * FAR_ENOUGH && Math.abs(velocity.x) < FLICK) return;
    direction.current = Math.sign(offset.x) || 1;
    onNext();
  };

  return (
    <motion.div
      ref={item}
      className={`swipeable ${className}${onTop ? " on-top" : ""}`}
      style={{ ...(style as object), x, rotate, zIndex: rank }}
      drag={onTop ? "x" : false}
      dragMomentum={false}
      onDragEnd={onDragEnd}
    >
      {children}
    </motion.div>
  );
}
