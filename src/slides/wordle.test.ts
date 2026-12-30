import { describe, expect, it } from "vitest";
import { ENTRY_GAP, layOut, score, TILE_GAP } from "./wordle.ts";

describe("score", () => {
  it("marks the winner green all the way through, whatever its case", () => {
    expect(score("Тук Там", "тук там")).toEqual(Array(6).fill("hit"));
  });
  it("tells right place, wrong place and absent apart", () => {
    expect(score("ТОК", "ТКА")).toEqual(["hit", "miss", "near"]);
  });
  it("does not colour a repeated letter more often than the answer has it", () => {
    expect(score("ААА", "БАВ")).toEqual(["miss", "hit", "miss"]);
    expect(score("ААБ", "ВГА")).toEqual(["near", "miss", "miss"]);
  });
});

describe.each([0.8, 1.2, 1.5])("layOut in an area %f times as tall as wide", (height) => {
  it.each([
    [["Първо", "Второ", "Трето", "Четвърто", "Пето"]],
    [["Да", "Къде отиваме сега", "Айде още по едно и тръгваме", "Непротивоконституционно", "Не"]],
  ])("fits %j without breaking a word", (entries) => {
    const { lines, tile } = layOut(entries, height);
    expect(lines.map((l) => l.join(" "))).toEqual(entries.map((e) => e.toUpperCase()));
    const columns = Math.max(...lines.flat().map((l) => l.length));
    const rows = lines.flat().length;
    expect(tile).toBeGreaterThan(0.02);
    expect(tile * (columns + (columns - 1) * TILE_GAP)).toBeLessThanOrEqual(1.0001);
    expect(tile * (rows + (rows - 1) * TILE_GAP + 4 * ENTRY_GAP)).toBeLessThanOrEqual(height + 0.0001);
  });
});
