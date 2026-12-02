'use client';

import ApertureLight from './ApertureLight';
import WarpStreaks from './WarpStreaks';
import Flash from './Flash';

/** Scene 3: light beyond the iris, the warp tunnel and the light flash. The iris itself lives in the logo shader. */
export default function DiveScene() {
  return (
    <>
      <ApertureLight />
      <WarpStreaks />
      <Flash />
    </>
  );
}
