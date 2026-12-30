import { useEffect, useRef } from "react";
import { mediaUrl } from "../content/media.ts";
import { usePlayback } from "../engine/playback.ts";
import { audioContext } from "./context.ts";
import { prepare } from "./prepare.ts";

/**
 * Plays a short sound each time `count` goes up. At 0 it only loads it, so the first one is on time.
 */
export function useSound(src: string | undefined, count: number, loudness: number) {
  const { muted } = usePlayback();
  const quiet = useRef(muted);
  quiet.current = muted;
  const loaded = useRef<{ buffer: AudioBuffer; start: number; gain: number }>(undefined);

  useEffect(() => {
    if (!src) return;
    let live = true;
    fetch(mediaUrl(src))
      .then((response) => response.arrayBuffer())
      .then((data) => audioContext().decodeAudioData(data))
      .then((buffer) => {
        if (live) loaded.current = { buffer, ...prepare(buffer.getChannelData(0), buffer.sampleRate) };
      })
      .catch(() => {}); // The show goes on without it.
    return () => {
      live = false;
      loaded.current = undefined;
    };
  }, [src]);

  useEffect(() => {
    if (count <= 0 || quiet.current || !loaded.current) return;
    const { buffer, start, gain } = loaded.current;
    const audio = audioContext();
    void audio.resume();
    const sound = audio.createBufferSource();
    sound.buffer = buffer;
    const volume = audio.createGain();
    volume.gain.value = gain * loudness;
    // Holds the loudest crackles just under the point where they would distort.
    const limit = audio.createDynamicsCompressor();
    limit.threshold.value = -1;
    limit.knee.value = 0;
    limit.ratio.value = 20;
    limit.attack.value = 0.001;
    limit.release.value = 0.05;
    sound.connect(volume).connect(limit).connect(audio.destination);
    sound.start(0, start);
  }, [count]);
}
