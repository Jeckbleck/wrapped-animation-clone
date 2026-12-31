import { describe, expect, it } from "vitest";
import { lengthWarnings, parseStory } from "./schema.ts";
import { gridPictures, mediaRefs, mediaUrl, outputName, posterUrl } from "./media.ts";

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
  it("requires exactly five top 5 entries", () => {
    const top = { id: "t", type: "top5", theme: "ink", title: "t", entries: [{ label: "a" }] };
    expect(() => parseStory(story(top))).toThrow(/entries/);
  });
  it("needs a top 5 title, except on a grid", () => {
    const top = { id: "t", type: "top5", theme: "ink", entries: Array.from({ length: 5 }, () => ({ label: "a" })) };
    expect(() => parseStory(story(top))).toThrow(/title/);
    expect(parseStory(story({ ...top, layout: "grid" })).slides).toHaveLength(1);
  });
  it("takes either one picture or a carousel", () => {
    const basic = (extra: object) => story({ id: "b", type: "basic", theme: "ink", title: "t", ...extra });
    expect(() => parseStory(basic({ pictures: ["a.jpg"] }))).not.toThrow();
    expect(() => parseStory(basic({ pictures: ["a.jpg"], media: "b.jpg" }))).toThrow(/"b".*pictures/);
    expect(() => parseStory(basic({ fill: true, text: "", media: "" }))).not.toThrow();
    expect(() => parseStory(basic({ fill: true, text: "more" }))).toThrow(/"b".*fill/);
    expect(() => parseStory(basic({ pictures: [] }))).toThrow(/"b".*pictures/);
  });
  it("requires eight character cards with four fields each", () => {
    const field = { label: "a", value: "1" };
    const card = { name: "A", tag: "t", number: "1", fields: [field, field, field, field] };
    const cards = (entries: unknown[]) => story({ id: "c", type: "cards", theme: "ink", title: "t", brand: "b", entries });
    const eight = Array.from({ length: 8 }, () => card);
    expect(parseStory(cards(eight)).slides).toHaveLength(1);
    expect(() => parseStory(story({ id: "c", type: "cards", theme: "ink", title: "t", rankingTitle: "r", brand: "b", entries: eight }))).not.toThrow();
    expect(() => parseStory(cards(eight.slice(1)))).toThrow(/entries/);
    expect(() => parseStory(cards([...eight.slice(1), { ...card, fields: [field] }]))).toThrow(/"c".*fields/);
  });
  it("rejects a bars slide where nobody has anything", () => {
    const bars = { id: "b", type: "bars", theme: "ink", title: "t", value: 3, entries: [{ label: "a", value: 0 }, { label: "b", value: 0 }] };
    expect(() => parseStory(story(bars))).toThrow(/"b".*above 0/);
    bars.entries[0].value = 3;
    expect(() => parseStory(story(bars))).not.toThrow();
  });
  it("checks the card sound of a photo stack", () => {
    const entries = Array.from({ length: 5 }, () => ({ label: "a" }));
    const s = parseStory(story({ id: "t", type: "top5", layout: "stack", theme: "ink", title: "t", cardSound: "flip.mp3", entries }));
    expect(mediaRefs(s)).toEqual([{ where: 'slide "t"', src: "flip.mp3", kind: "audio" }]);
  });
  it("needs fifteen doors in a calendar, and lists their files", () => {
    const calendar = (doors: unknown[]) => story({ id: "c", type: "calendar", theme: "ink", picture: "p.jpg", doors });
    const doors = Array.from({ length: 15 }, () => ({ media: "a.mp4" }));
    expect(mediaRefs(parseStory(calendar(doors))).map((ref) => ref.kind)).toEqual(["image", ...doors.map(() => "video")]);
    expect(() => parseStory(calendar(doors.slice(1)))).toThrow(/"c".*doors/);
    expect(() => parseStory(calendar([...doors.slice(1), { media: "a.mp4", start: 9, end: 5 }]))).toThrow(/"c".*later than start/);
  });
  it("needs three songs in a vote, and a later slide to play until", () => {
    const vote = (playUntil: string, count = 3) => ({
      title: "t", year: 2026, slides: [
        { id: "v", type: "vote", theme: "ink", title: "t", chosenText: "c", playUntil, songs: Array.from({ length: count }, () => ({ title: "s", song: "s.mp3", cover: "c.jpg" })) },
        { id: "end", type: "basic", theme: "ink", title: "t" },
      ],
    });
    expect(() => parseStory(vote("v"))).toThrow(/"v".*playUntil/);
    expect(() => parseStory(vote("nowhere"))).toThrow(/"v".*playUntil/);
    expect(() => parseStory(vote("end", 2))).toThrow(/songs/);
    expect(mediaRefs(parseStory(vote("end"))).map((ref) => ref.kind)).toEqual(["audio", "image", "audio", "image", "audio", "image"]);
  });
  it("rejects a vs slide with nothing to compare", () => {
    const vs = { id: "v", type: "vs", theme: "ink", title: "t", left: { label: "a", value: 0 }, right: { label: "b", value: 0 } };
    expect(() => parseStory(story(vs))).toThrow(/"v".*above 0/);
  });
  it("lists the photos of both sides of a vs slide, four at most", () => {
    const vs = (photos: string[]) => story({ id: "v", type: "vs", theme: "ink", title: "t", left: { label: "a", value: 1, photos: ["a.png"] }, right: { label: "b", value: 2, photos } });
    expect(mediaRefs(parseStory(vs(["b.png", "c.png"]))).map((ref) => ref.src)).toEqual(["a.png", "b.png", "c.png"]);
    expect(() => parseStory(vs(["1.png", "2.png", "3.png", "4.png", "5.png"]))).toThrow(/"v".*photos/);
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
  it("checks the names in a top 5", () => {
    const entries = Array.from({ length: 5 }, (_, i) => ({ label: "x".repeat(i ? 30 : 31) }));
    const s = parseStory(story({ id: "top", type: "top5", theme: "ink", title: "t", entries }));
    expect(lengthWarnings(s)).toEqual([expect.stringMatching(/top.*31/)]);
  });
});

