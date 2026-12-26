import type { Story } from "./schema.ts";

export type MediaKind = "image" | "video" | "audio";
export type MediaRef = { where: string; src: string; kind: MediaKind };

const EXTENSIONS: Record<MediaKind, string[]> = {
  image: ["jpg", "jpeg", "png", "webp", "heic", "heif", "avif"],
  video: ["mov", "mp4", "m4v", "webm"],
  audio: ["mp3", "m4a", "aac", "wav", "flac", "ogg"],
};
const CONVERTED: Record<MediaKind, string> = { image: "webp", video: "mp4", audio: "m4a" };

/** Lower case, because the finished build is served case-sensitively. */
const normalise = (name: string) => name.normalize("NFC").toLowerCase();

export function mediaKind(original: string): MediaKind | null {
  const ext = normalise(original).split(".").pop() ?? "";
  return (Object.keys(EXTENSIONS) as MediaKind[]).find((kind) => EXTENSIONS[kind].includes(ext)) ?? null;
}

/** "IMG_2041.HEIC" becomes "img_2041.heic.webp". Null for unsupported files. */
export function outputName(original: string): string | null {
  const kind = mediaKind(original);
  return kind && `${normalise(original)}.${CONVERTED[kind]}`;
}

/** Still frame of a video, used for the blurred background. */
export const posterName = (original: string) => `${normalise(original)}.poster.webp`;

export const mediaUrl = (original: string) =>
  `/media/${encodeURIComponent(outputName(original) ?? original)}`;
export const posterUrl = (original: string) => `/media/${encodeURIComponent(posterName(original))}`;

export function mediaRefs(story: Story): MediaRef[] {
  const refs: MediaRef[] = [];
  if (story.music) refs.push({ where: "music", src: story.music.src, kind: "audio" });
  for (const slide of story.slides) {
    const where = `slide "${slide.id}"`;
    if (slide.type === "memory") refs.push({ where, src: slide.src, kind: slide.kind });
    else if ("image" in slide && slide.image) refs.push({ where, src: slide.image, kind: "image" });
  }
  return refs;
}
