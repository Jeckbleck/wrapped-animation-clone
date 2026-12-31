import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { Slide } from "../content/schema.ts";
import { backdropOf, coloursOf, DEFAULTS, FLAT, LIGHT, parseLooks, timing, titleStyle, TRANSITION_NAMES, TRANSITIONS, transitionOf, unusedLooks } from "./look.ts";

const backdrop = { shape: "discs", theme: "coral", ...DEFAULTS } as const;
const basic = { id: "a", type: "basic", theme: "ink", title: "t" } as Slide;
const video = { id: "a", type: "video", theme: "ink", src: "v.mp4", alt: "" } as Slide;
const grid = { id: "a", type: "top5", layout: "grid", theme: "ink", entries: [] } as unknown as Slide;

describe("look.json", () => {
  it("accepts an empty file and a full one", () => {
    expect(parseLooks({})).toEqual({});
    expect(parseLooks({ a: { backdrop, transition: "light speed" } }).a.backdrop).toEqual(backdrop);
  });
  it("names the slide and the setting that is wrong", () => {
    expect(() => parseLooks({ party: { transition: "spin" } })).toThrow(/Slide "party": transition/);
    expect(() => parseLooks({ party: { backdrop: { ...backdrop, bands: 400 } } })).toThrow(/Slide "party": backdrop.bands/);
  });
  it("still reads transitions under their old names", () => {
    expect(parseLooks({ a: { transition: "phase" }, b: { transition: "pulse" } })).toEqual({ a: { transition: "morph" }, b: { transition: "plain" } });
  });
  it("takes colours and the strength of the light", () => {
    const look = { text: "#ffd75e", light: { strength: 40, size: 30, spread: 0, colour: "#2f8bff" } };
    expect(parseLooks({ a: look }).a).toEqual(look);
    expect(() => parseLooks({ a: { text: "red" } })).toThrow(/Slide "a": text: must be a colour/);
    expect(coloursOf({}, true)).toEqual({});
    expect(coloursOf({ light: { ...LIGHT, strength: 0 } }, true)["--light"]).toBe(0);
  });
  it("lets calm go up to 200, and nothing else", () => {
    expect(parseLooks({ a: { backdrop: { ...backdrop, calm: 200 } } }).a.backdrop?.calm).toBe(200);
    expect(() => parseLooks({ a: { backdrop: { ...backdrop, trail: 101 } } })).toThrow(/trail/);
  });
  it("keeps the light of looks saved with one slider", () => {
    expect(parseLooks({ a: { glow: 50 } }).a.light).toEqual(LIGHT);
    expect(parseLooks({ a: { glow: 0, glowColour: "#ffffff" } }).a.light).toMatchObject({ strength: 0, colour: "#ffffff" });
    expect(parseLooks({ a: { glowColour: "#ffffff" } }).a.light).toEqual({ ...LIGHT, colour: "#ffffff" });
  });
  it("takes title settings within their limits, and changes nothing without any", () => {
    const title = { size: 120, lines: 90, tilt: -8, align: "center", caps: true };
    expect(parseLooks({ a: { title } }).a.title).toEqual(title);
    expect(() => parseLooks({ a: { title: { size: 900 } } })).toThrow(/Slide "a": title.size/);
    expect(titleStyle({})).toEqual({});
    expect(titleStyle({ size: 200, x: 10 })).toEqual({ "--title-size": 2, "--title-move": "5cqw 0cqh" });
  });
  it("finds looks of slides that are gone", () => {
    expect(unusedLooks({ a: {}, old: {} }, [basic])).toEqual(["old"]);
  });
});

describe("looks on slides", () => {
  const looks = { a: { backdrop, transition: "fade" as const } };
  it("changes nothing for a slide without a look", () => {
    expect(transitionOf({}, basic)).toBe("plain");
    expect(backdropOf({}, basic)).toBeUndefined();
    expect(timing("plain").arrive).toBe(0);
  });
  it("draws no backdrop behind a video, but keeps its transition", () => {
    expect(backdropOf(looks, video)).toBeUndefined();
    expect(transitionOf(looks, video)).toBe("fade");
  });
  it("leaves the picture grid its own opening", () => expect(transitionOf(looks, grid)).toBe("plain"));
  it("clears the old slide before the new one appears", () => {
    for (const name of TRANSITION_NAMES.filter((n) => n !== "plain")) {
      expect(timing(name).leave).toBeLessThan(timing(name).arrive);
      expect(timing(name).arrive).toBeLessThan(TRANSITIONS[name]);
    }
  });
});

it("uses the same flat colours as theme.css", () => {
  const css = readFileSync("src/theme.css", "utf8");
  for (const [theme, colour] of Object.entries(FLAT)) expect(css).toMatch(new RegExp(`data-theme="${theme}"\\]\\s*\\{ --bg: ${colour};`));
});
