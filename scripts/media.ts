// Converts everything in media-src/ into browser-ready files in public/media/.
import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, readFile, rename, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";
import convertHeic from "heic-convert";
import sharp from "sharp";
import { gridPictures, mediaKind, outputName, posterName, thumbName } from "../src/content/media.ts";
import { COVERS, OUTPUT, SOURCE, makeFolders, originals } from "./paths.ts";

const run = promisify(execFile);

/** Checks the contents, because phones and chat apps often mislabel these files. */
function isHeic(file: Buffer): boolean {
  return file.toString("latin1", 4, 8) === "ftyp" && !file.toString("latin1", 8, 12).startsWith("avi");
}

async function convertImage(input: string, output: string) {
  let file: Buffer = await readFile(input);
  if (isHeic(file)) {
    file = Buffer.from(await convertHeic({ buffer: file as unknown as ArrayBuffer, format: "JPEG", quality: 0.95 }));
  }
  await sharp(file)
    .rotate()
    .resize({ width: 2160, height: 2160, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 85 })
    .toFile(output);
}

async function isHdr(input: string): Promise<boolean> {
  const { stdout } = await run("ffprobe", [
    "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=color_transfer", "-of", "csv=p=0", input,
  ]);
  return /arib-std-b67|smpte2084/.test(stdout);
}

const TONE_MAP =
  "zscale=t=linear:npl=100,format=gbrpf32le,zscale=p=bt709,tonemap=hable:desat=0,zscale=t=bt709:m=bt709:r=tv,";

async function convertVideo(input: string, output: string) {
  const scale = "scale='trunc(min(1080,iw)/2)*2':-2";
  await run("ffmpeg", [
    "-v", "error", "-y", "-i", input, "-map", "0:v:0", "-map", "0:a:0?", "-map_metadata", "-1",
    "-vf", `${(await isHdr(input)) ? TONE_MAP : ""}${scale},format=yuv420p`,
    "-c:v", "libx264", "-crf", "22", "-preset", "slow",
    "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart", output,
  ]);
}

/** Taken from the converted video, so its colours match. */
async function convertPoster(video: string, output: string) {
  const { stdout } = await run(
    "ffmpeg",
    ["-v", "error", "-i", video, "-frames:v", "1", "-f", "image2pipe", "-c:v", "png", "-"],
    { encoding: "buffer", maxBuffer: 64 * 1024 * 1024 },
  );
  await sharp(stdout).webp({ quality: 80 }).toFile(output);
}

/** For the moving grid, which shows dozens at once. Made from the converted photo or the still of a video. */
async function convertThumb(input: string, output: string) {
  await sharp(input).resize({ width: 480, height: 600, fit: "cover" }).webp({ quality: 78 }).toFile(output);
}

/** Silence at the end, which would be a gap every time a song starts over. It is cut from the start of the reversed song. */
const CUT_SILENT_END = "areverse,silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.2,areverse";

async function convertAudio(input: string, output: string) {
  await run("ffmpeg", ["-v", "error", "-y", "-i", input, "-map", "0:a:0", "-map_metadata", "-1", "-af", CUT_SILENT_END, "-c:a", "aac", "-b:a", "192k", output]);
}

/** Whether part of a picture is see-through. Cut-outs are made for one slide and would look odd in the grid. */
async function isCutOut(picture: string): Promise<boolean> {
  return (await sharp(picture).metadata()).hasAlpha === true && !(await sharp(picture).stats()).isOpaque;
}

/** Skips files already converted. Writes to a temporary name, so a stopped run leaves nothing half-made. */
async function convert(input: string, name: string, job: (input: string, output: string) => Promise<void>) {
  const output = path.join(OUTPUT, name);
  if (existsSync(output) && (await stat(output)).mtimeMs >= (await stat(input)).mtimeMs) return false;
  const partial = path.join(OUTPUT, `.partial-${name}`);
  try {
    await job(input, partial);
    await rename(partial, output);
  } finally {
    await rm(partial, { force: true });
  }
  return true;
}

function explain(error: unknown): string {
  const { code, path: command, stderr, message } = error as NodeJS.ErrnoException & { stderr?: string | Buffer };
  if (code === "ENOENT" && /^ff(mpeg|probe)$/.test(command ?? "")) {
    return "ffmpeg is not installed. Run: winget install Gyan.FFmpeg, then open a new terminal";
  }
  return stderr?.toString().trim() || message;
}

makeFolders();
await mkdir(OUTPUT, { recursive: true });

let failed = 0;
const ready: string[] = [];
const seen = new Map<string, string>();
for (const input of originals()) {
  const file = path.basename(input);
  const shown = path.relative(SOURCE, input);
  const kind = mediaKind(file);
  if (!kind) {
    console.log(`skipped    ${shown} (not a photo, video or audio file)`);
    continue;
  }
  const output = outputName(file)!;
  const twin = seen.get(output);
  if (twin) {
    failed++;
    console.error(`FAILED     ${shown}: has the same name as ${twin}. Rename one of them`);
    continue;
  }
  seen.set(output, shown);
  try {
    const job = { image: convertImage, video: convertVideo, audio: convertAudio }[kind];
    let changed = await convert(input, output, job);
    if (kind === "video") changed = (await convert(path.join(OUTPUT, output), posterName(file), convertPoster)) || changed;
    if (kind !== "audio") {
      const picture = path.join(OUTPUT, kind === "video" ? posterName(file) : output);
      changed = (await convert(picture, thumbName(file), convertThumb)) || changed;
      if (path.dirname(input) !== COVERS && !(await isCutOut(picture))) ready.push(file);
    }
    console.log(`${changed ? "converted " : "up to date"} ${shown}`);
  } catch (error) {
    failed++;
    console.error(`FAILED     ${shown}: ${explain(error)}`);
  }
}
await writeFile(path.join(OUTPUT, "grid.json"), JSON.stringify(gridPictures(ready)));
if (failed) process.exit(1);
