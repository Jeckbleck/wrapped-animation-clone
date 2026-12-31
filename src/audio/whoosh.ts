import { audioContext } from "./context.ts";
import { WHOOSH } from "./volumes.ts";

export type Movement = { pullBack: number; wander: number; rest: number; zoom: number; thud?: boolean };

/** Wind that swells and fades with the camera, then a rush and a soft thud as it dives into a moment. */
export function scheduleWhoosh(audio: BaseAudioContext, { pullBack, wander, rest, zoom, thud: lands = true }: Movement) {
  const start = audio.currentTime + 0.01;
  const dive = start + pullBack + wander + rest;
  const end = dive + zoom;

  const noise = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate);
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  const wind = audio.createBufferSource();
  wind.buffer = noise;
  wind.loop = true;

  const tone = audio.createBiquadFilter();
  tone.type = "bandpass";
  tone.Q.value = 1.4;
  tone.frequency.setValueAtTime(250, start);
  tone.frequency.exponentialRampToValueAtTime(1300, start + pullBack + wander * 0.5);
  tone.frequency.exponentialRampToValueAtTime(300, dive - rest / 2);
  tone.frequency.exponentialRampToValueAtTime(2600, dive + zoom * 0.7);
  tone.frequency.exponentialRampToValueAtTime(200, end);

  const force = audio.createGain();
  force.gain.setValueAtTime(0.001, start);
  force.gain.linearRampToValueAtTime(1.6, start + pullBack + wander * 0.4);
  force.gain.linearRampToValueAtTime(0.15, dive - rest / 2);
  force.gain.linearRampToValueAtTime(1.5, dive + zoom * 0.65);
  force.gain.exponentialRampToValueAtTime(0.001, end + 0.1);

  const thud = audio.createOscillator();
  thud.frequency.setValueAtTime(110, end - 0.15);
  thud.frequency.exponentialRampToValueAtTime(40, end + 0.2);
  const weight = audio.createGain();
  weight.gain.setValueAtTime(0, end - 0.15);
  weight.gain.linearRampToValueAtTime(0.6, end - 0.12);
  weight.gain.exponentialRampToValueAtTime(0.001, end + 0.25);

  const volume = audio.createGain();
  volume.gain.value = WHOOSH;
  wind.connect(tone).connect(force).connect(volume);
  if (lands) thud.connect(weight).connect(volume);
  volume.connect(audio.destination);
  wind.start(start);
  wind.stop(end + 0.15);
  thud.start(end - 0.15);
  thud.stop(end + 0.3);
  return volume.gain;
}

/** Plays it now. Returns a way to cut it short. */
export function whoosh(movement: Movement): () => void {
  const context = audioContext();
  void context.resume();
  const volume = scheduleWhoosh(context, movement);
  return () => volume.setTargetAtTime(0, context.currentTime, 0.04);
}
