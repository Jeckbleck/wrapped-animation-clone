# Memories Wrapped: design

`PLAN.md` stays the base document. This design adds the why and changes the parts listed here. Where the two disagree, this file wins.

Items marked **(proposed)** were not asked for; they are suggestions to accept or strike.

## Why

A look back over the past year and the moments the group shared. Success on 31 December is a room of 10-20 people dying of laughter and placing bets, out loud, on which moment or number wins.

## Goals

- Every reveal lands when Radislav decides, not when a timer does.
- Text is short, concrete and readable from the back of the room.
- Radislav can link any photo or video to any slide alone, by editing one JSON file.

## Non-goals

- Recording bets, names or scores in the app. Betting happens in the room.
- Letting the room change results. All content is fixed before the show.
- Opening the show from other devices. It is possible later with Vite's `--host` flag, but is off.
- Everything already out of scope in `PLAN.md`.

## What would make it a failure

- An answer appearing before the room has finished betting.
- A slide moving on while people are still laughing.
- A stray click spoiling a reveal.

## Approaches considered

1. **Manual reveal (picked).** The slide shows its setup and waits for a tap. Best comic timing; someone has to stay at the computer. Radislav will.
2. **Countdown reveal.** Hands-free, but cuts off arguments or drags.
3. **Bets entered on screen.** Most competitive, but typing for 10-20 people slows the show and adds the most work.

## Slides move in steps

There are no slide timers. This removes `durationMs`, timed auto-advance and the timer tests from `PLAN.md`. Each slide has one or more steps, and "next" moves one step.

| Slide | Before the reveal | After the reveal |
|---|---|---|
| `intro` | Title and Start button | (none) |
| `stat` | Kicker and a large "?" | Number counts up, then the caption |
| `memory` photo | Photo and caption | (none) |
| `memory` video | Plays once, holds its last frame | (none) |
| `guess` | Question and slider | "Lock it in" counts up to the answer, then the reaction text |
| `break` | Chair and counter | Final count and `doneText` |
| `scratch` | Covered photo | Photo and caption |
| `race` | Title and the five names, no values | Bars race, then settle on the ranking |
| `summary` | Totals, save card, replay | (none) |

- The race shows its names in an order that does not give away the ranking, so the room has something to bet on.
- `guess`: Radislav sets the slider to whatever the room shouts loudest. It never changes the answer.
- "Next" during a reveal animation jumps to the end of that animation. It never skips to the next slide.
- **(proposed)** "Next" is ignored for 400 ms after each step, so a double click cannot spoil a reveal.
- Going back opens the previous slide at its first step.
- Progress bars show one segment per slide, filled once that slide is finished.

## Controls

| Input | Action |
|---|---|
| Click right two thirds, or Right arrow | Next step |
| Click left third, or Left arrow | Previous slide |
| Click a progress bar at the top | Jump to that slide, from its start. Pointing at a bar shows its number |
| Space | Pause or resume a video |
| `M`, `F` | Mute, full screen |

- **(proposed)** Page Down and Page Up also work, so a presentation clicker can run the show.
- **(proposed)** Hold-to-pause is dropped. Without timers it has almost no purpose.
- On `guess`, `break` and `scratch`, clicks inside the game never change slide. Right arrow works only once the game is finished.
- **(proposed)** Shift + Right arrow always skips to the next slide, in case a game misbehaves during the show.

## Linking media

1. Put original files in `media-src/`.
2. Run `npm run media`.
3. Write the original filename in `content/story.json`:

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

- `src`, `image` and `music.src` all take original filenames, matched without regard to upper or lower case.
- Converted files keep the full original name (`IMG_2041.HEIC.webp`), so a photo and a video that share a number do not collide.
- A missing file fails validation with the slide `id`, the filename, and whether the original is missing or `npm run media` has not been run.

### iPhone files

