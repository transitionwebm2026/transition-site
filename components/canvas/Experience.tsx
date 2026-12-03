'use client';

import dynamic from 'next/dynamic';
import { Component, useEffect, type ReactNode } from 'react';
import { canRun3D } from '@/lib/capability';
import { useStore } from '@/lib/store';
import NebulaBackdrop from '../static/NebulaBackdrop';

// Imported (fetched and run) only once the entrance is over: it is the heaviest thing on the site.
const Scene = dynamic(() => import('./Scene'), { ssr: false });

/** WebGL gone (lost context, crashed scene): show the static pages instead of a frozen one. */
const dropScene = () => useStore.setState({ webgl: false, tier: 0, assetsLoaded: true, sceneLive: false });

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
 * Fixed full-screen layer behind the HTML. Mounts the WebGL scene only on the client, only on devices that can run it
 * (lib/capability.ts; otherwise the pages render their static fallbacks, store.webgl === false) and only after the
 * entrance, with a CSS sky standing in until it fades up.
 * The fade layer sits between the canvas and the HTML: reduced-motion station cuts happen under it.
 */
export default function Experience() {
  const webgl = useStore((s) => s.webgl);
  const fade = useStore((s) => s.sceneFade);
  const entered = useStore((s) => s.entered || s.shotMode);
  const ready = useStore((s) => s.assetsLoaded);

  // Capture phase: the event does not bubble, and the canvas appears after this component.
  useEffect(() => {
    document.addEventListener('webglcontextlost', watchContext, true);
    return () => document.removeEventListener('webglcontextlost', watchContext, true);
  }, []);

  useEffect(() => {
    void canRun3D().then((ok) => {
      if (ok) {
        useStore.setState({ webgl: true });
        return;
      }
      const shot = new URLSearchParams(window.location.search).has('shot');
      useStore.setState({
        webgl: false,
        tier: 0,
        detectedTier: 0,
        assetsLoaded: true,
        // No preloader runs in screenshot mode, so mark the page as started here.
        ...(shot ? { started: true, startedAt: -1e6 } : {}),
      });
    });
  }, []);

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0">
      {(webgl === false || !ready) && <NebulaBackdrop />}
      {webgl && entered && (
        <SceneBoundary>
          <div className={`absolute inset-0 transition-opacity duration-1000 ${ready ? 'opacity-100' : 'opacity-0'}`}>
            <Scene />
          </div>
        </SceneBoundary>
      )}
      <div className={`absolute inset-0 bg-void transition-opacity duration-300 ${fade ? 'opacity-100' : 'opacity-0'}`} />
    </div>
  );
}
