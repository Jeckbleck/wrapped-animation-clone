import type { SlideOf } from "../content/schema.ts";
import { Ribbon } from "./Ribbon.tsx";

export function IntroSlide({ slide, onStart }: { slide: SlideOf<"intro">; onStart: () => void }) {
  return (
    <div className="slide intro">
      <Ribbon index={0} />
      <h1 className="heading">{slide.title}</h1>
      <p className="caption">{slide.subtitle}</p>
      <button
        className="button"
        onClick={(event) => {
          event.stopPropagation(); // The stage would count the same click again.
          onStart();
        }}
      >
        {slide.startLabel}
      </button>
    </div>
  );
}
