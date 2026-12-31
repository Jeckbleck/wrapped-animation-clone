import { motion } from "motion/react";
import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { useSound } from "../audio/useSound.ts";
import { CARD_FLIP, PAPER_TEAR } from "../audio/volumes.ts";
import { mediaUrl } from "../content/media.ts";
import type { SlideOf } from "../content/schema.ts";
import { CARDS_STEPS } from "../engine/state.ts";
import { CardPack } from "./CardPack.tsx";
import { packCircles, type Circle } from "./circles.ts";
import { finishOf, glitter, ring } from "./finishes.ts";
import { Swipeable } from "./Swipeable.tsx";
import { longestWord } from "./text.ts";

type Entry = SlideOf<"cards">["entries"][number];
type Props = { slide: SlideOf<"cards">; step: number; onNext: () => void };

const colour = (rank: number, { finish }: Entry) => ({ "--card": finishOf(rank, finish).colour, "--tint": finishOf(rank, finish).tint }) as CSSProperties;

/** A sealed pack opens to a neat deck, last place on top. Slide each card away, then see everyone ranked. */
export function CardsSlide({ slide, step, onNext }: Props) {
  // The first step opens the pack. Every one after it slides a card away.
  useSound(slide.cardSound, step - 1, CARD_FLIP);
  useSound(slide.tearSound, Math.min(step, 1), PAPER_TEAR);
  if (step === CARDS_STEPS) return <Ranking slide={slide} />;
  const open = step > 0;
  // Above every card while the pack is sealed, so none can be dragged yet.
  const topRank = CARDS_STEPS - step;
  return (
    <div className="slide cards">
      <div className="cards-count">
        {open && (
          <motion.b
            key={topRank}
            initial={{ opacity: 0, scale: 1.6 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: "spring", bounce: 0.4, duration: 0.5, delay: step === 1 ? 1.4 : 0 }}
          >
            #{topRank}
          </motion.b>
        )}
      </div>
      <div className="cards-area">
        <CardPack slide={slide} open={open} onOpen={onNext}>
        {slide.entries.map((entry, i) => {
          const rank = i + 1;
          // Squared up inside the pack, then fanned out to the right once the pack has dropped away.
          const depth = open ? Math.max(0, topRank - rank) : 0;
          return (
            <Swipeable
              key={rank}
              rank={rank}
              topRank={topRank}
              className="deck-card"
              style={{ ...colour(rank, entry), "--depth": depth, "--rank": rank, transitionDelay: step === 1 ? "1.3s" : "0s" } as CSSProperties}
              onNext={onNext}
            >
              <CharacterCard entry={entry} brand={slide.brand} picture={finishOf(rank, entry.finish).picture} />
            </Swipeable>
          );
        })}
        </CardPack>
      </div>
    </div>
  );
}

/** Shrinks long text to stay on one line. `room` is the width it has, in card units. */
const fit = (text: string, largest: number, room: number) =>
  ({ fontSize: `${Math.min(largest, room / (Math.max(1, text.length) * 0.5))}cqw` });

function CharacterCard({ entry: { name, photo, tag, number, fields }, brand, picture }: { entry: Entry; brand: string; picture: string }) {
  return (
    <article className="character" style={{ backgroundImage: `url(${picture})` }}>
      <div className="character-main">
        <img className="character-glitter" src={glitter} alt="" draggable={false} />
        <div className="character-photo">
          <Portrait name={name} photo={photo} />
          <img src={ring} alt="" draggable={false} />
        </div>
        <h3 style={fit(name, 20, 72)}>{name}</h3>
        <dl>
          {fields.map(({ label, value, note }, i) => (
            <div key={i}>
              <dt style={fit(label, 5.4, 34)}>{label}</dt>
              <dd style={fit(value, 11, 34)}>{value}</dd>
              {note && <dd className="character-note">{note}</dd>}
            </div>
          ))}
        </dl>
      </div>
      <div className="character-strip">
        <b>{brand}</b>
        <span>{tag}</span>
        <i>{number}</i>
      </div>
    </article>
  );
}

/** Long words shrink a name in the ranking instead of breaking in the middle. */
const fitWords = (name: string) => ({ fontSize: `min(1em, ${76 / longestWord(name)}cqw)` });

function Portrait({ name, photo }: { name: string; photo?: string }) {
  return (
    <div className="portrait">
      {photo ? <img src={mediaUrl(photo)} alt={name} draggable={false} /> : <b>{[...name][0]}</b>}
    </div>
  );
}

function Ranking({ slide }: { slide: SlideOf<"cards"> }) {
  const area = useRef<HTMLDivElement>(null);
  const [circles, setCircles] = useState<Circle[]>([]);
  useLayoutEffect(() => {
    const { offsetWidth, offsetHeight } = area.current!;
    setCircles(packCircles(slide.entries.length, offsetWidth / offsetHeight));
  }, [slide]);

  const delay = (i: number) => 0.2 + (slide.entries.length - 1 - i) * 0.1;
  return (
    <div className="slide cards ranking">
      <h2 className="heading">{slide.rankingTitle ?? slide.title}</h2>
      <div ref={area} className="cards-area">
        {circles.map(({ x, y, radius }, i) => (
          <motion.div
            key={i}
            className="ranking-face"
            style={{ ...(colour(i + 1, slide.entries[i]) as object), left: `${x * 100}%`, top: `${y * 100}%`, height: `${radius * 200}%`, x: "-50%", y: "-50%" }}
            initial={{ opacity: 0, scale: 0.4 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: "spring", bounce: 0.35, duration: 0.6, delay: delay(i) }}
          >
            <i className="glow" />
            <Portrait {...slide.entries[i]} />
          </motion.div>
        ))}
      </div>
      <ol className="stack-list">
        {slide.entries.map(({ name }, i) => (
          <motion.li key={i} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: delay(i) }}>
            <b>{i + 1}</b>
            <span style={fitWords(name)}>{name}</span>
          </motion.li>
        ))}
      </ol>
    </div>
  );
}
