import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { parseLooks, unusedLooks } from "../src/backdrop/look.ts";
import { mediaKind, mediaRefs, outputName, posterName } from "../src/content/media.ts";
import { lengthWarnings, parseStory } from "../src/content/schema.ts";
import { LOOK, OUTPUT, STORY, originals } from "./paths.ts";

let file = "story.json";
try {
  const story = parseStory(JSON.parse(readFileSync(STORY, "utf8")));
  const normalise = (name: string) => name.normalize("NFC").toLowerCase();
  const available = originals().map((file) => normalise(path.basename(file)));

  const problems = mediaRefs(story).flatMap(({ where, src, kind }) => {
    const actual = mediaKind(src);
    if (!actual) return [`${where}: "${src}" is not a supported file type`];
    if (actual !== kind) return [`${where}: "${src}" is ${actual}, but this slide needs ${kind}`];
    const outputs = [outputName(src)!, ...(kind === "video" ? [posterName(src)] : [])];
    if (outputs.every((name) => existsSync(path.join(OUTPUT, name)))) return [];
    return available.includes(normalise(src))
      ? [`${where}: "${src}" has not been converted yet. Run: npm run media`]
      : [`${where}: "${src}" is not in the media-src folder`];
  });
  if (problems.length) throw new Error(problems.join("\n"));

  file = "look.json";
  for (const id of unusedLooks(parseLooks(JSON.parse(readFileSync(LOOK, "utf8"))), story.slides)) {
    console.warn(`look.json: no slide is called "${id}", so its look is not used`);
  }

  for (const slide of story.slides) {
    for (const picture of (slide.type === "basic" && slide.pictures) || []) {
      const { width, height } = await sharp(path.join(OUTPUT, mediaKind(picture) === "video" ? posterName(picture) : outputName(picture)!)).metadata();
      if (width <= height) console.warn(`Slide "${slide.id}": ${picture} is not landscape, so the carousel cuts off its top and bottom`);
    }
  }

  for (const warning of lengthWarnings(story)) console.warn(`Long text: ${warning}`);
  console.log(`story.json is valid: ${story.slides.length} slides.`);
} catch (error) {
  console.error(`\ncontent/${file} has problems:\n\n${(error as Error).message}\n`);
  process.exit(1);
}
