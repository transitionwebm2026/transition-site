/** Live ring state written by <HologramRing /> each frame (read by the Moon terrain to light the ground). */
export const ringState = {
  /** Current (damped) ring rotation around y. */
  rotation: 0,
  /** Per-hologram "front-ness" 0…1. */
  front: new Float32Array(5),
};
