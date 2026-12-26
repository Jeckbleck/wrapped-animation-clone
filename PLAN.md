# Memories Wrapped: development plan

An interactive, story-style "year in review" app with personal memories and joke stats (for example "Chairs broken: 47"). It runs locally on one computer, in a vertical phone-shaped frame, and is shown to a group of about 10-20 people.

**Deadline:** ready by the evening of Thursday 31 December 2026.

## 1. Decisions already made

| Topic | Decision |
|---|---|
| Runs on | One Windows computer, in the browser, served from `localhost`. No deployment |
| Network | None needed. Everything works with Wi-Fi off |
| Screen | Vertical 9:16 frame, centred and as tall as the window allows |
| Input | Mouse, touch and keyboard |
| Story | One shared story |
| Content | JSON file plus a media folder in the project |
| Database / accounts / password | None |
| Look | Inspired by year-in-review stories, with our own name, logo, colours and fonts. No Spotify name, logo or assets |
| Interactive slides | Guess then reveal, tap to break, scratch card, top 5 race |
| Extras | Background music, downloadable share card |

**Out of scope for v1:** hosting, login, access from other devices, live multiplayer, leaderboards, saved guesses, admin page, per-person stories, analytics.

**Starting point:** an empty git repo at `D:\repota\wrapped-animation-clone` containing only this plan. No code exists yet.

## 2. Stack

- React + TypeScript + Vite
- `motion` (formerly Framer Motion) for animation
- Plain CSS with custom properties for themes
- `zod` to validate the content file
- `vitest` for the logic tests listed in section 9

No server code, router, state library or UI kit. Bundle fonts and all other assets in the project; nothing may load from a CDN.

## 3. Structure

```
content/
  story.json            all text, numbers and slide order
media-src/              original photos, videos, audio (gitignored)
public/media/           processed output used by the app (gitignored)
scripts/
  media.mjs             processes media-src into public/media
  validate-content.ts   schema check + every referenced file exists
src/
  engine/               StoryPlayer, progress bars, gestures, timer, preloader
  slides/               one component per slide type
  audio/                music controller
  share/                share card renderer
  content/schema.ts     zod schema and inferred types
  theme.css
start.bat               double-click to start the show
.gitignore              created first, see below
```

### `.gitignore` (create before anything else)

Create this file and commit it before scaffolding, installing packages or adding any media:

```gitignore
# Personal media: never commit
media-src/
public/media/

# Claude Code
.claude/
CLAUDE.md

# Dependencies and build output
node_modules/
dist/
*.local
*.log
```

- If the scaffolding tool generates its own `.gitignore`, merge the two. Never lose the entries above.
- `dist/` must stay ignored too, because the build copies the media into it.
- Media is not committed, so personal photos never reach GitHub. Keep a separate backup of `media-src/`.

## 4. Content model

Every slide shares these fields:

```ts
type BaseSlide = {
  id: string;
  type: SlideType;
  theme: "lime" | "coral" | "violet" | "ink";
  durationMs?: number; // timed slides only; default 6000
};
```

| `type` | Extra fields | Advances |
|---|---|---|
| `intro` | `title`, `subtitle` | On "Start" |
| `stat` | `kicker`, `value`, `unit`, `caption`, `image?` | Timer |
| `memory` | `src`, `kind: "image" \| "video"`, `caption`, `alt`, `hasSound?` | Timer, or when the video ends |
| `guess` | `question`, `min`, `max`, `step`, `answer`, `unit`, `closeText`, `farText` | "Continue" after the reveal |
| `break` | `prompt`, `total`, `tapsNeeded`, `doneText` | "Continue" when finished |
| `scratch` | `prompt`, `image`, `alt`, `caption` | "Continue" once revealed |
| `race` | `title`, `entries: { label, value }[]` (exactly 5) | Timer, after the animation |
| `summary` | `title`, `stats: { label, value }[]` (3-5), `image?` | Last slide: save card and replay buttons |

