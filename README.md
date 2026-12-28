# Memories Wrapped

A tap-through "year in review" for a group of friends: joke stats, photos and videos in a vertical frame, played from one computer to a room full of people.

Nothing moves on a timer. Each answer stays hidden until the presenter reveals it, so the room has time to place bets.

**Status:** the intro, stat, photo and video slides work. The games (guess, break, race, scratch), music and the share card are not built yet.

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

`npm run placeholders` makes stand-in photos and a video, because real media is never stored in git.

## Running the show

1. Run `npm run build` after your last change.
2. Double-click `start.bat`. It serves the last build and opens the browser.
3. Press `F` for full screen.

It works with Wi-Fi off. Opening `dist/index.html` directly does not work.

| Input | Action |
|---|---|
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
| `stat` | `kicker`, `value`, `unit`, `caption`, and optionally `image` |
| `memory` | `kind` (`image` or `video`), `src`, `caption`, `alt`, and optionally `hasSound` |

Videos are silent unless `hasSound` is `true`.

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

`media-src/` and `public/media/` are ignored by git, so photos and videos are never committed. Keep your own backup of `media-src/`. The text in `content/story.json` **is** committed, so think about names and private jokes before making the repository public.

## More detail

- [PLAN.md](PLAN.md): the original plan
- [Design](docs/superpowers/specs/2026-12-26-memories-wrapped-design.md): what changed since, and why

The bundled Sofia Sans fonts have their own licence in `src/assets/fonts/LICENSE.txt`.
