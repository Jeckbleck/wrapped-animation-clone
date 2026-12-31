# Memories Wrapped

A tap-through "year in review" for a group of friends: joke stats, photos and videos in a vertical frame, played from one computer to a room full of people.

Each answer stays hidden until the presenter reveals it, so the room has time to place bets. Only videos move on by themselves when they end: a fullscreen one to the next slide, one in a photo stack or picture grid to the next entry, and the last one in a grid to the next slide.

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
2. Go to a slide and choose its title, backdrop, theme and pattern, and the transition that leads into it. Changes show at once.
3. Press **Save**. This writes `content/look.json`.
4. Run `npm run build` before the show. The menu itself is not part of the build.

To see a transition again, press Left arrow, then Shift + Right arrow. Going back, or jumping with the bars at the top, always uses a quick, plain fade.

- To keep one backdrop going over several slides, choose **Same as slide …** and the `plain` transition. The pattern carries on without a break and only the text changes.
- `morph` bends one shape into the next. It looks best between shapes made of bands, which is all of them except blocks, blades and light speed.
- Between two videos there is no pattern to work with, so `light speed` shows best there.
- Text and the light behind pictures take their colours from the backdrop's theme, and text on a full-screen photo or video takes its colour from that picture. **Text colour** and **Light behind pictures** in the menu change this for one slide. For the light, **Size** is how far it fades out and **Spread** is how much of it is solid before the fade. Strength 0 turns it off. Up to 100, **Calm middle** clears the middle for the text. From there to 200, the pattern also draws back to the corners, dims and loses detail. Below 60, text gets a stronger dark halo.
- **Title** sets the text of one slide: alignment, italic, capitals, size, line spacing, letter spacing, thickness, tilt and position, and the size of smaller text under it. The numbers for size and line spacing are percentages of the normal design. **Same as slide …** copies the title settings of the last slide that has a title. The title on the card pack, the chosen song and the names on a `top5` photo keep their own design.
- A slide without a look keeps its flat colour and ribbon. A slide with a backdrop uses light text.
- Videos and `memory` slides cover the whole frame, so they only have a transition. The picture grid and the calendar keep their own opening.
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
| `basic` | `title`, and optionally `text`, `value` and `unit` (a number that counts up as the slide opens), `fill` (`true` makes the title as large as its longest word allows, when there is nothing but a title), `media` (a photo or video), `alt`, `hasSound`. In place of `media` it can have `pictures`, one to twelve files for a turning 3D carousel |
| `video` | `src`, `alt`, and optionally `text`, `hasSound`, `fit` |
| `top5` | `title`, optionally `layout`, and exactly five `entries`, first place first. Each has a `label`, and optionally `media`, `alt`, `hasSound` |
| `cards` | `title` (on the pack), optionally `rankingTitle` (above everyone at the end, otherwise the `title` is used there too), `brand` (shown on the pack and every card), optionally `packLabel` and `hint` (small text on and under the pack), and exactly eight `entries`, first place first. Each has a `name`, `tag` and `number` (side strip), exactly four `fields` (each a `label` and a `value`, optionally a `note`), and optionally `photo` and `finish`: `gold`, `violet`, `coral`, `emerald`, `magenta`, `cobalt`, `crimson` or `silver`. Without a `finish`, the cards use them in that order, first place first |
| `calendar` | exactly fifteen `doors` (each a `media` file, and optionally `alt`, `hasSound`, `fit`, and `start` and `end` in seconds), and optionally `picture` (a photo spread across the doors) and `doorSound` |
| `bars` | `title` and `value` (the total, which counts up first), two to eight `entries` (each a `label` and a `value`), and optionally `text` (says what the bars show) |
| `vote` | `title`, `chosenText`, `playUntil` (the `id` of the last slide that plays the chosen song), exactly three `songs` (each a `title` and a `song` file, optionally an `artist` and a `cover` picture), and optionally `text` |
| `vs` | `title`, `left` and `right` (each a `label` and a `value`, and optionally one to four `photos`, back row first), and optionally `caption` |
| `stat` | `kicker`, `value`, `unit`, `caption`, and optionally `image` |
| `memory` | `kind` (`image` or `video`), `src`, `caption`, `alt`, and optionally `hasSound` |

