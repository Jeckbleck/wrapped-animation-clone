import { useEffect, useState } from "react";
import { DUCKED, MusicPlayer } from "./MusicPlayer.ts";

/** Plays one track, quieter while a video is using its own sound. A held track waits in silence. */
export function useMusic(url: string | null, held: boolean, ducked: boolean, muted: boolean) {
  const [player] = useState(() => new MusicPlayer());

  useEffect(() => player.play(url, held ? 0 : ducked ? DUCKED : 1), [player, url, held, ducked]);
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
