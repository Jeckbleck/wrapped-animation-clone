import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
export const STORY = path.join(root, "content", "story.json");
export const SOURCE = path.join(root, "media-src");
export const OUTPUT = path.join(root, "public", "media");
