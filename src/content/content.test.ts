import { describe, expect, it } from "vitest";
import { lengthWarnings, parseStory } from "./schema.ts";
import { mediaRefs, mediaUrl, outputName, posterUrl } from "./media.ts";

const stat = {
  id: "late", type: "stat", theme: "lime",
  kicker: "Five minutes away", value: 212, unit: "times", caption: "Nobody was.",
};
const photo = {
  id: "beach", type: "memory", theme: "coral",
  kind: "image", src: "IMG_2041.HEIC", caption: "Tide.", alt: "Us",
};
const story = (...slides: unknown[]) => ({ title: "T", year: 2026, slides });

describe("parseStory", () => {
  it("accepts a valid story", () => {
    expect(parseStory(story(stat, photo)).slides).toHaveLength(2);
  });
  it("names the slide and field when something is wrong", () => {
    expect(() => parseStory(story(stat, { ...photo, src: 5 }))).toThrow(/slide 2 \("beach"\).*src/i);
  });
  it("catches a misspelled field", () => {
    expect(() => parseStory(story({ ...stat, captoin: "x" }))).toThrow(/captoin/);
  });
  it("rejects two slides with the same id", () => {
    expect(() => parseStory(story(stat, stat))).toThrow(/"late".*more than once/);
  });
  it("rejects a guess whose answer is off the slider", () => {
    const guess = {
      id: "g", type: "guess", theme: "ink", question: "?", min: 0, max: 10, step: 1,
      answer: 47, unit: "chairs", closeText: "a", farText: "b",
    };
    expect(() => parseStory(story(guess))).toThrow(/answer/);
  });
  it("requires exactly five race entries", () => {
    const race = { id: "r", type: "race", theme: "ink", title: "t", entries: [{ label: "a", value: 1 }] };
    expect(() => parseStory(story(race))).toThrow(/entries/);
  });
});

describe("lengthWarnings", () => {
  it("allows 50 for headings and 60 for captions, and warns above", () => {
    const at = parseStory(story({ ...stat, kicker: "x".repeat(50), caption: "x".repeat(60) }));
    expect(lengthWarnings(at)).toEqual([]);
    const over = parseStory(story({ ...stat, kicker: "x".repeat(51), caption: "x".repeat(61) }));
    expect(lengthWarnings(over)).toHaveLength(2);
    expect(lengthWarnings(over)[0]).toMatch(/late.*kicker.*51/);
  });
});

describe("media names", () => {
  it("keeps the original extension so a photo and video never collide", () => {
    expect(outputName("IMG_1.HEIC")).toBe("img_1.heic.webp");
    expect(outputName("IMG_1.MOV")).toBe("img_1.mov.mp4");
    expect(outputName("Song.mp3")).toBe("song.mp3.m4a");
  });
  it("returns null for files it cannot handle", () => {
    expect(outputName("notes.txt")).toBeNull();
  });
  it("makes safe URLs from spaces, # and Cyrillic", () => {
    expect(mediaUrl("My photo #1.jpg")).toBe("/media/my%20photo%20%231.jpg.webp");
    expect(mediaUrl("Море.JPG")).toBe(`/media/${encodeURIComponent("море.jpg.webp")}`);
    expect(posterUrl("a.MOV")).toBe("/media/a.mov.poster.webp");
  });
  it("lists every file a story uses, with the slide it belongs to", () => {
    const s = parseStory({ ...story({ ...stat, image: "a.png" }, photo), music: { src: "s.mp3" } });
    expect(mediaRefs(s)).toEqual([
      { where: "music", src: "s.mp3", kind: "audio" },
      { where: 'slide "late"', src: "a.png", kind: "image" },
      { where: 'slide "beach"', src: "IMG_2041.HEIC", kind: "image" },
    ]);
  });
});
