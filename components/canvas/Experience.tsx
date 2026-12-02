'use client';

import dynamic from 'next/dynamic';
import { useEffect } from 'react';
import { useStore } from '@/lib/store';

function hasWebGL2(): boolean {
  try {
    const c = document.createElement('canvas');
    return !!c.getContext('webgl2');
  } catch {
    return false;
  }
}

const loadScene = () => import('./Scene');
// Start fetching the 3D chunk as soon as this module runs (in parallel with hydration) instead of after the
// first effects — it is the long pole of the preloader on slow networks.
if (typeof window !== 'undefined' && hasWebGL2()) void loadScene();
const Scene = dynamic(loadScene, { ssr: false });

/**
 * Fixed full-screen layer behind the HTML. Mounts the WebGL scene only on the client and only if WebGL2 exists;
 * otherwise the pages render their static fallbacks (store.webgl === false).
 * The fade layer sits between the canvas and the HTML: reduced-motion station cuts happen under it.
 */
export default function Experience() {
  const webgl = useStore((s) => s.webgl);
  const fade = useStore((s) => s.sceneFade);

  useEffect(() => {
    const ok = hasWebGL2();
    if (!ok) {
      const shot = new URLSearchParams(window.location.search).has('shot');
      useStore.setState({
        webgl: false,
        tier: 0,
        detectedTier: 0,
        assetsLoaded: true,
        // No preloader runs in screenshot mode, so mark the page as started here.
        ...(shot ? { started: true, startedAt: -1e6 } : {}),
      });
    } else {
      useStore.setState({ webgl: true });
    }
  }, []);

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0">
      {webgl && <Scene />}
      <div className={`absolute inset-0 bg-void transition-opacity duration-300 ${fade ? 'opacity-100' : 'opacity-0'}`} />
    </div>
  );
}