- **HEIC:** the standard `sharp` install cannot be relied on to open it. **(proposed)** Add `heic-convert` as a development dependency.
- **HDR video:** detect it with `ffprobe` and tone-map to normal colour, so it does not look washed out.
- `ffmpeg` was not found on this computer on 26 December and must be installed before videos can be processed.
- One real iPhone photo and one real video, supplied by Radislav, are tested in M1. They stay gitignored.

## Look and text

- The frame stays 9:16. On a 1920x1080 screen that is about 608 pixels wide, so type is large and layouts hold one idea each.
- **(proposed)** Validation warns, without failing, when a title, kicker, question or prompt passes 50 characters or a caption passes 60.
- Colours, fonts, brand name and logo are settled during the build. Milestone reviews are the place to do it.

## Changes to milestones

- **M1:** replace the timer and hold checks with: stepping, going back and double-click protection work and are tested; the iPhone photo and video play correctly. A `stat` slide waits for its reveal.
- **M2:** add: each game can be bet on before anything is given away.
- M3, M4 and the order of cuts are unchanged. If the race is cut to a static top 5, it still waits for a tap to reveal.

## Changes from the slide plan (29 December)

Radislav's own slide plan sets the order and types of the 24 slides. It overrides the sections above where they differ.

- **New types:** `basic` (text, with an optional photo or video), `video` (fullscreen, with optional text), `top5` and `vs`.
- `video` slides move on by themselves when the video ends. They are the only slides that do. Within a `stack` or `grid`, a video that ends brings up the next entry, but the slide itself waits.
- `top5` shows the five names in alphabetical order to bet on, then one place per press from five to one, then the full list.
- `top5` with `"layout": "stack"` (slide 7): photos in a crooked stack, fifth place on top, with the name below. Each is dragged left or right, or pressed away. The last one gives way to all five photos overlapping slightly, sized by rank, above the written list.
- `top5` with `"layout": "wordle"` (slide 17): words and jokes as rows of letter tiles, empty at first. Each press turns over one row, fifth place first. Grey, yellow and green compare its letters with the winner, which comes last, all green, with a hop. Long jokes wrap between words and the tiles shrink to fit.
- `top5` with `"layout": "grid"` (slide 15): a camera drifts over an endless grid of pictures that fills the whole screen, without a title. The one in the middle is twice the size, the four around it half as much larger. Each press sends the camera wandering for over a second to the next moment, fifth place first, then it zooms in until the photo or video plays full screen. Presses are ignored until it arrives. The grid shows every photo and video in `media-src/`, videos as stills, from small copies and a list (`grid.json`) that `npm run media` makes. The five moments appear only when found.
- `cards` (slide 9) replaces three top 5 slides, which makes 23 slides: a sealed foil pack showing the title, which a press or swipe tears open along the top. The foil is our own generated picture. Out comes a neat, gently floating deck of eight character cards, one per person, last place on top, slid away like the photo stack under a big "#8" to "#1". Then everyone's photo in a circle, sized by rank and never overlapping, above the names from 1 to 8.
- `bars` (slide 12): a total counts up, then one second after the slide opens upright bars race for seven seconds, one per person, in bursts and stalls. The race is made up fresh each time from 150 tries, picking one with several changes of leader and a late winner. Everyone ends on their real value. The leader is lit up. A press finishes it early.
- `vote` (slide 13): three spinning records in sleeves with cover art. The chosen one moves to the middle, comes out, starts its song and grows until it covers the slide, which opens the next one. The song plays through slide 19 and pauses on slide 15 once the moments start, where a generated whoosh follows the camera.
- `vs` starts as an even pie with hidden numbers. A press starts both counts; the loser leads first and the winner overtakes late.
- The intro loops until someone presses anywhere on it.
- Music belongs to slides instead of the whole story. The same song on neighbouring slides plays without a break.
- `guess`, `break`, `scratch`, `race` and `summary` are not used, so they are not built.
- Every transition is the quick fade for now, except into slide 15: the screen goes dark and the grid of pictures bursts out of a single point.

## Left to the builder

Component structure, animation curves, how race lead changes are scripted, and placeholder media, all within `PLAN.md`.
