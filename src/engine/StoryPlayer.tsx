import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { useCallback, useEffect, useMemo, useReducer, useRef, useState, type MouseEvent, type PointerEvent } from "react";
import { songFor } from "../audio/songs.ts";
import { useMusic } from "../audio/useMusic.ts";
import { mediaUrl } from "../content/media.ts";
import type { Slide, Story } from "../content/schema.ts";
import { SlideView } from "../slides/SlideView.tsx";
import { PlaybackContext } from "./playback.ts";
import { ProgressBar } from "./ProgressBar.tsx";
import { GAMES, TOP5_STEPS, initialState, kindOf, reducer, type EngineEvent, type EngineState } from "./state.ts";
import { useIdleCursor } from "./useIdleCursor.ts";
import { usePreload } from "./usePreload.ts";

/** Further than a hand shakes while clicking. */
const DRAG_PX = 12;

export function StoryPlayer({ story }: { story: Story }) {
  const [kinds] = useState(() => story.slides.map(kindOf));
  const [state, dispatch] = useReducer(
    (current: EngineState, event: EngineEvent) => reducer(current, event, kinds),
    kinds,
    initialState,
  );
  const [muted, setMuted] = useState(false);
  /** The song the room voted for. */
  const [chosen, setChosen] = useState<string | null>(null);
  const [videoSound, setVideoSound] = useState(false);
  const playback = useMemo(() => ({ muted, onVideoSound: setVideoSound }), [muted]);
  const slide = story.slides[state.index];
  const idle = useIdleCursor();
  usePreload(story, state.index);
  const song = songFor(story.slides, state, chosen);
  useMusic(song.src ? mediaUrl(song.src) : null, song.held, videoSound, muted);

  const send = useCallback(
    (type: EngineEvent["type"], to?: number) => dispatch({ type, to, now: performance.now() }),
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

  // Letting go after a drag also counts as a click, and must not change slide.
  const press = useRef({ x: 0, y: 0, moved: false });
  const onPressStart = (event: PointerEvent) => {
    press.current = { x: event.clientX, y: event.clientY, moved: false };
  };
  const onPressMove = (event: PointerEvent) => {
    const { x, y } = press.current;
    if (event.buttons && Math.hypot(event.clientX - x, event.clientY - y) > DRAG_PX) press.current.moved = true;
  };

  const onStageClick = (event: MouseEvent<HTMLDivElement>) => {
    if (press.current.moved) return;
    if (GAMES.includes(slide.type)) return;
    if (slide.type === "intro") return send("next");
    const { left, width } = event.currentTarget.getBoundingClientRect();
    send(event.clientX < left + width / 3 ? "back" : "next");
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className={idle ? "room idle" : "room"} data-theme={slide.theme}>
        <div className="stage" onPointerDown={onPressStart} onPointerMove={onPressMove} onClick={onStageClick}>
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
              <PlaybackContext value={playback}>
                <SlideView slide={slide} index={state.index} phase={state.phase} step={state.step} send={send} onChoose={setChosen} />
              </PlaybackContext>
            </motion.div>
          </AnimatePresence>
          <ProgressBar
            count={story.slides.length}
            index={state.index}
            done={state.phase === "done"}
            overMedia={isOverMedia(slide, state.step)}
            onJump={(to) => send("jump", to)}
          />
        </div>
      </div>
    </MotionConfig>
  );
}

/** Whether a photo or video is behind the progress bars. */
function isOverMedia(slide: Slide, step: number): boolean {
  if (kindOf(slide) === "grid") return true;
  if (kindOf(slide) === "top5" && slide.type === "top5") return step > 0 && step < TOP5_STEPS && !!slide.entries[TOP5_STEPS - step - 1].media;
  return slide.type === "memory" || slide.type === "video";
}

function toggleFullScreen() {
  const change = document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen();
  change.catch(() => {}); // Refused by the browser: stay as we are.
}
