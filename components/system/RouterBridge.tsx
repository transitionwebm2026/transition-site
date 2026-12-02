'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { registerRouter } from '@/lib/transition';

/** Makes the Next router available to non-React code (hologram clicks inside the canvas, transitions). */
export default function RouterBridge() {
  const router = useRouter();
  useEffect(() => {
    registerRouter(router);
    return () => registerRouter(null);
  }, [router]);
  return null;
}
