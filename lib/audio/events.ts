/**
 * Sound cues raised by scene components that know things the score can't see (e.g. an icon flying past the
 * camera). Drained by the score every frame. Plain mutable state — never React.
 */
export const soundCues = {
  /** Icons that just flew out past the frame edge: stereo side (−1…1) and closeness (0…1). */
  passes: [] as { pan: number; strength: number }[],
};
