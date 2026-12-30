import { animate } from "motion";

const FADE_SECONDS = 0.8;
/** How loud music stays under a video with its own sound. */
export const DUCKED = 0.15;

type Track = { audio: HTMLAudioElement; fade?: { stop: () => void } };

/** Loops one track at a time and cross-fades between them. */
export class MusicPlayer {
  private tracks = new Map<string, Track>();
  private current: string | null = null;
  private held = false;
  private muted = false;

  /** Asking for the track already playing keeps it going without a break. At volume 0 it waits where it is. */
  play(url: string | null, volume: number) {
    this.current = url;
    this.held = volume === 0;
    if (url && !this.tracks.has(url)) {
      const audio = new Audio(url);
      audio.loop = true;
      audio.volume = 0;
      audio.muted = this.muted;
      this.tracks.set(url, { audio });
    }
    for (const [name, track] of this.tracks) this.fade(track, name === url ? volume : 0);
    this.resume();
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    for (const { audio } of this.tracks.values()) audio.muted = muted;
  }

  /** Also called on every click and key, because browsers block sound before the first one. */
  resume() {
    const track = this.current && this.tracks.get(this.current);
    if (track && !this.held && track.audio.paused && !document.hidden) track.audio.play().catch(() => {});
  }

  pause() {
    for (const { audio } of this.tracks.values()) audio.pause();
  }

  dispose() {
    for (const { audio, fade } of this.tracks.values()) {
      fade?.stop();
      audio.pause();
    }
    this.tracks.clear();
  }

  private fade(track: Track, target: number) {
    const { audio } = track;
    track.fade?.stop();
    const settle = () => {
      if (target > 0) return;
      audio.pause();
      if (this.current && this.tracks.get(this.current) === track) return; // Held: carries on from here later.
      audio.currentTime = 0; // The next slide to use it starts from the beginning.
    };
    if (audio.volume === target) return settle();
    track.fade = animate(audio.volume, target, {
      duration: FADE_SECONDS,
      ease: "linear",
      onUpdate: (value) => {
        audio.volume = Math.min(1, Math.max(0, value));
      },
      onComplete: settle,
    });
  }
}
