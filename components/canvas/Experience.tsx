'use client';

import dynamic from 'next/dynamic';
import { Component, useEffect, type ReactNode } from 'react';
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

/** WebGL gone (lost context, crashed scene): show the static pages instead of a frozen one. */
const dropScene = () => useStore.setState({ webgl: false, tier: 0, assetsLoaded: true });

/** A lost context usually comes back (backgrounded tab); give it a few seconds before giving up. */
function watchContext(e: Event) {
  const canvas = e.target as HTMLCanvasElement;
  const timer = window.setTimeout(() => canvas.isConnected && dropScene(), 4000);
  canvas.addEventListener('webglcontextrestored', () => window.clearTimeout(timer), { once: true });
}

class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    dropScene();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/**
 * Fixed full-screen layer behind the HTML. Mounts the WebGL scene only on the client and only if WebGL2 exists;
 * otherwise the pages render their static fallbacks (store.webgl === false).
 * The fade layer sits between the canvas and the HTML: reduced-motion station cuts happen under it.
 */
export default function Experience() {
  const webgl = useStore((s) => s.webgl);
  const fade = useStore((s) => s.sceneFade);

  // Capture phase: the event does not bubble, and the canvas appears after this component.
  useEffect(() => {
    document.addEventListener('webglcontextlost', watchContext, true);
    return () => document.removeEventListener('webglcontextlost', watchContext, true);
  }, []);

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
      {webgl && (
        <SceneBoundary>
          <Scene />
        </SceneBoundary>
      )}
      <div className={`absolute inset-0 bg-void transition-opacity duration-300 ${fade ? 'opacity-100' : 'opacity-0'}`} />
    </div>
  );
}
