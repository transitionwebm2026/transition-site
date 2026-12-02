'use client';

import { useFrame } from '@react-three/fiber';
import { updateScore } from '@/lib/audio/score';

/** Drives the generative score from the render loop (same clock as the picture). Idle while sound is off. */
export default function SoundDirector() {
  useFrame((_, delta) => updateScore(Math.min(delta, 0.1)));
  return null;
}
