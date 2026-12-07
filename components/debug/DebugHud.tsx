'use client';

import { useEffect, useRef } from 'react';
import { useStore } from '@/lib/store';
import { PHASES, RING_SNAPS } from '@/lib/timeline';

/** When a load mark was set, in ms from navigation ('…' until then). */
const mark = (name: string) => {
  const e = performance.getEntriesByName(name)[0];
  return e ? Math.round(e.startTime) : '…';
};

/** `?debug` overlay: journey progress, phase, ring index, FPS, draw calls, tier. Updates via rAF, no React re-renders. */
export default function DebugHud() {
  const debug = useStore((s) => s.debug);
  const text = useRef<HTMLPreElement>(null);
  const bar = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!debug) return;
    let raf = 0;
    const loop = () => {
      const s = useStore.getState();
      if (text.current) {
        text.current.textContent = [
          `progress  ${s.progress.toFixed(3)}`,
          `phase     ${s.phase}`,
          `ring      ${s.ringIndex + 1}/5`,
          `fps       ${s.perf.fps}`,
          `calls     ${s.perf.calls}`,
          `tris      ${s.perf.triangles.toLocaleString()}`,
          `geo/tex   ${s.perf.geometries}/${s.perf.textures}`,
          `cam       ${s.perf.cam.slice(0, 3).join(', ')}`,
          `fov/asp   ${s.perf.cam[3]} / ${s.perf.cam[4]}`,
          `tier      ${s.tier} (detected ${s.detectedTier})  dpr ${s.dpr}${s.lean ? '  lean (no post)' : ''}`,
          `gpu       ${s.gpu || '…'}`,
          `static    ${s.fallbackReason || 'no (3D)'}`,
          `load      webgl ${s.webgl} entered ${s.entered} tierReady ${s.tierReady}`,
          `          assets ${s.assetsLoaded} live ${s.sceneLive}`,
          `stage     ${s.stage}`,
          `ready     ${mark('scene-ready')} ms  complete ${mark('scene-complete')} ms`,
        ].join('\n');
      }
      if (bar.current) bar.current.style.transform = `scaleX(${s.progress})`;
      raf = requestAnimationFrame(loop);
    };
    loop();
    return () => cancelAnimationFrame(raf);
  }, [debug]);

  if (!debug) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-50 font-mono text-[11px] text-ink">
      <pre ref={text} className="absolute top-3 right-3 rounded border border-line bg-void/80 px-3 py-2 leading-5" />
      <div className="absolute inset-x-0 bottom-0 h-1.5 bg-line">
        <div ref={bar} className="h-full origin-left bg-amber" />
        {PHASES.slice(1).map((ph) => (
          <span key={ph.id} className="absolute -top-1 h-3.5 w-px bg-ink" style={{ left: `${ph.start * 100}%` }} />
        ))}
        {RING_SNAPS.map((p) => (
          <span key={p} className="absolute top-0 h-1.5 w-px bg-void" style={{ left: `${p * 100}%` }} />
        ))}
      </div>
    </div>
  );
}
