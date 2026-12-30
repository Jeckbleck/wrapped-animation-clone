type Props = { count: number; index: number; done: boolean; overMedia: boolean; onJump: (index: number) => void };

/** One bar per slide. Pointing at one shows its number, clicking it goes there. */
export function ProgressBar({ count, index, done, overMedia, onJump }: Props) {
  return (
    <div className={overMedia ? "progress over-media" : "progress"} aria-hidden>
      {Array.from({ length: count }, (_, i) => (
        <i
          key={i}
          className={i < index || (i === index && done) ? "filled" : i === index ? "current" : ""}
          data-number={i + 1}
          onClick={(event) => {
            event.stopPropagation(); // Or the stage would also go to the next or previous slide.
            onJump(i);
          }}
        />
      ))}
    </div>
  );
}
