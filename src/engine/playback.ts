import { createContext, useContext } from "react";

type Playback = {
  muted: boolean;
  /** Videos report when their own sound starts and stops, so the music can make room. */
  onVideoSound: (playing: boolean) => void;
};

export const PlaybackContext = createContext<Playback>({ muted: false, onVideoSound: () => {} });
export const usePlayback = () => useContext(PlaybackContext);
