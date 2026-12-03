'use client';

import { Fragment } from 'react';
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
 * In stages, each built in its own task (see Scene.tsx).
 */
export const SPACE_STAGES = [
  <Sky key="sky" />,
  <Fragment key="far">
    <Galaxies />
    <Clouds />
  </Fragment>,
  <Fragment key="stars">
    <Starfield />
    <BrightStars />
    <ShootingStars />
  </Fragment>,
  <Meteors key="meteors" />,
];
