/** OKLab, where the same step looks equally large in every colour. Takes 0 to 255. */
function oklab(red: number, green: number, blue: number) {
  const [r, g, b] = [red, green, blue].map((value) => {
    const c = value / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return { a: 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, b: 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s };
}

const SLICES = 24;

/**
 * Text colours that go with a picture, from its pixels (red, green, blue, alpha). The strongest colour in it
 * decides the hue. Always light, because the text stands on a dark edge. A grey picture gets nearly white text.
 */
export function matchPicture(pixels: ArrayLike<number>): { title: string; body: string } {
  const slices = Array.from({ length: SLICES }, () => ({ a: 0, b: 0, weight: 0 }));
  for (let i = 0; i < pixels.length; i += 4) {
    const { a, b } = oklab(pixels[i], pixels[i + 1], pixels[i + 2]);
    const chroma = Math.hypot(a, b);
    if (chroma < 0.02) continue; // Grey has no hue to speak of.
    const slice = slices[Math.floor(((Math.atan2(b, a) / (2 * Math.PI) + 1) % 1) * SLICES) % SLICES];
    slice.a += a * chroma;
    slice.b += b * chroma;
    slice.weight += chroma;
  }
  // Neighbouring slices count too, so a colour on the border between two is not split in half.
  const total = (i: number) => [i - 1, i, i + 1].map((n) => slices[(n + SLICES) % SLICES]);
  const best = slices.map((_, i) => total(i)).reduce((a, b) => (sum(b) > sum(a) ? b : a));
  const weight = sum(best);
  const share = weight / (pixels.length / 4);
  const hue = (Math.atan2(best[0].b + best[1].b + best[2].b, best[0].a + best[1].a + best[2].a) * 180) / Math.PI;
  const strength = Math.min(1, share / 0.03);
  const text = (light: number, chroma: number) => `oklch(${light} ${(chroma * strength).toFixed(3)} ${((hue + 360) % 360).toFixed(0)})`;
  return { title: text(0.87, 0.12), body: text(0.93, 0.05) };
}

const sum = (slices: { weight: number }[]) => slices.reduce((total, { weight }) => total + weight, 0);
