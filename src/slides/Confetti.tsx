import { useEffect, useRef, type RefObject } from "react";

const PIECES = 150;
/** Widths of the stage per second, squared for gravity. */
const GRAVITY = 1.5;
const SLOWEST_FALL = 0.32;

type Piece = { x: number; y: number; vx: number; vy: number; size: number; spin: number; turn: number; colour: string };

const between = (low: number, high: number) => low + Math.random() * (high - low);

type Props = { from: RefObject<HTMLElement | null>; colours: string[] };

/** Bursts out from the middle of `from`, then keeps raining down. */
export function Confetti({ from, colours }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const paint = canvas.getContext("2d");
    if (!paint || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // One unit is the width of the stage, so it looks the same at any size.
    const width = (canvas.width = canvas.clientWidth);
    canvas.height = canvas.clientHeight;
    const bottom = canvas.height / width;
    const source = from.current!.getBoundingClientRect();
    const stage = canvas.getBoundingClientRect();
    const middle = { x: (source.left + source.width / 2 - stage.left) / width, y: (source.top + source.height * 0.55 - stage.top) / width };
    const pieces = Array.from({ length: PIECES }, (_, i): Piece => {
      const angle = between(0, 2 * Math.PI);
      const speed = between(0.5, 1.7);
      return {
        x: middle.x, y: middle.y,
        vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 0.5,
        size: between(0.014, 0.03), spin: between(3, 9), turn: between(0, 6), colour: colours[i % colours.length],
      };
    });

    let frame = 0;
    let last: number | undefined;
    const draw = (now: number) => {
      const seconds = Math.min(0.05, (now - (last ?? now)) / 1000);
      last = now;
      paint.setTransform(1, 0, 0, 1, 0, 0);
      paint.clearRect(0, 0, canvas.width, canvas.height);
      for (const piece of pieces) {
        piece.vx *= 1 - 1.3 * seconds;
        piece.vy = Math.min(SLOWEST_FALL + piece.size * 4, piece.vy + GRAVITY * seconds);
        piece.x += (piece.vx + Math.sin(piece.turn) * 0.05) * seconds;
        piece.y += piece.vy * seconds;
        piece.turn += piece.spin * seconds;
        if (piece.y > bottom + 0.05) Object.assign(piece, { x: Math.random(), y: -between(0.05, 0.6), vx: 0 });
        const lean = piece.turn * 0.4;
        const size = piece.size * width;
        paint.setTransform(Math.cos(lean), Math.sin(lean), -Math.sin(lean), Math.cos(lean), piece.x * width, piece.y * width);
        // Turning over in the air makes it look thinner and thicker.
        paint.scale(1, Math.cos(piece.turn));
        paint.fillStyle = piece.colour;
        paint.fillRect(-size / 2, -size / 4, size, size / 2);
      }
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, []);

  return <canvas ref={ref} className="confetti" aria-hidden />;
}
