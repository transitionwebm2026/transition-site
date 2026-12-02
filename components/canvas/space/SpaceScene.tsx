'use client';

import Sky from './Sky';
import Galaxies from './Galaxies';
import Clouds from './Clouds';
import Starfield from './Starfield';
import BrightStars from './BrightStars';
import ShootingStars from './ShootingStars';
import Meteors from './Meteors';

/**
 * Scene 1: deep space — the Milky Way band with its nebulae and dust lanes, distant galaxies, dense stars (the
 * brightest with telescope spikes), shooting stars, warm nebula clouds, and the social icons flying at the camera.
 */
export default function SpaceScene() {
  return (
    <>
      <Sky />
      <Galaxies />
      <Clouds />
      <Starfield />
      <BrightStars />
      <ShootingStars />
      <Meteors />
    </>
  );
}