Top level: `{ title, year, music: { src }, slides: Slide[] }`.

Example:

```json
{
  "id": "chairs-guess",
  "type": "guess",
  "theme": "coral",
  "question": "How many chairs did we break this year?",
  "min": 0,
  "max": 100,
  "step": 1,
  "answer": 47,
  "unit": "chairs",
  "closeText": "Suspiciously accurate. Were you there?",
  "farText": "Not even close."
}
```

### Placeholder story (12 slides)

1. `intro`: "Your year, wrapped"
2. `stat`: total hours spent deciding where to eat
3. `guess`: how many chairs did we break?
4. `break`: smash them all
5. `memory`: photo
6. `stat`: times someone said "five minutes away"
7. `race`: most used excuses
8. `memory`: video
9. `scratch`: the photo nobody was meant to see
10. `stat`: a joke percentile, such as "top 0.5% of late arrivals"
11. `memory`: group photo
12. `summary`: totals and share card

## 5. Frame and story engine

### Frame

- One 9:16 stage, sized to the largest that fits the window: `height: min(100dvh, 100vw * 16 / 9)`.
- Make the stage a CSS size container and size text and spacing in container units (`cqw`, `cqh`), so slides look identical at any window size. Do not size slide content from the browser window.
- Fill the space on both sides with a dark, blurred version of the current theme. No controls there.
- `F` toggles full screen. Hide the cursor after 3 seconds without movement.
- Text must be readable from across a room: large type, short captions, strong contrast.

### Behaviour

- **Click or tap:** left third of the stage goes back, the rest goes forward. A press under 250 ms is a tap.
- **Hold:** 250 ms or longer pauses the timer, animation and video, and hides the interface. Releasing resumes and does not navigate.
- **Keyboard:** left and right arrows navigate, space pauses, `M` mutes, `F` full screen.
- **Progress bars:** one per slide. Timed slides fill over `durationMs`, video slides follow the video's real position, interactive slides fill when completed.
- **Interactive slides own their gestures.** Dragging, scratching or clicking inside one must never change slide. Auto-advance is off and a "Continue" button appears on completion. Show a small back button, because tap zones are off here.
- **Use Pointer Events** throughout, so mouse and touch share one code path.
- **Going back** to a slide resets it.
- **Tab hidden:** pause everything, music included.
- **Preload** media for the next two slides. Do not start a slide's timer until its media is ready.
- **Reduced motion:** with `prefers-reduced-motion`, replace large movement with fades.

## 6. Interactive slides

- **Guess:** a large slider with a live number. "Lock it in" starts a count-up to the answer, then shows `closeText` if the guess is within 10% of the slider's range, otherwise `farText`.
- **Break:** `tapsNeeded` clicks, about 12, take the counter from 0 to `total`. Each one shakes the chair and throws fragments; it falls apart on the last. Use an original SVG chair in separate pieces.
- **Scratch:** a canvas cover over the photo, erased with `destination-out` while the pointer is held down. At about 50% cleared, fade out the rest. Check cleared area at most every 200 ms on a downsampled canvas. Include a "Reveal" button as a fallback.
- **Race:** five bars grow and swap order, then settle on the final ranking. Script intermediate values so the lead changes at least twice.

## 7. Media, music and share card

### Media script (`npm run media`)

- **Images:** `sharp`, longest side 2160 px, WebP, quality about 85. Apply EXIF rotation, then drop all metadata. Convert HEIC files to JPEG first.
- **Videos:** requires `ffmpeg` on PATH. Phone videos often use formats that browsers on Windows cannot play, so always convert them:

```
ffmpeg -i in.mov -map_metadata -1 -vf "scale=1080:-2" -c:v libx264 -crf 22 -preset slow -pix_fmt yuv420p -c:a aac -b:a 160k -movflags +faststart out.mp4
```

- Landscape photos and videos sit inside the vertical frame over a blurred copy of themselves. Never crop people out automatically.

