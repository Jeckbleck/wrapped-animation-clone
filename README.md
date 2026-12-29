# Memories Wrapped

A tap-through "year in review" for a group of friends: joke stats, photos and videos in a vertical frame, played from one computer to a room full of people.

Each answer stays hidden until the presenter reveals it, so the room has time to place bets. Only fullscreen videos move on by themselves, when they end.

**Status:** all 24 slides play in order, with music if you add songs. The games (guess, break, race, scratch), the song vote and the summary are not built, and the story does not use them.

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
| Shift + Right arrow | Skip to the next slide, whatever is happening |
| Space | Pause or resume a video |
| `M` | Mute |
| `F` | Full screen |

Page Up and Page Down are there for presentation clickers.

## Adding your own photos and videos

1. Put the original files in `media-src/photos/`, `media-src/videos/` or `media-src/music/`. iPhone HEIC photos and MOV videos are fine. Give every file a different name, even across folders.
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
| `basic` | `title`, and optionally `text`, `media` (a photo or video), `alt`, `hasSound` |
| `video` | `src`, `alt`, and optionally `text`, `hasSound`, `fit` |
| `top5` | `title`, optionally `layout`, and exactly five `entries`, first place first. Each has a `label`, and optionally `media`, `alt`, `hasSound` |
| `vs` | `title`, `left` and `right` (each a `label` and a `value`), and optionally `caption` |
| `stat` | `kicker`, `value`, `unit`, `caption`, and optionally `image` |
| `memory` | `kind` (`image` or `video`), `src`, `caption`, `alt`, and optionally `hasSound` |

- **Videos** are silent unless `hasSound` is `true`.
- **`video`** fills the whole frame, which cuts the sides off a landscape video. Add `"fit": "contain"` to show all of it over a blurred background.
- **`top5`** first lists the names from A to Z, then each press shows one place, from five to one, then the full list. With `"layout": "stack"` it is a crooked stack of photos instead: slide each one left or right, or press as usual, then all five appear together above the list.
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
