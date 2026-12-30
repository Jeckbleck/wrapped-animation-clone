import cobalt from "../assets/cards/cobalt.webp";
import coral from "../assets/cards/coral.webp";
import crimson from "../assets/cards/crimson.webp";
import emerald from "../assets/cards/emerald.webp";
import glitter from "../assets/cards/glitter.webp";
import gold from "../assets/cards/gold.webp";
import magenta from "../assets/cards/magenta.webp";
import ring from "../assets/cards/ring.webp";
import silver from "../assets/cards/silver.webp";
import violet from "../assets/cards/violet.webp";
import type { Finish } from "../content/schema.ts";

/** Each card's picture, the plain colour that goes with it, and the tint of its text. In order, from first place down. */
const FINISHES: Record<Finish, { picture: string; colour: string; tint: string }> = {
  gold: { picture: gold, colour: "#96400b", tint: "#ffe08a" },
  violet: { picture: violet, colour: "#3f27a3", tint: "#c4e6ff" },
  coral: { picture: coral, colour: "#b3214a", tint: "#ffd0b8" },
  emerald: { picture: emerald, colour: "#0b6656", tint: "#b9f7dc" },
  magenta: { picture: magenta, colour: "#941b88", tint: "#ffc4ea" },
  cobalt: { picture: cobalt, colour: "#1e44b4", tint: "#b5e2ff" },
  crimson: { picture: crimson, colour: "#9c1433", tint: "#ffc2cf" },
  silver: { picture: silver, colour: "#3a4465", tint: "#d5e0f7" },
};
const inOrder = Object.values(FINISHES);

export const finishOf = (rank: number, chosen?: Finish) => (chosen ? FINISHES[chosen] : inOrder[(rank - 1) % inOrder.length]);
export { glitter, ring };

// Pictures, not CSS gradients, for the same reason as the foil of the pack. Loaded ahead of time.
for (const src of [glitter, ring, ...inOrder.map(({ picture }) => picture)]) {
  const image = new Image();
  image.src = src;
  image.decode().catch(() => {}); // Not loaded yet: the card still has its plain colour.
}
