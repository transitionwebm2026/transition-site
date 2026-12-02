/**
 * Shared between <Meteors /> (writer) and <LogoParticles /> (reader): where each exploding icon is, so the logo
 * particles burst out of the icons themselves and fly into the mark. Plain module state — read in useFrame.
 */
export const MAX_ORIGINS = 34;

export const explosionOrigins = {
  /** The explosion clock (0…1, real time once triggered — see METEORS.clock); the dust bursts on the same clock. */
  E: 0,
  /** QA only (window.__transition.explode): hold the clock at this value instead of running it. */
  hold: null as number | null,
  /** Icons that were on screen when the explosion started (only those seed the logo). */
  count: 0,
  positions: new Float32Array(MAX_ORIGINS * 3),
  /** Each icon's burst delay in E units, so its particles leave exactly when it explodes. */
  delays: new Float32Array(MAX_ORIGINS),
};
