import type { TitleLook } from "../backdrop/look.ts";
import { TITLE } from "../backdrop/look.ts";

let context: CanvasRenderingContext2D | null | undefined;

export const titleFont = ({ weight = TITLE.weight }: TitleLook) => `${weight} 100px "Sofia Extra"`;

/** Width of a title at letter size 1. Letters stand slightly closer together than the font's own, plus whatever the slide adds. */
export function measureTitle(text: string, look: TitleLook): number {
  const shown = look.caps ? text.toLocaleUpperCase("bg") : text;
  const between = text.length * ((look.letters ?? TITLE.letters) / 100 - 0.01);
  context ??= document.createElement("canvas").getContext("2d");
  if (!context) return shown.length * 0.47 + between;
  context.font = titleFont(look);
  return context.measureText(shown).width / 100 + between;
}
