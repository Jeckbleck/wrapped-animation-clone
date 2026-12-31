import { z } from "zod";
import type { Slide } from "../content/schema.ts";

/** The number is the shape's branch in scene.glsl. */
export const SHAPES = {
  discs: 4, frames: 5, zigzag: 6, prism: 7, blocks: 8, blades: 9, crescents: 10, swirl: 11, arches: 12,
  "light speed": 13, edges: 3, rings: 1, arcs: 2, terrain: 0,
} as const;
export type Shape = keyof typeof SHAPES;

/** Dark ground, rim, middle and bright core. */
export const PALETTES = {
  ink: ["#14131c", "#5a2fe0", "#ff6a4d", "#f8f3e6"],
  coral: ["#1f0d12", "#b3214a", "#ff6a4d", "#ffd23f"],
  violet: ["#150d33", "#7a22c9", "#ee4a8f", "#ffc79a"],
  lime: ["#10140a", "#4a2ad0", "#1fa583", "#d8f03c"],
} as const;
export type PaletteName = keyof typeof PALETTES;

/** Each slide theme's --bg in theme.css, so the canvas can match a slide without a backdrop. */
export const FLAT = { lime: "#d8f03c", coral: "#ff6a4d", violet: "#4a2ad0", ink: "#14131c" } as const;

/** Seconds from the press until the change is over. */
export const TRANSITIONS = {
  plain: 0.35, fade: 1.7, morph: 1.6, contour: 1.15, melt: 1.4, "light speed": 1.5,
} as const;
export type Transition = keyof typeof TRANSITIONS;

const names = <T extends string>(from: Record<T, unknown>) => Object.keys(from) as [T, ...T[]];
export const SHAPE_NAMES = names(SHAPES);
export const PALETTE_NAMES = names(PALETTES);
export const TRANSITION_NAMES = names(TRANSITIONS);

/** The light behind pictures, from 0 to 100. */
export const LIGHT = { strength: 100, size: 50, spread: 17 };
export type LightSetting = keyof typeof LIGHT;
export const DEFAULTS = { bands: 50, warp: 45, softness: 45, calm: 90, trail: 55, grain: 35 };
export type Setting = keyof typeof DEFAULTS;
/** Where a slider ends. Above 100, calm takes away more and more of the pattern itself. */
export const MOST: Record<Setting, number> = { bands: 100, warp: 100, softness: 100, calm: 200, trail: 100, grain: 100 };

/** How the title is set. Size, lines and small are percentages of the slide's own design, letters are hundredths of the letter size. */
export const TITLE = { size: 100, lines: 100, letters: 0, weight: 900, tilt: 0, x: 0, y: 0, small: 100 };
export type TitleSetting = keyof typeof TITLE;
/** Where each slider starts and ends. x and y are hundredths of the slide. */
export const TITLE_RANGE: Record<TitleSetting, [number, number]> = {
  size: [40, 200], lines: [70, 180], letters: [-6, 30], weight: [300, 1000], tilt: [-45, 45], x: [-50, 50], y: [-80, 80], small: [50, 200],
};
export const ALIGNMENTS = ["left", "center", "right"] as const;