### Playback

- Music starts inside the "Start" click handler, because browsers block it otherwise. It loops, with a mute button on every slide.
- Videos with `hasSound: true` play with sound. Fade the music down while one plays and back up afterwards.
- Videos without `hasSound` play muted.

### Share card

- Draw a 1080 x 1920 PNG on a canvas from the `summary` data. Wait for `document.fonts.ready` first.
- "Save card" downloads the PNG to the computer, ready to send to the group chat.

## 8. Running it

| Command | Purpose |
|---|---|
| `npm run dev` | Development |
| `npm run media` | Process new photos, videos and music |
| `npm run build` | Validate content, then build |
| `npm start` | Serve the finished build on `localhost` and open the browser |

- `npm start` uses `vite preview --open`. Keep the default `localhost` binding so other devices on the network cannot reach it.
- `start.bat` runs `npm start` from its own folder, so the show starts with a double-click.
- Opening `dist/index.html` directly is not supported: browsers block parts of a built app on `file://`.

## 9. Milestones

Finish and check each one before starting the next.

### M1: Frame and engine (Sat 26 - Sun 27 Dec)
`.gitignore` first, then scaffold, schema, content validation, stage, StoryPlayer, and `intro`, `stat` and `memory` slides, video included.
- [ ] `git status` shows no media, `.claude/` or `CLAUDE.md` files
- [ ] A six-slide story plays from `story.json`, including one video
- [ ] The frame stays 9:16 with identical slide layout at 1366x768, 1920x1080 and full screen
- [ ] Click, hold, keyboard and tab-hidden behave as in section 5
- [ ] Tests cover tap versus hold and timer pause/resume
- [ ] An invalid content file or missing media file fails the build with a readable error

### M2: Interactive slides (Mon 28 - Tue 29 Dec)
Build in this order: guess, break, race, scratch.
- [ ] No interactive gesture changes slide by accident
- [ ] Each slide can be completed, left and replayed
- [ ] Each works with a mouse, and with touch if the computer has it
- [ ] Animations stay smooth in full screen on the computer used for the show

### M3: Music, share card, polish (Tue 29 - Wed 30 Dec)
- [ ] Music starts on "Start", mutes, and fades for videos with sound
- [ ] The share card saves as a sharp PNG
- [ ] Slide transitions and themes are consistent

### M4: Real content and rehearsal (Wed 30 Dec)
- [ ] All placeholder text and media replaced
- [ ] `start.bat` works after a restart, **with Wi-Fi off**
- [ ] Full rehearsal on the actual computer, screen and speakers
- [ ] Captions are readable from the back of the room
- [ ] Everyone pictured is fine with being included

### Thu 31 Dec: buffer
Bug fixes only. Before the show: charger in, notifications off, sleep mode off.

### If time runs short, cut in this order
1. Scratch card (use a normal photo slide)
2. Share card (take a screenshot)
3. Race animation (show a static top 5)

## 10. Content to collect (owner: Radislav)

Can start now, alongside the build.

- [ ] Name for the "brand" and a simple logo idea
- [ ] 5-8 joke stats with numbers and one-line captions
- [ ] Top 5 list for the race
- [ ] 5-10 photos, vertical where possible, including one for the scratch card and one group photo
- [ ] 1-3 videos, ideally under 20 seconds each
- [ ] One music track, as a local audio file

## 11. Working instructions for the coding agent

- Read this whole file first, then work through one milestone at a time. Stop after each for review.
- Use placeholder text and generated placeholder media until M4. Do not invent real memories.
- All copy belongs in `story.json`, never hardcoded in components.
- Check current documentation for `motion` and `vite` before configuring them.
- Do not add dependencies, network requests or features outside this plan without asking.
- Development is on Windows: keep npm scripts cross-platform.
- Never commit `media-src/`, `public/media/`, `dist/`, `.claude/` or `CLAUDE.md`, and never force-add them.
