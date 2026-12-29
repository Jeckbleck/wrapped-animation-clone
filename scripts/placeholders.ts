// Makes a placeholder story and stand-in media for it. Never overwrites a file.
import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { EXAMPLE_STORY, FOLDERS, STORY, makeFolders } from "./paths.ts";

makeFolders();
if (!existsSync(STORY)) copyFileSync(EXAMPLE_STORY, STORY);

const picture = (width: number, height: number, sky: string, hill: string, sun: string) => Buffer.from(`
  <svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 100 100" preserveAspectRatio="none">
    <rect width="100" height="100" fill="${sky}"/>
    <ellipse cx="68" cy="34" rx="${1500000 / width / 100}" ry="${1500000 / height / 100}" fill="${sun}"/>
    <path d="M0 72 Q25 48 50 68 T100 60 V100 H0Z" fill="${hill}"/>
  </svg>`);

const photos = {
  "placeholder-portrait.jpg": picture(1500, 2000, "#f7b267", "#7a3b69", "#fff1d0"),
  "placeholder-landscape.jpg": picture(2000, 1333, "#86bbd8", "#2f4858", "#f6ae2d"),
};
for (const [name, svg] of Object.entries(photos)) {
  const file = path.join(FOLDERS.image, name);
  if (!existsSync(file)) await sharp(svg).jpeg({ quality: 90 }).toFile(file);
}

const video = path.join(FOLDERS.video, "placeholder-video.mp4");
if (!existsSync(video)) {
  execFileSync("ffmpeg", [
    "-v", "error", "-f", "lavfi", "-i", "testsrc2=size=1080x1920:rate=30:duration=5",
    "-f", "lavfi", "-i", "sine=frequency=330:duration=5",
    "-c:v", "libx264", "-pix_fmt", "yuv420p", "-c:a", "aac", "-shortest", video,
  ]);
}
