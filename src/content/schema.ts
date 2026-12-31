import { z } from "zod";

const base = {
  id: z.string().min(1),
  theme: z.enum(["lime", "coral", "violet", "ink"]),
  music: z.string().optional(),
};
/** The looks a card can have. Without one, cards take them in this order, from first place down. */
export const FINISH_NAMES = ["gold", "violet", "coral", "emerald", "magenta", "cobalt", "crimson", "silver"] as const;
export type Finish = (typeof FINISH_NAMES)[number];

const entry = z.strictObject({ label: z.string(), value: z.number() });

const side = z.strictObject({ label: z.string(), value: z.number().nonnegative() });

/** Cut-outs with a see-through background, standing behind the bar of their side. */
const team = side.extend({ photos: z.array(z.string()).min(1).max(4).optional() });

const slideSchema = z.discriminatedUnion("type", [
  z.strictObject({ ...base, type: z.literal("intro"), title: z.string(), subtitle: z.string(), startLabel: z.string() }),
  z.strictObject({
    ...base, type: z.literal("stat"),
    kicker: z.string(), value: z.number(), unit: z.string(), caption: z.string(), image: z.string().optional(),
  }),
  z.strictObject({
    ...base, type: z.literal("memory"),
    kind: z.enum(["image", "video"]), src: z.string(), caption: z.string(), alt: z.string(),
    hasSound: z.boolean().optional(),
  }),
  z.strictObject({
    ...base, type: z.literal("basic"),
    title: z.string(), text: z.string().optional(),
    /** Makes the title as large as its longest word allows. */
    fill: z.boolean().optional(),
    value: z.number().optional(), unit: z.string().optional(),
    media: z.string().optional(), alt: z.string().optional(), hasSound: z.boolean().optional(),
    /** Landscape pictures for a turning carousel, in place of `media`. */
    pictures: z.array(z.string()).min(1).max(12).optional(),
  }).refine((b) => !(b.media && b.pictures), {
    path: ["pictures"], message: "cannot be used together with media",
  }).refine((b) => !(b.fill && (b.media || b.pictures || b.value !== undefined || b.text)), {
    path: ["fill"], message: "only works when the slide has nothing but a title",
  }),
  z.strictObject({
    ...base, type: z.literal("video"),
    src: z.string(), alt: z.string(), text: z.string().optional(), hasSound: z.boolean().optional(),
    fit: z.enum(["cover", "contain"]).optional(),
  }),
  z.strictObject({
    ...base, type: z.literal("top5"),
    title: z.string().optional(), layout: z.enum(["stack", "wordle", "grid"]).optional(), cardSound: z.string().optional(),
    entries: z.array(z.strictObject({
      label: z.string(), media: z.string().optional(), alt: z.string().optional(), hasSound: z.boolean().optional(),
    })).length(5),
  }).refine((t) => t.layout === "grid" || t.title !== undefined, {
    path: ["title"], message: "is needed, except with layout \"grid\", which shows none",
  }),
  z.strictObject({
    ...base, type: z.literal("cards"),
    cardSound: z.string().optional(), tearSound: z.string().optional(),
    title: z.string(), rankingTitle: z.string().optional(), brand: z.string(), packLabel: z.string().optional(), hint: z.string().optional(),
    entries: z.array(z.strictObject({
      name: z.string(), photo: z.string().optional(), tag: z.string(), number: z.string(),
      finish: z.enum(FINISH_NAMES).optional(),
      fields: z.array(z.strictObject({ label: z.string(), value: z.string(), note: z.string().optional() })).length(4),
    })).length(8),
  }),
  z.strictObject({
    ...base, type: z.literal("calendar"),
    picture: z.string().optional(), doorSound: z.string().optional(),
    /** Behind the doors for 17 to 31 December, in that order. */
    doors: z.array(z.strictObject({
      media: z.string(), alt: z.string().optional(), hasSound: z.boolean().optional(), fit: z.enum(["cover", "contain"]).optional(),
      /** Seconds into the video. */
      start: z.number().nonnegative().optional(), end: z.number().positive().optional(),
    }).refine((d) => d.end === undefined || d.end > (d.start ?? 0), { path: ["end"], message: "must be later than start" })).length(15),
  }),
  z.strictObject({
    ...base, type: z.literal("bars"),
    title: z.string(), value: z.number(), text: z.string().optional(),
    entries: z.array(side).min(2).max(8),
  }).refine((b) => b.entries.some((entry) => entry.value > 0), {
    path: ["entries"], message: "at least one value must be above 0",
  }),
  z.strictObject({
    ...base, type: z.literal("vote"),
    title: z.string(), text: z.string().optional(), chosenText: z.string(), playUntil: z.string(),
    songs: z.array(z.strictObject({
      title: z.string(), artist: z.string().optional(), song: z.string(), cover: z.string().optional(),
    })).length(3),
  }),
  z.strictObject({
    ...base, type: z.literal("vs"),
    title: z.string(), left: team, right: team, caption: z.string().optional(),
  }).refine((v) => v.left.value + v.right.value > 0, {
    path: ["left", "value"], message: "at least one side must be above 0",
  }),
  z.strictObject({
    ...base, type: z.literal("guess"),
    question: z.string(), min: z.number(), max: z.number(), step: z.number().positive(), answer: z.number(),
    unit: z.string(), closeText: z.string(), farText: z.string(),
  }).refine((g) => g.answer >= g.min && g.answer <= g.max, {
    path: ["answer"], message: "must be between min and max",
  }),
  z.strictObject({
    ...base, type: z.literal("break"),
    prompt: z.string(), total: z.number().int().positive(), tapsNeeded: z.number().int().positive(), doneText: z.string(),
  }),
  z.strictObject({
    ...base, type: z.literal("scratch"),
    prompt: z.string(), image: z.string(), alt: z.string(), caption: z.string(),
  }),
  z.strictObject({ ...base, type: z.literal("race"), title: z.string(), entries: z.array(entry).length(5) }),
  z.strictObject({
    ...base, type: z.literal("summary"),
    title: z.string(), stats: z.array(entry).min(3).max(5), image: z.string().optional(),
  }),
]);

