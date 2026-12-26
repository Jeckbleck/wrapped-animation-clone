import { z } from "zod";

const base = {
  id: z.string().min(1),
  theme: z.enum(["lime", "coral", "violet", "ink"]),
};
const entry = z.strictObject({ label: z.string(), value: z.number() });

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
  music: z.strictObject({ src: z.string() }).optional(),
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
  return result.data;
}

const HEADING_FIELDS = ["title", "kicker", "question", "prompt"];
const CAPTION_FIELDS = ["subtitle", "caption", "closeText", "farText", "doneText"];

/** Text too long to read from the back of the room. Warnings only, never a failure. */
export function lengthWarnings(story: Story): string[] {
  return story.slides.flatMap((slide) =>
    Object.entries(slide).flatMap(([field, value]) => {
      const limit = HEADING_FIELDS.includes(field) ? 50 : CAPTION_FIELDS.includes(field) ? 60 : null;
      if (limit === null || typeof value !== "string" || value.length <= limit) return [];
      return [`Slide "${slide.id}": ${field} is ${value.length} characters, aim for ${limit} or fewer`];
    }),
  );
}
