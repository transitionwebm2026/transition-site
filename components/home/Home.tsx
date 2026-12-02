'use client';

import { useStore } from '@/lib/store';
import HomeJourney from './HomeJourney';
import StaticHome from '../static/StaticHome';

/** The 3D scroll journey, or the static page when the device has no WebGL2. */
export default function Home() {
  const webgl = useStore((s) => s.webgl);
  return webgl === false ? <StaticHome /> : <HomeJourney />;
}
