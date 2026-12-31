import type { Slide } from "../content/schema.ts";
import type { EngineEvent, Phase } from "../engine/state.ts";
import { BarsSlide } from "./BarsSlide.tsx";
import { BasicSlide } from "./BasicSlide.tsx";
import { CalendarSlide } from "./CalendarSlide.tsx";
import { CardsSlide } from "./CardsSlide.tsx";
import { GridSlide } from "./GridSlide.tsx";
import { IntroSlide } from "./IntroSlide.tsx";
import { MemorySlide } from "./MemorySlide.tsx";
import { StackSlide } from "./StackSlide.tsx";
import { StatSlide } from "./StatSlide.tsx";
import { Top5Slide } from "./Top5Slide.tsx";
import { VideoSlide } from "./VideoSlide.tsx";
import { VoteSlide } from "./VoteSlide.tsx";
import { VsSlide } from "./VsSlide.tsx";
import { WordleSlide } from "./WordleSlide.tsx";

type Props = {
  slide: Slide;
  index: number;
  phase: Phase;
  step: number;
  send: (type: EngineEvent["type"]) => void;
  onChoose: (song: string) => void;
};

export function SlideView({ slide, index, phase, step, send, onChoose }: Props) {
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
      if (slide.layout === "stack") return <StackSlide slide={slide} index={index} step={step} onNext={() => send("next")} onEnded={() => send("ended")} />;
      if (slide.layout === "wordle") return <WordleSlide slide={slide} step={step} />;
      if (slide.layout === "grid") return <GridSlide slide={slide} index={index} step={step} onEnded={() => send("ended")} onScattered={() => send("finish")} />;
      return <Top5Slide slide={slide} index={index} step={step} />;
    case "cards":
      return <CardsSlide slide={slide} step={step} onNext={() => send("next")} />;
    case "calendar":
      return <CalendarSlide slide={slide} step={step} onNext={() => send("next")} onLast={() => send("finish")} onEnded={() => send("ended")} />;
    case "bars":
      return <BarsSlide slide={slide} phase={phase} onFinish={() => send("finish")} />;
    case "vote":
      return (
        <VoteSlide
          slide={slide}
          onChoose={(song) => {
            onChoose(song);
            send("reveal");
          }}
          onFinish={() => send("finish")}
        />
      );
    case "vs":
      return <VsSlide slide={slide} phase={phase} onFinish={() => send("finish")} />;
    default:
      // guess, break, race, scratch and summary are not built. The story does not use them yet.
      return <div className="slide unbuilt heading">{slide.type}</div>;
  }
}
