/**
 * Ties the HTML wordmark to the 3D logo: <Wordmark /> registers its element, <Logo3D /> places it every frame
 * under the mark's projected bounds (left edge, width, bottom) — the original lockup, whatever the camera does.
 */
export const wordmarkAnchor = {
  el: null as HTMLElement | null,
  /** Last values written (skip unchanged frames). */
  last: { x: NaN, y: NaN, w: NaN },
};
