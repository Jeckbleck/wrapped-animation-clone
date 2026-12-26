import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { mediaKind, mediaRefs, outputName, posterName } from "../src/content/media.ts";
import { lengthWarnings, parseStory } from "../src/content/schema.ts";
import { OUTPUT, SOURCE, STORY } from "./paths.ts";

try {
  const story = parseStory(JSON.parse(readFileSync(STORY, "utf8")));
  const normalise = (name: string) => name.normalize("NFC").toLowerCase();
  const originals = existsSync(SOURCE) ? readdirSync(SOURCE).map(normalise) : [];

  const problems = mediaRefs(story).flatMap(({ where, src, kind }) => {
    const actual = mediaKind(src);
    if (!actual) return [`${where}: "${src}" is not a supported file type`];
    if (actual !== kind) return [`${where}: "${src}" is ${actual}, but this slide needs ${kind}`];
    const outputs = [outputName(src)!, ...(kind === "video" ? [posterName(src)] : [])];
    if (outputs.every((name) => existsSync(path.join(OUTPUT, name)))) return [];
    return originals.includes(normalise(src))
      ? [`${where}: "${src}" has not been converted yet. Run: npm run media`]
      : [`${where}: "${src}" is not in the media-src folder`];
  });
  if (problems.length) throw new Error(problems.join("\n"));

  for (const warning of lengthWarnings(story)) console.warn(`Long text: ${warning}`);
  console.log(`story.json is valid: ${story.slides.length} slides.`);
} catch (error) {
  console.error(`\ncontent/story.json has problems:\n\n${(error as Error).message}\n`);
  process.exit(1);
}
