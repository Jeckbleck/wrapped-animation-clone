import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { useCallback, useEffect, useReducer, useState, type MouseEvent } from "react";
import type { Story } from "../content/schema.ts";
import { SlideView } from "../slides/SlideView.tsx";
import { ProgressBar } from "./ProgressBar.tsx";
import { GAMES, initialState, reducer, type EngineEvent, type EngineState } from "./state.ts";
import { useIdleCursor } from "./useIdleCursor.ts";
import { usePreload } from "./usePreload.ts";

export function StoryPlayer({ story }: { story: Story }) {
  const [kinds] = useState(() => story.slides.map((slide) => slide.type));
  const [state, dispatch] = useReducer(
    (current: EngineState, event: EngineEvent) => reducer(current, event, kinds),
    kinds,
    initialState,
  );
  const [muted, setMuted] = useState(false);
  const idle = useIdleCursor();
  usePreload(story, state.index);

  const send = useCallback(
    (type: EngineEvent["type"]) => dispatch({ type, now: performance.now() }),
    [],
  );

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.altKey || event.metaKey) return;
      // Space belongs to videos. Without this it would also press a focused button.
      if (event.code === "Space") return event.preventDefault();
      // Holding a key down must not race through the story.
      if (event.repeat) return;

      if (event.key === "ArrowRight" || event.key === "PageDown") send(event.shiftKey ? "skip" : "next");
      else if (event.key === "ArrowLeft" || event.key === "PageUp") send("back");
      else if (event.code === "KeyM") setMuted((value) => !value);
      else if (event.code === "KeyF") toggleFullScreen();
      else return;
      event.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [send]);

  const slide = story.slides[state.index];

  const onStageClick = (event: MouseEvent<HTMLDivElement>) => {
    if (GAMES.includes(slide.type)) return;
    const { left, width } = event.currentTarget.getBoundingClientRect();
    send(event.clientX < left + width / 3 ? "back" : "next");
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className={idle ? "room idle" : "room"} data-theme={slide.theme}>
        <div className="stage" onClick={onStageClick}>
          <AnimatePresence initial={false}>
            <motion.div
              key={state.visit}
              className="slide"
              data-theme={slide.theme}
              initial={{ opacity: 0, scale: 1.06 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.35, ease: "easeOut" }}
            >
              <SlideView slide={slide} index={state.index} phase={state.phase} muted={muted} send={send} />
            </motion.div>
          </AnimatePresence>
          <ProgressBar count={story.slides.length} index={state.index} done={state.phase === "done"} overMedia={slide.type === "memory"} />
        </div>
      </div>
    </MotionConfig>
  );
}

function toggleFullScreen() {
  const change = document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen();
  change.catch(() => {}); // Refused by the browser: stay as we are.
}
