import type { Slide } from "../content/schema.ts";
import type { EngineEvent, Phase } from "../engine/state.ts";
import { BasicSlide } from "./BasicSlide.tsx";
import { IntroSlide } from "./IntroSlide.tsx";
import { MemorySlide } from "./MemorySlide.tsx";
import { StackSlide } from "./StackSlide.tsx";
import { StatSlide } from "./StatSlide.tsx";
import { Top5Slide } from "./Top5Slide.tsx";
import { VideoSlide } from "./VideoSlide.tsx";
import { VsSlide } from "./VsSlide.tsx";

type Props = {
  slide: Slide;
  index: number;
  phase: Phase;
  step: number;
  send: (type: EngineEvent["type"]) => void;
};

export function SlideView({ slide, index, phase, step, send }: Props) {
  switch (slide.type) {
    case "intro":
      return <IntroSlide slide={slide} />;
    case "stat":
      return <StatSlide slide={slide} index={index} phase={phase} onFinish={() => send("finish")} />;
    case "memory":
      return <MemorySlide slide={slide} />;
    case "basic":
      return <BasicSlide slide={slide} index={index} />;
    case "video":
      return <VideoSlide slide={slide} onEnded={() => send("ended")} />;
    case "top5":
      return slide.layout === "stack" ? (
        <StackSlide slide={slide} index={index} step={step} onNext={() => send("next")} />
      ) : (
        <Top5Slide slide={slide} index={index} step={step} />
      );
    case "vs":
      return <VsSlide slide={slide} phase={phase} onFinish={() => send("finish")} />;
    default:
      // guess, break, race, scratch and summary are not built. The story does not use them yet.
      return <div className="slide unbuilt heading">{slide.type}</div>;
  }
}
