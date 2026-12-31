import { useEffect, useState } from "react";
import { TITLE } from "../backdrop/look.ts";
import { useTitleLook } from "../engine/titleLook.ts";
import { measureTitle, titleFont } from "./measure.ts";
import { posterLines } from "./poster.ts";

/** A title in one size, as large as its longest word and its space allow. Sizes are in hundredths of the stage's width. */
export function PosterTitle({ text, width, height }: { text: string; width: number; height: number }) {
  const look = useTitleLook();
  const font = titleFont(look);
  // Measured again if the font was not there yet.
  const [, setReady] = useState(document.fonts.check(font, text));
  useEffect(() => {
    let live = true;
    document.fonts.load(font, text).then(() => live && setReady(true), () => {});
    return () => {
      live = false;
    };
  }, [font, text]);
  const spacing = (look.lines ?? TITLE.lines) / 100;
  const { lines, size } = posterLines(text, width, height / spacing, (line) => measureTitle(line, look));
  return (
    // Made larger than fits, the lines may break again.
    <h2 className={`heading poster${(look.size ?? TITLE.size) > TITLE.size ? " loose" : ""}`} style={{ fontSize: `${size}cqw` }}>
      {lines.map((line, i) => <span key={i}>{line} </span>)}
    </h2>
  );
}
