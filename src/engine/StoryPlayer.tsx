import { AnimatePresence, MotionConfig, motion, useReducedMotion, type MotionStyle } from "motion/react";
import { lazy, Suspense, useCallback, useEffect, useMemo, useReducer, useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent } from "react";
import { songFor } from "../audio/songs.ts";
import { useMusic } from "../audio/useMusic.ts";
import { BackdropCanvas } from "../backdrop/BackdropCanvas.tsx";
import { backdropOf, coloursOf, FLAT, isCovered, PALETTES, SHAPE_NAMES, timing, titleStyle, transitionOf, type Looks, type TitleLook } from "../backdrop/look.ts";
import { mediaUrl } from "../content/media.ts";
import type { Slide, Story } from "../content/schema.ts";
import { SlideView } from "../slides/SlideView.tsx";
import { Arriving } from "./Arriving.tsx";
import { PlaybackContext } from "./playback.ts";
import { ProgressBar } from "./ProgressBar.tsx";
import { doorIsOpen, GAMES, TOP5_STEPS, initialState, kindOf, reducer, type EngineEvent, type EngineState } from "./state.ts";
import { TitleLookContext } from "./titleLook.ts";
import { useIdleCursor } from "./useIdleCursor.ts";
import { usePreload } from "./usePreload.ts";

/** The edit menu is left out of the finished build. */
const EditMenu = import.meta.env.DEV ? lazy(() => import("../editor/EditMenu.tsx")) : null;
const NO_LOOKS: Looks = {};
const NO_TITLE_LOOK: TitleLook = {};

/** Further than a hand shakes while clicking. */
const DRAG_PX = 12;

