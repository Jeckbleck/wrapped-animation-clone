import type { Slide } from "../content/schema.ts";
import type { EngineEvent, Phase } from "../engine/state.ts";
import { IntroSlide } from "./IntroSlide.tsx";
import { MemorySlide } from "./MemorySlide.tsx";
import { StatSlide } from "./StatSlide.tsx";

type Props = {
  slide: Slide;
  index: number;
  phase: Phase;
  muted: boolean;
  send: (type: EngineEvent["type"]) => void;
};

export function SlideView({ slide, index, phase, muted, send }: Props) {
  switch (slide.type) {
    case "intro":
      return <IntroSlide slide={slide} onStart={() => send("next")} />;
    case "stat":
      return <StatSlide slide={slide} index={index} phase={phase} onFinish={() => send("finish")} />;
    case "memory":
      return <MemorySlide slide={slide} muted={muted} />;
    default:
      // guess, break, race, scratch and summary arrive in M2 and M3.
      return <div className="slide unbuilt heading">{slide.type}</div>;
  }
}