const storySchema = z.strictObject({
  title: z.string(),
  year: z.number().int(),
  slides: z.array(slideSchema).min(1),
});

export type Slide = z.infer<typeof slideSchema>;
export type SlideOf<T extends Slide["type"]> = Extract<Slide, { type: T }>;
export type Story = z.infer<typeof storySchema>;

/** Validates raw JSON. Throws one error listing every problem, naming the slide and field. */
export function parseStory(raw: unknown): Story {
  const result = storySchema.safeParse(raw);
  if (!result.success) {
    const slides = (raw as { slides?: { id?: unknown }[] } | null)?.slides;
    throw new Error(
      result.error.issues.map((issue) => {
        const [top, index, ...field] = issue.path;
        if (top !== "slides" || typeof index !== "number") {
          return `${issue.path.join(".") || "story"}: ${issue.message}`;
        }
        const id = slides?.[index]?.id;
        const name = typeof id === "string" ? ` ("${id}")` : "";
        return `Slide ${index + 1}${name}: ${field.length ? `${field.join(".")}: ` : ""}${issue.message}`;
      }).join("\n"),
    );
  }

  const ids = result.data.slides.map((s) => s.id);
  const repeated = [...new Set(ids.filter((id, i) => ids.indexOf(id) !== i))];
  if (repeated.length) {
    throw new Error(repeated.map((id) => `Slide id "${id}" is used more than once`).join("\n"));
  }
  result.data.slides.forEach((slide, i) => {
    if (slide.type === "vote" && ids.indexOf(slide.playUntil) <= i) {
      throw new Error(`Slide ${i + 1} ("${slide.id}"): playUntil: must be the id of a later slide`);
    }
  });
  return result.data;
}

const HEADING_FIELDS = ["rankingTitle", "title", "kicker", "question", "prompt"];
const CAPTION_FIELDS = ["subtitle", "caption", "text", "closeText", "farText", "doneText"];

/** Text too long to read from the back of the room. Warnings only, never a failure. */
export function lengthWarnings(story: Story): string[] {
  return story.slides.flatMap((slide) => {
    const labels = slide.type === "top5" || slide.type === "bars" ? slide.entries : slide.type === "vs" ? [slide.left, slide.right] : [];
    const texts: [string, unknown][] = [...Object.entries(slide), ...labels.map((l): [string, string] => ["label", l.label])];
    return texts.flatMap(([field, value]) => {
      const limit =
        HEADING_FIELDS.includes(field) ? 50 : CAPTION_FIELDS.includes(field) ? 60 : field === "label" ? 30 : null;
      if (limit === null || typeof value !== "string" || value.length <= limit) return [];
      return [`Slide "${slide.id}": ${field} is ${value.length} characters, aim for ${limit} or fewer`];
    });
  });
}