export function StoryPlayer({ story, looks: savedLooks }: { story: Story; looks: Looks }) {
  const [saved, setSaved] = useState(savedLooks);
  const [chosenLooks, setLooks] = useState(savedLooks);
  const [editing, setEditing] = useState(false);
  /** Without graphics the show goes on with flat colours. */
  const [broken, setBroken] = useState(false);
  const looks = broken ? NO_LOOKS : chosenLooks;
  const still = useReducedMotion() ?? false;
  const transitions = story.slides.map((slide) => (still ? "plain" : transitionOf(looks, slide)));
  const leads = transitions.map((transition) => timing(transition).arrive);
  const [kinds] = useState(() => story.slides.map(kindOf));
  const [state, dispatch] = useReducer(
    (current: EngineState, event: EngineEvent) => reducer(current, event, kinds, leads),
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
  useMusic(song.src ? mediaUrl(song.src) : null, song.held, videoSound, muted, song.moment);

  const send = useCallback(
    (type: EngineEvent["type"], to?: number) => dispatch({ type, to, now: performance.now() }),
    [],
  );

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      // The edit menu's sliders and colours use the keyboard themselves.
      if (event.target instanceof HTMLInputElement) return;
      if (event.ctrlKey || event.altKey || event.metaKey) return;
      // Space belongs to videos. Without this it would also press a focused button.
      if (event.code === "Space") return event.preventDefault();
      // Holding a key down must not race through the story.
      if (event.repeat) return;

      if (event.key === "ArrowRight" || event.key === "PageDown") send(event.shiftKey ? "skip" : "next");
      else if (event.key === "ArrowLeft" || event.key === "PageUp") send("back");
      else if (event.code === "KeyM") setMuted((value) => !value);
      else if (event.code === "KeyF") toggleFullScreen();
      else if (EditMenu && event.code === "KeyE") setEditing((value) => !value);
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
    // The doors take their own clicks. Anywhere on an open video shuts it.
    if (slide.type === "calendar") return void (doorIsOpen(state.step) && send("next"));
    if (slide.type === "intro") return send("next");
    const { left, width } = event.currentTarget.getBoundingClientRect();
    send(event.clientX < left + width / 3 ? "back" : "next");
  };

  const backdrop = backdropOf(looks, slide);
  const titleLook = looks[slide.id]?.title ?? NO_TITLE_LOOK;
  // Only going forward plays the chosen transition. Everything else is a quick, plain fade.
  const transition = state.lead > 0 ? transitions[state.index] : "plain";
  const { leave: clears, arrive } = timing(transition);
  const plain = transition === "plain";
  // Over a backdrop, a plain change only swaps the text. The old one goes first, so they are never read together.
  const swaps = plain && !!backdrop;
  const leave = swaps ? 0.18 : clears;
  // The "ink" colours are made for dark backgrounds.
  const theme = backdrop ? "ink" : slide.theme;
  const glow = backdrop && ({ "--bg": PALETTES[backdrop.theme][1] } as CSSProperties);
  const scene = { backdrop, theme: slide.theme, flat: isCovered(slide) ? "#000000" : FLAT[slide.theme] };
  const shapes = useMemo(
    () => (editing ? SHAPE_NAMES : [...new Set(story.slides.flatMap((s) => backdropOf(looks, s)?.shape ?? []))]),
    [editing, looks, story],
  );
  const drawn = !broken && (editing || Object.keys(looks).length > 0);

  return (
    <MotionConfig reducedMotion="user">
      <div className={`room${idle && !editing ? " idle" : ""}${editing ? " editing" : ""}`} data-theme={theme} style={glow}>
        <div className="stage" onPointerDown={onPressStart} onPointerMove={onPressMove} onClick={onStageClick}>
          {drawn && (
            <BackdropCanvas scene={scene} visit={state.visit} transition={transition} still={still} shapes={shapes} onFail={() => setBroken(true)} />
          )}
          <AnimatePresence initial={false} custom={leave}>
            <motion.div
              key={state.visit}
              className={backdrop ? `slide on-backdrop${backdrop.calm < 60 ? " busy" : ""}` : "slide"}
              data-theme={theme}
              data-light={backdrop?.theme ?? theme}
              data-own-text={looks[slide.id]?.text ? "" : undefined}
              style={{ ...coloursOf(looks[slide.id] ?? {}, !!backdrop || isCovered(slide) || theme === "ink"), ...titleStyle(titleLook) } as MotionStyle}
              variants={{ gone: (seconds: number) => ({ opacity: 0, transition: { duration: seconds, ease: "easeOut" } }) }}
              custom={leave}
              initial={{ opacity: 0, scale: plain && !swaps ? 1.06 : 1 }}
              animate={{ opacity: 1, scale: 1 }}
              exit="gone"
              transition={{ duration: swaps ? 0.3 : plain ? leave : 0.45, delay: swaps ? 0.12 : arrive, ease: "easeOut" }}
            >
              <PlaybackContext value={playback}>
                <TitleLookContext value={titleLook}>
                <Arriving after={arrive}>
                  <SlideView slide={slide} index={state.index} phase={state.phase} step={state.step} send={send} onChoose={setChosen} />
                </Arriving>
                </TitleLookContext>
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
      {EditMenu && editing && (
        <Suspense>
          <EditMenu slides={story.slides} index={state.index} looks={chosenLooks} saved={saved} onChange={setLooks} onSaved={setSaved} />
          {broken && <p className="edit-broken">Backdrops need WebGL 2, which is off in this browser.</p>}
        </Suspense>
      )}
    </MotionConfig>
  );
}

/** Whether a photo or video is behind the progress bars. */
function isOverMedia(slide: Slide, step: number): boolean {
  if (kindOf(slide) === "grid") return true;
  if (kindOf(slide) === "top5" && slide.type === "top5") return step > 0 && step < TOP5_STEPS && !!slide.entries[TOP5_STEPS - step - 1].media;
  return slide.type === "memory" || slide.type === "video" || slide.type === "calendar";
}

function toggleFullScreen() {
  const change = document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen();
  change.catch(() => {}); // Refused by the browser: stay as we are.
}
