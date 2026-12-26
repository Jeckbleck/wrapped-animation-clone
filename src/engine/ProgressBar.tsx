type Props = { count: number; index: number; done: boolean; overMedia: boolean };

export function ProgressBar({ count, index, done, overMedia }: Props) {
  return (
    <div className={overMedia ? "progress over-media" : "progress"} aria-hidden>
      {Array.from({ length: count }, (_, i) => (
        <i key={i} className={i < index || (i === index && done) ? "filled" : i === index ? "current" : ""} />
      ))}
    </div>
  );
}