- **Videos** are silent unless `hasSound` is `true`.
- **Carousel:** the `pictures` of a `basic` slide stand in landscape frames on a ring that keeps turning. Use landscape pictures: others lose their top and bottom, and `npm run validate` names them. Videos play without sound and start again when they end. With fewer than seven, they repeat to fill the ring.
- **`video`** fills the whole frame, which cuts the sides off a landscape video. Add `"fit": "contain"` to show all of it over a blurred background.
- **`top5`** first lists the names from A to Z, then each press shows one place, from five to one, then the full list. With `"layout": "stack"` it is a crooked stack of photos instead, which fly in from the right: slide each one left or right, or press as usual, then all five appear together above the list, with first place in the middle. With `"layout": "wordle"` it is a grid of empty letter tiles for words or short jokes: each press turns over one entry, from fifth place down to first. Colours compare its letters with the first-place entry, as in Wordle. Photos are ignored. Notes climb along each row as its tiles turn, with a brighter one on every green tile (`TILES` in `src/audio/volumes.ts`). With `"layout": "grid"` a camera drifts over a full-screen grid of the pictures, without a `title`. Each press sends it looking for the next moment, from five to one, which then opens full screen and plays. The grid fills itself with every photo and video in `media-src/`, so there is nothing to list. Videos show a still there. The five moments only turn up when the camera finds them. The music stops at the first press, the camera makes a sound of its own, and the song carries on with the next slide.
- **`calendar`** is an advent calendar for 17 to 31 December. List the `doors` in that order. It is hung up as one picture, cut into doors and numbered, with notes (`NUMBERS` in `src/audio/volumes.ts`). The doors stand mixed up on the wall. Click any door, or press the Right arrow for the lowest number still shut. The video behind it fills the screen, and shrinks back when it ends, at a click, or at either arrow. The door then shuts and turns grey. The big door, 31, is locked until the others are open: click it twice to open it early. Its video ends the slide. Use `start` and `end` to play part of a long video, so there is no need to trim it. Leaving the slide starts the calendar over.
- **`bars`** starts by itself: one second after the slide opens, the bars race each other for seven seconds. Every showing runs a different race, but all end on the real values and the winner breaks away late. Whoever is ahead lights up. Rising notes follow the highest bar, with a chord at the end (`BARS` in `src/audio/volumes.ts`). A press finishes them early. They stand in the order you list them.
- **`vs`** counts both sides up with the same rising notes as `bars` (`PIE` in `src/audio/volumes.ts`). The `photos` of a side float behind its bar: use PNG files with a transparent background. When the count ends, the losing side turns grey and confetti bursts out from behind the photos of the winning side. A tie has no winner. Pictures with a transparent background are left out of the `grid`.
- **`vote`** waits until you click a record or press `1`, `2` or `3`. Until then the song of the slide before it keeps playing quietly (`MUSIC_WHILE_CHOOSING` in `src/audio/volumes.ts`), or the slide's own `music`. When you pick, it slows to a stop like a record and the chosen song comes in. The next slide opens by itself. Only `Shift` + Right arrow leaves without a choice, and then there is no song. A slide with its own `music` plays that instead.
- **Volumes** of the songs, videos and sound effects are all in `src/audio/volumes.ts`.
- **Card sound:** a `stack` or `cards` slide can have `"cardSound": "flip.mp3"`, a short sound from `media-src/music/` played as each card slides away. A `cards` slide can also have a `tearSound` for opening the pack. Silence at its start is skipped and quiet recordings are made louder.
- **Videos in a `stack` or `grid`** go to the next entry when they end. Photos wait for a press, and so does the last video of a stack. After the last moment of a grid the camera zooms out, the pictures scatter and the next slide follows by itself.
- **Music:** any slide can have `"music": "song.mp3"`, a file in `media-src/music/`. It loops (silence at its end is cut off), carries on if the next slide names the same song, and drops in volume under a video with sound. A slide without `music` is silent.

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
