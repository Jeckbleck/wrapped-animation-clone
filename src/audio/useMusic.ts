import { useEffect, useState } from "react";
import { MusicPlayer } from "./MusicPlayer.ts";
import type { Moment } from "./songs.ts";
import { MUSIC, MUSIC_UNDER_VIDEO, MUSIC_WHILE_CHOOSING } from "./volumes.ts";

/** Plays one track, quieter while a video is using its own sound. A held track waits in silence. */
export function useMusic(url: string | null, held: boolean, ducked: boolean, muted: boolean, moment?: Moment) {
  const [player] = useState(() => new MusicPlayer());
  const volume = held ? 0 : ducked ? MUSIC * MUSIC_UNDER_VIDEO : moment === "choosing" ? MUSIC * MUSIC_WHILE_CHOOSING : MUSIC;

  useEffect(() => player.play(url, volume, moment), [player, url, volume, moment]);
  useEffect(() => player.setMuted(muted), [player, muted]);
  useEffect(() => {
    const resume = () => player.resume();
    const onVisibility = () => (document.hidden ? player.pause() : player.resume());
    window.addEventListener("click", resume, true); // Early, because the progress bar keeps its clicks to itself.
    window.addEventListener("keydown", resume);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("click", resume, true);
      window.removeEventListener("keydown", resume);
      document.removeEventListener("visibilitychange", onVisibility);
      player.dispose();
    };
  }, [player]);
}
