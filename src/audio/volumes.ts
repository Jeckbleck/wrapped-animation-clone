// Every volume in the show, from 0 (silent) to 1 (full). Changes are heard as soon as you save while "npm run dev" is running.

/** The songs. */
export const MUSIC = 0.007;
/** What is left of the songs while a video plays its own sound: 0.15 is 15% of MUSIC. */
export const MUSIC_UNDER_VIDEO = 0.15;
/** What is left of the slide 12 song while the room picks one on slide 13: 0.35 is 35% of MUSIC. */
export const MUSIC_WHILE_CHOOSING = 0.35;

/** Every video that has its sound on. */
export const VIDEO = 0.05;

/** The camera on slide 15. */
export const WHOOSH = 0.01;
/** Cards sliding away on slides 7 and 9. */
export const CARD_FLIP = 0.009;
/** The bars rising on slide 12. */
export const BARS = 0.012;
/** The tiles turning over on slide 17. */
export const TILES = 0.012;
/** The two sides counting up on slide 19. */
export const PIE = 0.012;
/** The numbers appearing as the calendar opens on slide 21. */
export const NUMBERS = 0.012;
/** The doors of the calendar on slide 21. */
export const DOOR = 0.009;
/** The pack opening on slide 9. This one may go above 1, because the recording is thin. */
export const PAPER_TEAR = 0.04;
