'use client';

import dynamic from 'next/dynamic';
import { Component, Fragment, useEffect, type ReactNode } from 'react';
import { canRun3D } from '@/lib/capability';
import { useStore } from '@/lib/store';
import { clearBuilds } from './utils/buildCache';
import { detectTier, resetTierAfterCrash } from './detectTier';
import NebulaBackdrop from '../static/NebulaBackdrop';

// Imported (fetched and run) only once the entrance is over: it is the heaviest thing on the site.
// Not from this module's top level: it would then download alongside the page's own code, and on a slow network that
// delays hydration (and the shutter opening) by as long as the scene's code takes to arrive.
const loadScene = () => import('./Scene');
const Scene = dynamic(loadScene, { ssr: false });

// The GPU check runs in a worker (nothing to download): ask as soon as this code runs, without waiting for hydration.
// The answer is only acted on in the effect below, so the first render matches the server's.
if (typeof window !== 'undefined') void canRun3D();

/** WebGL gone for good (lost context, crashed scene): show the static pages instead of a frozen one. */
const dropScene = (reason: string) =>
  useStore.setState({ webgl: false, tier: 0, assetsLoaded: true, sceneLive: false, fallbackReason: reason });

/**
 * A lost context usually comes back (backgrounded tab, a call, WhatsApp opened from a contact button). The wait only
 * counts while the page is visible: a phone that was away for a minute must not come back to the static pages.
 */
const RESTORE_WAIT = 8000;
let lostCanvas: HTMLCanvasElement | null = null;
let lostTimer = 0;

function armLostTimer() {
  window.clearTimeout(lostTimer);
  if (!lostCanvas || document.visibilityState !== 'visible') return;
  lostTimer = window.setTimeout(() => lostCanvas?.isConnected && dropScene('WebGL context lost and not restored'), RESTORE_WAIT);
}

function watchContext(e: Event) {
  lostCanvas = e.target as HTMLCanvasElement;
  lostCanvas.addEventListener(
    'webglcontextrestored',
    () => {
      lostCanvas = null;
      window.clearTimeout(lostTimer);
    },
    { once: true },
  );
  armLostTimer();
}

const LOAD_WATCHDOG = 25000;

/** A crash while building gets one retry, lighter (tier 1: no post-processing, small bakes), before giving up. */
class SceneBoundary extends Component<{ children: ReactNode }, { attempt: number; failed: boolean }> {
  state = { attempt: 0, failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: Error) {
    if (this.state.attempt === 0) {
      clearBuilds();
      useStore.setState({ tierCap: 1, tier: 1, detectedTier: 1, tierReady: true, sceneLive: false, assetsLoaded: false, stage: 'retry at tier 1' });
      resetTierAfterCrash();
      this.setState({ attempt: 1, failed: false });
    } else {
      dropScene(`scene crashed: ${error?.message ?? error}`);
    }
  }
  private watchdog = 0;
  /** A scene that never finishes loading (a stuck shader compile or driver) is treated like a crash. */
  private arm() {
    window.clearTimeout(this.watchdog);
    this.watchdog = window.setTimeout(() => {
      if (useStore.getState().assetsLoaded) return;
      if (document.visibilityState !== 'visible') return this.arm();
      this.componentDidCatch(new Error(`loading stuck at: ${useStore.getState().stage}`));
    }, LOAD_WATCHDOG);
  }
  componentDidMount() {
    this.arm();
  }
  componentDidUpdate(_: unknown, prev: { attempt: number }) {
    if (prev.attempt !== this.state.attempt) this.arm();
  }
  componentWillUnmount() {
    window.clearTimeout(this.watchdog);
  }
  render() {
    return this.state.failed ? null : <Fragment key={this.state.attempt}>{this.props.children}</Fragment>;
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
  const entered = useStore((s) => s.entered || s.mounting || s.shotMode);
  const ready = useStore((s) => s.assetsLoaded);

  // Capture phase: the event does not bubble, and the canvas appears after this component.
  useEffect(() => {
    document.addEventListener('webglcontextlost', watchContext, true);
    document.addEventListener('visibilitychange', armLostTimer);
    return () => {
      document.removeEventListener('webglcontextlost', watchContext, true);
      document.removeEventListener('visibilitychange', armLostTimer);
    };
  }, []);

  useEffect(() => {
    // Fetch the scene's code in parallel with the GPU check (it is the longest download), except for data-saver visitors.
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    if (!saveData) void loadScene();
    void canRun3D().then((ok) => {
      if (ok) {
        useStore.setState({ webgl: true });
        // During the entrance: fetch the scene's code and rate the GPU now, so mounting the scene waits for neither.
        detectTier();
        return;
      }
      const shot = new URLSearchParams(window.location.search).has('shot');
      useStore.setState({
        webgl: false,
        tier: 0,
        detectedTier: 0,
        fallbackReason: 'device check: no hardware WebGL2, data saver, or very low memory',
        assetsLoaded: true,
        // No preloader runs in screenshot mode, so mark the page as started here.
        ...(shot ? { started: true, startedAt: -1e6 } : {}),
      });
    });
  }, []);

  return (
    // The large viewport height, not `inset-0`: it does not change as a phone's address bar slides away.
    <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-0 z-0 h-lvh">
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
