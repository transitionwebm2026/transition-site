'use client';

import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group } from 'three';
import { useStore } from '@/lib/store';
import { RING, VISIBILITY, windowAlpha } from '@/lib/timeline';
import HologramRing from './HologramRing';
import MoonSurface from './MoonSurface';

/** Scene 4: the hologram ring standing on the Moon, under a low near-Sun light, with the Earth in the sky. */
export default function InnerWorld() {
  const group = useRef<Group>(null);

  useFrame(() => {
    const s = useStore.getState();
    group.current!.visible = windowAlpha(s.progress, VISIBILITY.inner) > 0.001 && !s.off.has('inner');
  });

  return (
    <group ref={group}>
      <MoonSurface />
      <group position={[RING.center[0], RING.center[1], RING.center[2]]}>
        <HologramRing />
      </group>
    </group>
  );
}