describe("gridPictures", () => {
  it("takes every photo and video, and nothing else", () => {
    expect(gridPictures(["IMG_1.HEIC", "b.MOV", "song.mp3", "notes.txt"])).toEqual(["IMG_1.HEIC", "b.MOV"]);
  });
  it("drops placeholders as soon as there is a real picture", () => {
    expect(gridPictures(["placeholder-video.mp4"])).toEqual(["placeholder-video.mp4"]);
    expect(gridPictures(["placeholder-video.mp4", "a.jpg"])).toEqual(["a.jpg"]);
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
    const entries = ["a.jpg", "b.mov", undefined, undefined, undefined].map((media) => ({ label: "x", media }));
    const s = parseStory(story(
      { ...stat, image: "a.png", music: "s.mp3" },
      photo,
      { id: "text", type: "basic", theme: "ink", title: "t", media: "c.MP4" },
      { id: "ring", type: "basic", theme: "ink", title: "t", pictures: ["e.jpg", "f.mov"] },
      { id: "clip", type: "video", theme: "ink", src: "d.mov", alt: "d" },
      { id: "top", type: "top5", theme: "ink", title: "t", entries },
      { id: "people", type: "cards", theme: "ink", title: "t", brand: "b", entries: Array.from({ length: 8 }, (_, i) => ({
        name: "A", tag: "t", number: "1", photo: i ? undefined : "me.heic", fields: Array.from({ length: 4 }, () => ({ label: "a", value: "1" })),
      })) },
    ));
    expect(mediaRefs(s)).toEqual([
      { where: 'slide "late"', src: "s.mp3", kind: "audio" },
      { where: 'slide "late"', src: "a.png", kind: "image" },
      { where: 'slide "beach"', src: "IMG_2041.HEIC", kind: "image" },
      { where: 'slide "text"', src: "c.MP4", kind: "video" },
      { where: 'slide "ring"', src: "e.jpg", kind: "image" },
      { where: 'slide "ring"', src: "f.mov", kind: "video" },
      { where: 'slide "clip"', src: "d.mov", kind: "video" },
      { where: 'slide "top"', src: "a.jpg", kind: "image" },
      { where: 'slide "top"', src: "b.mov", kind: "video" },
      { where: 'slide "people"', src: "me.heic", kind: "image" },
    ]);
  });
});
