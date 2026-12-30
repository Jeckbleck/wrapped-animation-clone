# Memories Wrapped

A tap-through "year in review" for a group of friends: joke stats, photos and videos in a vertical frame, played from one computer to a room full of people.

Each answer stays hidden until the presenter reveals it, so the room has time to place bets. Only videos move on by themselves when they end: a fullscreen one to the next slide, one in a photo stack or picture grid to the next entry.

**Status:** all 22 slides play in order, with music if you add songs. The games (guess, break, race, scratch) and the summary are not built, and the story does not use them.

## Setup

You need [Node.js](https://nodejs.org) 22.12 or newer, and `ffmpeg` for videos and music:

```
winget install Gyan.FFmpeg
```

Open a new terminal afterwards, then, in this folder:

```
npm install
npm run placeholders
npm run media
npm run dev
```

`npm run placeholders` makes stand-in photos, a video and, if you have none yet, `content/story.json` from `content/story.example.json`. The real story and media are never stored in git.

## Running the show

1. Run `npm run build` after your last change.
2. Double-click `start.bat`. It serves the last build and opens the browser.
3. Press `F` for full screen. This also starts the music on the first slide, because browsers block sound until the first key or click.

It works with Wi-Fi off. Opening `dist/index.html` directly does not work.

| Input | Action |
|---|---|
| Click anywhere on the first slide | Start |
| Click the right side, Right arrow or Page Down | Reveal, then next slide |
| Click the left third, Left arrow or Page Up | Previous slide |
| Click a bar at the top | Jump to that slide, from its start. Pointing at a bar shows its number |
| Shift + Right arrow | Skip to the next slide, whatever is happening |
| Space | Pause or resume a video |
| `M` | Mute |
| `F` | Full screen |
| `E` | Edit menu, only in `npm run dev` |

Page Up and Page Down are there for presentation clickers.

## Backdrops and transitions

1. Run `npm run dev` and press `E`. The edit menu opens beside the show.
2. Go to a slide and choose its backdrop, theme and pattern, and the transition that leads into it. Changes show at once.
3. Press **Save**. This writes `content/look.json`.
4. Run `npm run build` before the show. The menu itself is not part of the build.

To see a transition again, press Left arrow, then Shift + Right arrow. Going back, or jumping with the bars at the top, always uses a quick, plain fade.

- To keep one backdrop going over several slides, choose **Same as slide …** and the `plain` transition. The pattern carries on without a break and only the text changes.
- `morph` bends one shape into the next. It looks best between shapes made of bands, which is all of them except blocks, blades and light speed.
- Between two videos there is no pattern to work with, so `light speed` shows best there.
- Text and the light behind pictures take their colours from the backdrop's theme, and text on a full-screen photo or video takes its colour from that picture. **Text colour** and **Light behind pictures** in the menu change this for one slide. For the light, **Size** is how far it fades out and **Spread** is how much of it is solid before the fade. Strength 0 turns it off. Up to 100, **Calm middle** clears the middle for the text. From there to 200, the pattern also draws back to the corners, dims and loses detail. Below 60, text gets a stronger dark halo.
- A slide without a look keeps its flat colour and ribbon. A slide with a backdrop uses light text.
- Videos and `memory` slides cover the whole frame, so they only have a transition. The picture grid keeps its own opening.
- Looks belong to a slide's `id`. After renaming a slide, rename it in `content/look.json` too. `npm run validate` warns about looks that no longer belong to a slide.
- If the show stutters, set **Trail** to 0 on the slides where it happens. It is the heaviest setting.
- Backdrops need WebGL 2. Without it, the show runs with flat colours.

## Adding your own photos and videos

1. Put the original files in `media-src/photos/`, `media-src/videos/` or `media-src/music/`. Song covers go in `media-src/covers/`, which keeps them out of the picture grid. iPhone HEIC photos and MOV videos are fine. Give every file a different name, even across folders.
2. Run `npm run media`.
3. Write the original filename, without the folder, in `content/story.json`:

```json
{
  "id": "beach",
  "type": "memory",
  "theme": "coral",
  "kind": "image",
  "src": "IMG_2041.HEIC",
  "caption": "Nobody checked the tide.",
  "alt": "Us on the beach"
}
```

Run `npm run validate` to check the story. It names the slide and the problem if a file is missing or a field is wrong, and warns when text is too long to read from the back of the room.

## Slides you can use now

Slides play in the order they appear in `content/story.json`. Each needs a unique `id` and a `theme`: `lime`, `coral`, `violet` or `ink`.

| `type` | Fields |
|---|---|
| `intro` | `title`, `subtitle`, `startLabel` |
| `basic` | `title`, and optionally `text`, `value` and `unit` (a number that counts up as the slide opens), `media` (a photo or video), `alt`, `hasSound` |
| `video` | `src`, `alt`, and optionally `text`, `hasSound`, `fit` |
| `top5` | `title`, optionally `layout`, and exactly five `entries`, first place first. Each has a `label`, and optionally `media`, `alt`, `hasSound` |
| `cards` | `title`, `brand` (shown on the pack and every card), optionally `packLabel` and `hint` (small text on and under the pack), and exactly eight `entries`, first place first. Each has a `name`, `tag` and `number` (side strip), exactly four `fields` (each a `label` and a `value`, optionally a `note`), and optionally `photo` and `finish`: `gold`, `violet`, `coral`, `emerald`, `magenta`, `cobalt`, `crimson` or `silver`. Without a `finish`, the cards use them in that order, first place first |
| `bars` | `title` and `value` (the total, which counts up first), two to eight `entries` (each a `label` and a `value`), and optionally `text` (says what the bars show) |
| `vote` | `title`, `chosenText`, `playUntil` (the `id` of the last slide that plays the chosen song), exactly three `songs` (each a `title` and a `song` file, optionally an `artist` and a `cover` picture), and optionally `text` |
| `vs` | `title`, `left` and `right` (each a `label` and a `value`), and optionally `caption` |
| `stat` | `kicker`, `value`, `unit`, `caption`, and optionally `image` |
| `memory` | `kind` (`image` or `video`), `src`, `caption`, `alt`, and optionally `hasSound` |

- **Videos** are silent unless `hasSound` is `true`.
- **`video`** fills the whole frame, which cuts the sides off a landscape video. Add `"fit": "contain"` to show all of it over a blurred background.
- **`top5`** first lists the names from A to Z, then each press shows one place, from five to one, then the full list. With `"layout": "stack"` it is a crooked stack of photos instead: slide each one left or right, or press as usual, then all five appear together above the list. With `"layout": "wordle"` it is a grid of empty letter tiles for words or short jokes: each press turns over one entry, from fifth place down to first. Colours compare its letters with the first-place entry, as in Wordle. Photos are ignored. With `"layout": "grid"` a camera drifts over a full-screen grid of the pictures, without a `title`. Each press sends it looking for the next moment, from five to one, which then opens full screen and plays. The grid fills itself with every photo and video in `media-src/`, so there is nothing to list. Videos show a still there. The five moments only turn up when the camera finds them. The music stops at the first press, the camera makes a sound of its own, and the song carries on with the next slide.
- **`bars`** starts by itself: one second after the slide opens, the bars race each other for seven seconds. Every showing runs a different race, but all end on the real values and the winner breaks away late. Whoever is ahead lights up. A press finishes them early. They stand in the order you list them.
- **`vote`** waits until you click a record or press `1`, `2` or `3`. The song starts, the record plays, and the next slide opens by itself. Only `Shift` + Right arrow leaves without a choice, and then there is no song. A slide with its own `music` plays that instead.
- **Volumes** of the songs, videos and sound effects are all in `src/audio/volumes.ts`.
- **Card sound:** a `stack` or `cards` slide can have `"cardSound": "flip.mp3"`, a short sound from `media-src/music/` played as each card slides away. A `cards` slide can also have a `tearSound` for opening the pack. Silence at its start is skipped and quiet recordings are made louder.
- **Videos in a `stack` or `grid`** go to the next entry when they end. Photos wait for a press, and so does the last moment of a grid.
- **Music:** any slide can have `"music": "song.mp3"`, a file in `media-src/music/`. It loops, carries on if the next slide names the same song, and drops in volume under a video with sound. A slide without `music` is silent.

## Commands

| Command | Purpose |
|---|---|
| `npm run dev` | Development, with live updates |
| `npm run media` | Convert new files from `media-src/` |
| `npm run validate` | Check the story and its media |
| `npm test` | Run the tests |
| `npm run build` | Validate, type-check and build |
| `npm start` | Serve the last build, same as `start.bat` |

## Privacy

`content/story.json`, `media-src/` and `public/media/` are ignored by git, so your text, photos, videos and songs are never committed. Keep your own backup of `content/story.json` and `media-src/`. Only the placeholder text in `content/story.example.json` is shared.

## More detail

- [Design](docs/superpowers/specs/2026-12-26-memories-wrapped-design.md): how the show works, and why

The bundled Sofia Sans fonts have their own licence in `src/assets/fonts/LICENSE.txt`.
