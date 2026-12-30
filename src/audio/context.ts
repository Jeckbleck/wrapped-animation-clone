let context: AudioContext | undefined;

/** One for all sound effects. Made on first use, because browsers block sound until the first press. */
export const audioContext = () => (context ??= new AudioContext());
