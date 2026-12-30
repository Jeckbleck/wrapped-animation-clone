import { thumbUrl } from "../content/media.ts";

/** Every photo and video in media-src, by original name. "npm run media" writes the list. */
export const library: string[] = [];
const held: HTMLImageElement[] = [];

/** Runs once as the show starts, so the small pictures are ready long before their slide. */
fetch("/media/grid.json")
  .then((response) => response.json())
  .then((names: string[]) => {
    library.push(...names);
    for (const name of names) {
      const image = new Image();
      image.src = thumbUrl(name);
      held.push(image);
    }
  })
  .catch(() => {}); // No list yet: the grid makes do with the five moments.
