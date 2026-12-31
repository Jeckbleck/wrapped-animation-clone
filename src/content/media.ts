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

/** Small picture of a photo or video, for the grid. */
export const thumbName = (original: string) => `${normalise(original)}.thumb.webp`;

/** Whether two names in the story or the folders mean the same file. */
export const sameFile = (a: string, b: string) => normalise(a) === normalise(b);

/** What the grid shows: every photo and video, without the placeholders once there is anything real. */
export function gridPictures(files: string[]): string[] {
  const pictures = files.filter((file) => ["image", "video"].includes(mediaKind(file) ?? ""));
  const real = pictures.filter((file) => !normalise(file).startsWith("placeholder-"));
  return real.length ? real : pictures;
}

export const mediaUrl = (original: string) =>
  `/media/${encodeURIComponent(outputName(original) ?? original)}`;
export const thumbUrl = (original: string) => `/media/${encodeURIComponent(thumbName(original))}`;
export const posterUrl = (original: string) => `/media/${encodeURIComponent(posterName(original))}`;

export function mediaRefs(story: Story): MediaRef[] {
  const refs: MediaRef[] = [];
  for (const slide of story.slides) {
    const where = `slide "${slide.id}"`;
    /** Photo or video, whichever the file is. */
    const either = (src?: string) => {
      if (src) refs.push({ where, src, kind: mediaKind(src) === "video" ? "video" : "image" });
    };
    if (slide.music) refs.push({ where, src: slide.music, kind: "audio" });
    if ("cardSound" in slide && slide.cardSound) refs.push({ where, src: slide.cardSound, kind: "audio" });
    if (slide.type === "cards" && slide.tearSound) refs.push({ where, src: slide.tearSound, kind: "audio" });
    if (slide.type === "calendar") {
      if (slide.doorSound) refs.push({ where, src: slide.doorSound, kind: "audio" });
      [slide.picture, ...slide.doors.map((door) => door.media)].forEach(either);
    }
    else if (slide.type === "basic") [slide.media, ...(slide.pictures ?? [])].forEach(either);
    else if (slide.type === "video") refs.push({ where, src: slide.src, kind: "video" });
    else if (slide.type === "top5") slide.entries.forEach((entry) => either(entry.media));
    else if (slide.type === "cards") {
      for (const { photo } of slide.entries) if (photo) refs.push({ where, src: photo, kind: "image" });
    }
    else if (slide.type === "vote") {
      for (const { song, cover } of slide.songs) {
        refs.push({ where, src: song, kind: "audio" });
        if (cover) refs.push({ where, src: cover, kind: "image" });
      }
    }
    else if (slide.type === "vs") {
      for (const src of [...(slide.left.photos ?? []), ...(slide.right.photos ?? [])]) refs.push({ where, src, kind: "image" });
    }
    else if (slide.type === "memory") refs.push({ where, src: slide.src, kind: slide.kind });
    else if ("image" in slide && slide.image) refs.push({ where, src: slide.image, kind: "image" });
  }
  return refs;
}