const percent = z.number().min(0).max(100);
const backdropSchema = z.strictObject({
  shape: z.enum(SHAPE_NAMES),
  theme: z.enum(PALETTE_NAMES),
  bands: percent, warp: percent, softness: percent, calm: z.number().min(0).max(MOST.calm), trail: percent, grain: percent,
});
/** Names from before, so looks that were already saved keep working. */
const RENAMED: Record<string, Transition> = { phase: "morph", pulse: "plain" };
const colour = z.string().regex(/^#[0-9a-f]{6}$/i, "must be a colour such as #ff6a4d");
/** One slider used to set all three at once. Looks saved with it keep the light they had. */
function splitGlow(raw: unknown) {
  if (typeof raw !== "object" || raw === null || !("glow" in raw || "glowColour" in raw)) return raw;
  const { glow, glowColour, ...look } = raw as { glow?: number; glowColour?: string };
  const colour = glowColour === undefined ? {} : { colour: glowColour };
  if (glow === undefined) return { ...look, light: { ...LIGHT, ...colour } };
  return { ...look, light: { strength: Math.min(100, glow * 2), size: Math.round(20 + glow * 0.6), spread: Math.round(glow / 3), ...colour } };
}
const within = (name: TitleSetting) => z.number().min(TITLE_RANGE[name][0]).max(TITLE_RANGE[name][1]).optional();
const titleSchema = z.strictObject({
  size: within("size"), lines: within("lines"), letters: within("letters"), weight: within("weight"),
  tilt: within("tilt"), x: within("x"), y: within("y"),
  /** Size of the smaller text under the title. */
  small: within("small"),
  align: z.enum(ALIGNMENTS).optional(),
  italic: z.boolean().optional(),
  caps: z.boolean().optional(),
});
const looksSchema = z.record(z.string(), z.preprocess(splitGlow, z.strictObject({
  backdrop: backdropSchema.optional(),
  /** How this slide arrives. */
  transition: z.preprocess((name) => RENAMED[name as string] ?? name, z.enum(TRANSITION_NAMES).optional()),
  /** Colour of the text. Without one it matches the backdrop, or the video or photo behind it. */
  text: colour.optional(),
  title: titleSchema.optional(),
  light: z.strictObject({
    /** 0 is off. */
    strength: percent,
    /** How far it fades out. */
    size: percent,
    /** How much of it is solid before it starts to fade. */
    spread: percent,
    /** Without one it matches the backdrop. */
    colour: colour.optional(),
  }).optional(),
})));

export type Backdrop = z.infer<typeof backdropSchema>;
export type TitleLook = z.infer<typeof titleSchema>;
export type Looks = z.infer<typeof looksSchema>;
export type Look = Looks[string];

/** Validates raw JSON. Throws one error listing every problem, naming the slide and setting. */
export function parseLooks(raw: unknown): Looks {
  const result = looksSchema.safeParse(raw);
  if (result.success) return result.data;
  throw new Error(result.error.issues.map((issue) => {
    const [id, ...field] = issue.path;
    return `${id === undefined ? "look.json" : `Slide "${String(id)}"`}: ${field.length ? `${field.join(".")}: ` : ""}${issue.message}`;
  }).join("\n"));
}

/** Settings left behind by slides that were renamed or removed. */
export const unusedLooks = (looks: Looks, slides: Slide[]) =>
  Object.keys(looks).filter((id) => !slides.some((slide) => slide.id === id));

/** The picture grid and the calendar open in their own way, so they always arrive plainly. */
export const hasOwnOpening = (slide: Slide) => slide.type === "calendar" || (slide.type === "top5" && slide.layout === "grid");
/** A photo or video covers the whole slide, so a backdrop would never be seen. */
export const isCovered = (slide: Slide) => slide.type === "video" || slide.type === "memory";

export const backdropOf = (looks: Looks, slide: Slide) => (isCovered(slide) ? undefined : looks[slide.id]?.backdrop);
export const transitionOf = (looks: Looks, slide: Slide): Transition =>
  hasOwnOpening(slide) ? "plain" : (looks[slide.id]?.transition ?? "plain");

/** Whether the slide shows pictures that are lit from behind. */
export const hasLitPictures = (slide: Slide) =>
  slide.type === "cards" || slide.type === "vote" || (slide.type === "basic" && !!(slide.media || slide.pictures)) || (slide.type === "stat" && !!slide.image) ||
  (slide.type === "top5" && (slide.layout === "stack" || slide.layout === "grid"));

/** The slide's own colours, as CSS variables that replace the ones in theme.css. */
export function coloursOf({ text, light }: Look, onDark: boolean): Record<string, string | number> {
  return {
    ...(text && { "--title": text, "--body": onDark ? `color-mix(in oklab, ${text} 60%, #fff)` : text }),
    ...(light && { "--light": light.strength / 100, "--light-size": `${light.size * 0.18}cqw`, "--light-spread": `${light.spread * 0.06}cqw` }),
    ...(light?.colour && { "--glow-a": light.colour, "--glow-b": `color-mix(in oklab, ${light.colour} 75%, #fff)` }),
  };
}

/** Whether the slide shows a title, and smaller text under it. */
export const hasTitle = (slide: Slide) =>
  slide.type === "stat" || (slide.type === "video" ? !!slide.text : slide.type === "memory" ? !!slide.caption : "title" in slide && !!slide.title && !(slide.type === "top5" && slide.layout === "grid"));
export const hasSmallText = (slide: Slide) =>
  slide.type === "intro" || slide.type === "vote" || slide.type === "stat" || slide.type === "vs" || ((slide.type === "basic" || slide.type === "bars") && !!slide.text);

const JUSTIFY = { left: "flex-start", center: "center", right: "flex-end" } as const;
/** The title's settings, as CSS variables. Anything not set keeps the slide's own design. */
export function titleStyle({ size = TITLE.size, lines, letters, weight, tilt, x = 0, y = 0, small, align, italic, caps }: TitleLook): Record<string, string | number> {
  // Moving is scaled along with the text, so that is taken out again.
  const move = (value: number, unit: string) => `${(value * 100) / size}${unit}`;
  return {
    ...(size !== TITLE.size && { "--title-size": size / 100 }),
    ...(lines !== undefined && { "--title-lines": lines / 100 }),
    ...(letters !== undefined && { "--title-letters": `${letters / 100}em` }),
    ...(weight !== undefined && { "--title-weight": weight }),
    ...(tilt !== undefined && { "--title-tilt": `${tilt}deg` }),
    ...((x !== 0 || y !== 0) && { "--title-move": `${move(x, "cqw")} ${move(y, "cqh")}` }),
    ...(small !== undefined && { "--small-size": small / 100 }),
    ...(align && { "--title-align": align, "--title-justify": JUSTIFY[align] }),
    ...(italic && { "--title-style": "italic" }),
    ...(caps && { "--title-case": "uppercase" }),
  };
}

/** Seconds the old slide takes to clear, and seconds until the new one starts to appear. */
export function timing(transition: Transition) {
  const seconds = TRANSITIONS[transition];
  return transition === "plain" ? { leave: seconds, arrive: 0 } : { leave: seconds * 0.3, arrive: seconds * 0.55 };
}
