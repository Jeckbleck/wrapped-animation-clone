import { existsSync, mkdirSync, readdirSync } from "node:fs";
import path from "node:path";
import type { MediaKind } from "../src/content/media.ts";

const root = path.resolve(import.meta.dirname, "..");
export const STORY = path.join(root, "content", "story.json");
export const LOOK = path.join(root, "content", "look.json");
export const EXAMPLE_STORY = path.join(root, "content", "story.example.json");
export const SOURCE = path.join(root, "media-src");
export const OUTPUT = path.join(root, "public", "media");
export const FOLDERS: Record<MediaKind, string> = {
  image: path.join(SOURCE, "photos"),
  video: path.join(SOURCE, "videos"),
  audio: path.join(SOURCE, "music"),
};
/** Song covers. They stay out of the grid of memories. */
export const COVERS = path.join(SOURCE, "covers");

export function makeFolders() {
  for (const folder of [...Object.values(FOLDERS), COVERS]) mkdirSync(folder, { recursive: true });
}

/** Every original in media-src/, in any folder, as full paths. */
export function originals(): string[] {
  if (!existsSync(SOURCE)) return [];
  return readdirSync(SOURCE, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => path.join(entry.parentPath, entry.name))
    .sort();
}
