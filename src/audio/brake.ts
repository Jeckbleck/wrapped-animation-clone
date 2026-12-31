/** Seconds a record takes to come to a stop. */
export const BRAKE_SECONDS = 1;
const EDGE = 0.01;
const TAIL = 0.12;

/**
 * Plays a song on from `from` seconds while it slows to a stop, like a record whose player was switched off.
 * A media element cannot do this, because browsers go silent at very low speeds. Returns its volume control.
 */
export function brake(audio: BaseAudioContext, buffer: AudioBuffer, from: number, volume: number): GainNode {
  const now = audio.currentTime;
  const end = now + BRAKE_SECONDS;
  const source = audio.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  source.playbackRate.setValueAtTime(1, now);
  source.playbackRate.linearRampToValueAtTime(0, end);
  const gain = audio.createGain();
  // Short ramps at both ends, so that neither clicks.
  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(volume, now + EDGE);
  gain.gain.setValueAtTime(volume, end - TAIL);
  gain.gain.linearRampToValueAtTime(0, end);
  source.connect(gain).connect(audio.destination);
  source.start(now, from);
  source.stop(end);
  return gain;
}
