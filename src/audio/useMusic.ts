import { useEffect, useState } from "react";
import { MusicPlayer } from "./MusicPlayer.ts";
import { MUSIC, MUSIC_UNDER_VIDEO } from "./volumes.ts";

/** Plays one track, quieter while a video is using its own sound. A held track waits in silence. */
export function useMusic(url: string | null, held: boolean, ducked: boolean, muted: boolean) {
  const [player] = useState(() => new MusicPlayer());
  const volume = held ? 0 : ducked ? MUSIC * MUSIC_UNDER_VIDEO : MUSIC;

  useEffect(() => player.play(url, volume), [player, url, volume]);
  useEffect(() => player.setMuted(muted), [player, muted]);
  useEffect(() => {
    const resume = () => player.resume();
    const onVisibility = () => (document.hidden ? player.pause() : player.resume());
    window.addEventListener("click", resume);
    window.addEventListener("keydown", resume);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("click", resume);
      window.removeEventListener("keydown", resume);
      document.removeEventListener("visibilitychange", onVisibility);
      player.dispose();
    };
  }, [player]);
}
