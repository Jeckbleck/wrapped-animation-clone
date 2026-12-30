import { useLayoutEffect, useRef } from "react";
import type { Shape, Transition } from "./look.ts";
import { Painter, type Scene } from "./Painter.ts";

type Props = {
  scene: Scene;
  /** Changes every time a slide is entered. */
  visit: number;
  transition: Transition;
  still: boolean;
  shapes: Shape[];
  onFail: () => void;
};

/** The one canvas behind all slides. */
export function BackdropCanvas({ scene, visit, transition, still, shapes, onFail }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const painter = useRef<Painter>(undefined);
  const shown = useRef(visit);
  const latest = useRef({ scene, onFail });
  latest.current = { scene, onFail };

  useLayoutEffect(() => {
    const fail = (error: unknown) => {
      console.error("The backdrops are off:", error);
      latest.current.onFail();
    };
    try {
      painter.current = new Painter(canvas.current!, latest.current.scene, still, fail);
    } catch (error) {
      fail(error);
    }
    return () => {
      painter.current?.dispose();
      painter.current = undefined;
    };
  }, [still]);

  const wanted = shapes.join();
  useLayoutEffect(() => painter.current?.prepare(shapes), [wanted, still]);

  const key = JSON.stringify(scene);
  useLayoutEffect(() => {
    if (shown.current === visit) painter.current?.adjust(scene);
    else painter.current?.go(scene, transition);
    shown.current = visit;
  }, [visit, key]);

  return <canvas ref={canvas} className="backdrop" aria-hidden />;
}
