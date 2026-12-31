import { animate } from "motion";
import { brake, BRAKE_SECONDS } from "./brake.ts";
import { audioContext } from "./context.ts";
import type { Moment } from "./songs.ts";

const FADE_SECONDS = 0.8;
/** The chosen song comes in at once, only without a click. */
const DROP_SECONDS = 0.06;

type Track = { audio: HTMLAudioElement; fade?: { stop: () => void }; buffer?: AudioBuffer };

/** Loops one track at a time and cross-fades between them. */
export class MusicPlayer {
  private tracks = new Map<string, Track>();
  private current: string | null = null;
  private held = false;
  private muted = false;
  /** Set while the old song slows down and the new one waits for it. */
  private waiting: ReturnType<typeof setTimeout> | undefined;
  private braking: GainNode | undefined;

  /** Asking for the track already playing keeps it going without a break. At volume 0 it waits where it is. */
  play(url: string | null, volume: number, moment?: Moment) {
    clearTimeout(this.waiting);
    this.waiting = undefined;
    const drops = moment === "drop" && url !== this.current;
    const old = this.current ? this.tracks.get(this.current) : undefined;
    this.current = url;
    this.held = volume === 0;
    if (url && !this.tracks.has(url)) {
      const audio = new Audio(url);
      audio.loop = true;
      audio.volume = 0;
      audio.muted = this.muted;
      this.tracks.set(url, { audio });
    }
    const start = () => {
      this.waiting = undefined;
      for (const [name, track] of this.tracks) this.fade(track, name === url ? volume : 0, drops && name === url ? DROP_SECONDS : FADE_SECONDS);
      this.resume();
    };
    if (drops && old && this.stopLikeARecord(old)) this.waiting = setTimeout(start, BRAKE_SECONDS * 1000);
    else start();
    // Decoded songs are large, so only the one that is about to be stopped is kept.
    for (const [name, track] of this.tracks) if (moment !== "choosing" || name !== url) track.buffer = undefined;
    if (url && moment === "choosing") this.decode(url);
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    for (const { audio } of this.tracks.values()) audio.muted = muted;
    if (muted) this.braking?.disconnect();
  }

  /** Also called on every click and key, because browsers block sound before the first one. */
  resume() {
    const track = this.current && this.tracks.get(this.current);
    if (track && !this.held && !this.waiting && track.audio.paused && !document.hidden) track.audio.play().catch(() => {});
  }

  pause() {
    for (const { audio } of this.tracks.values()) audio.pause();
  }

  dispose() {
    clearTimeout(this.waiting);
    this.waiting = undefined;
    this.braking?.disconnect();
    for (const { audio, fade } of this.tracks.values()) {
      fade?.stop();
      audio.pause();
    }
    this.tracks.clear();
  }

  private decode(url: string) {
    const track = this.tracks.get(url)!;
    if (track.buffer) return;
    fetch(url)
      .then((response) => response.arrayBuffer())
      .then((data) => audioContext().decodeAudioData(data))
      .then((buffer) => {
        if (this.current === url) track.buffer = buffer;
      })
      .catch(() => {}); // It fades out instead.
  }

  /** False when it is not playing or not decoded yet. */
  private stopLikeARecord({ audio, buffer, fade }: Track): boolean {
    if (!buffer || audio.paused) return false;
    const context = audioContext();
    void context.resume();
    fade?.stop();
    if (!this.muted) this.braking = brake(context, buffer, audio.currentTime, audio.volume);
    audio.pause();
    audio.volume = 0;
    audio.currentTime = 0;
    return true;
  }

  private fade(track: Track, target: number, seconds: number) {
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
      duration: seconds,
      ease: "linear",
      onUpdate: (value) => {
        audio.volume = Math.min(1, Math.max(0, value));
      },
      onComplete: settle,
    });
  }
}
