'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { CylinderGeometry, MathUtils, type Group } from 'three';
import { SERVICES } from '@/lib/content';
import { EMPHASIS, HOLO, STEP, angleDiff } from '@/lib/ring';
import { useStore } from '@/lib/store';
import { RING, VISIBILITY, windowAlpha } from '@/lib/timeline';
import { goToService } from '@/lib/transition';
import { createHoloSet } from '../materials/holoMaterials';
import { SYMBOL_MOTION, SYMBOLS_KEY, serviceSymbolSteps } from './symbols';
import { cachedBuild, prebuild, releaseBuild } from '../utils/buildCache';
import { runNow } from '../utils/slice';
import { useTitleTextures } from './titleTextures';
import { ringState } from './ringState';

const lerp = MathUtils.lerp;

/**
 * Small screens (below Tailwind's `md`): the hologram's fine effects turn to haze there, so the symbol is steadier and
 * brighter against a fainter beam, and its name is HTML text instead (components/home/RingOverlay.tsx).
 */
const SMALL = { width: 768, flat: 0.85, surface: 0.42, lines: 1.6, beam: 0.5 };

/** Holograms only react in the ring phase of the journey (the group is invisible elsewhere, but raycasts still hit). */
function interactive() {
  const s = useStore.getState();
  return s.mode === 'journey' && s.progress >= RING.start - 0.01;
}

/** Clicks on HTML controls bubble to the canvas event source too — ignore those. */
function fromHtmlControl(e: ThreeEvent<MouseEvent>) {
  const t = e.nativeEvent.target as Element | null;
  return !!t?.closest?.('a, button, input, select, textarea, [role="button"]');
}

/** Builds the service symbols ahead of the ring mounting, one per task. */
export const prepareRingSymbols = () => prebuild(SYMBOLS_KEY, serviceSymbolSteps);

/**
 * Five holograms on a ring, facing the centre. The ring's own turn count (wheel/swipe/keys in the ring, buttons,
 * clicks — see useRingCarousel) or the service page drives the rotation; the front one is larger and brighter.
 * Hover brightens, speeds up the scan and adds glitches; click opens the service (or turns a side one to the front).
 */
export default function HologramRing() {
  const titles = useTitleTextures();
  const small = useThree((s) => s.size.width < SMALL.width);
  const sets = useMemo(() => SERVICES.map((_, i) => createHoloSet(i * 1.37 + 0.5, titles[i])), [titles]);
  // Prepared ahead, a symbol per task (prepareRingSymbols); built here at once only if that has not happened.
  const symbols = useMemo(() => cachedBuild(SYMBOLS_KEY, () => runNow(serviceSymbolSteps())), []);
  const beamGeo = useMemo(() => {
    const { height, top, bottom } = HOLO.beam;
    const g = new CylinderGeometry(top, bottom, height, 48, 1, true);
    g.translate(0, height / 2, 0);
    return g;
  }, []);

  const ring = useRef<Group>(null);
  const items = useRef<(Group | null)[]>([]);
  const symbolRefs = useRef<(Group | null)[]>([]);
  const state = useRef({ hover: SERVICES.map(() => 0), panel: 1, snap: -1 });

  useEffect(
    () => () => {
      sets.forEach((s) => s.dispose());
      releaseBuild(SYMBOLS_KEY);
      symbols.forEach((s) => {
        s.surface.dispose();
        s.edges.dispose();
      });
      beamGeo.dispose();
    },
    [sets, symbols, beamGeo],
  );

  useFrame((_, delta) => {
    const s = useStore.getState();
    const vis = windowAlpha(s.progress, VISIBILITY.inner);
    const service = s.mode === 'service';
    const r = ring.current!;
    // Journey: the endless turn count (it keeps going round, both ways). Service page: that hologram, the short way.
    const target = service ? r.rotation.y + angleDiff(s.serviceIndex * STEP, r.rotation.y) : s.ringTurn * STEP;
    if (state.current.snap !== s.snapId) {
      state.current.snap = s.snapId;
      r.rotation.y = target;
    } else {
      r.rotation.y = MathUtils.damp(r.rotation.y, target, 5, delta);
    }
    state.current.panel = MathUtils.damp(state.current.panel, service ? 0 : 1, 4, delta);
    ringState.rotation = r.rotation.y;
    const dt = delta * (s.reducedMotion ? 0.3 : 1);

    sets.forEach((set, i) => {
      const front = 1 - MathUtils.smoothstep(Math.abs(angleDiff(i * STEP, r.rotation.y)), 0, STEP * 0.85);
      ringState.front[i] = front;
      const hover = (state.current.hover[i] = MathUtils.damp(state.current.hover[i], s.hovered === i ? 1 : 0, 8, delta));
      const k = lerp(EMPHASIS.intensity[0], EMPHASIS.intensity[1], front) * (1 + hover * EMPHASIS.hoverBoost) * vis;
      const active = service && i === s.serviceIndex;

      set.shared.uTime.value += dt;
      set.shared.uScan.value = 1 + hover * EMPHASIS.hoverScan;
      set.shared.uGlitch.value = s.reducedMotion || small ? 0 : lerp(EMPHASIS.glitch[0], EMPHASIS.glitch[1], hover);
      set.shared.uFlat.value = small ? SMALL.flat : 0;
      // The filled faces stack up to a white blot there; the drawn lines carry the shape.
      set.intensity.surface.value = small ? k * SMALL.surface : k;
      set.intensity.lines.value = small ? k * SMALL.lines : k;
      set.intensity.panel.value = small ? 0 : k;
      set.intensity.beam.value =
        lerp(EMPHASIS.beam[0], EMPHASIS.beam[1], front) * vis * (active ? 0.55 : 1) * (small ? SMALL.beam : 1);
      // On a service page the emitter disc sits behind the content on portrait screens — keep it low.
      set.intensity.disc.value = lerp(0.5, 1, front) * vis * (active ? 0.35 : 1);
      set.panelOpacity.value = state.current.panel;

      const item = items.current[i];
      if (item) item.scale.setScalar(lerp(EMPHASIS.scale[0], EMPHASIS.scale[1], front));
      const sym = symbolRefs.current[i];
      if (sym) {
        const t = set.shared.uTime.value;
        if (SYMBOL_MOTION[SERVICES[i].symbol] === 'spin') sym.rotation.y += dt * (0.35 + hover * 0.6);
        else sym.rotation.y = Math.sin(t * (0.45 + hover * 0.4) + i) * 0.55;
        sym.position.y = HOLO.symbolY + Math.sin(t * 0.8 + i) * 0.05;
      }
    });
  });

  const onOver = (i: number) => (e: ThreeEvent<PointerEvent>) => {
    if (!interactive()) return;
    e.stopPropagation();
    useStore.setState({ hovered: i });
    document.body.style.cursor = 'pointer';
  };
  const onOut = (i: number) => () => {
    if (useStore.getState().hovered === i) useStore.setState({ hovered: -1 });
    document.body.style.cursor = '';
  };
  const onClick = (i: number) => (e: ThreeEvent<MouseEvent>) => {
    if (!interactive() || fromHtmlControl(e)) return;
    e.stopPropagation();
    if (useStore.getState().ringIndex === i) goToService(SERVICES[i].slug);
    else useStore.getState().ringTo(i);
  };

  return (
    <group ref={ring}>
      {SERVICES.map((service, i) => {
        const a = i * STEP;
        const set = sets[i];
        const sym = symbols[i];
        return (
          <group key={service.slug} position={[RING.radius * Math.sin(a), 0, -RING.radius * Math.cos(a)]} rotation-y={-a}>
            <group ref={(el) => void (items.current[i] = el)}>
              <mesh rotation-x={-Math.PI / 2} position-y={0.01} material={set.disc}>
                <planeGeometry args={[HOLO.discRadius * 5.2, HOLO.discRadius * 5.2]} />
              </mesh>
              <mesh geometry={beamGeo} material={set.beam} />
              <group ref={(el) => void (symbolRefs.current[i] = el)} position-y={HOLO.symbolY} scale={HOLO.symbolScale}>
                <mesh geometry={sym.surface} material={set.surface} />
                <lineSegments geometry={sym.edges} material={set.lines} />
              </group>
              <mesh position-y={HOLO.title.y} material={set.panel}>
                <planeGeometry args={[HOLO.title.width, HOLO.title.height]} />
              </mesh>
            </group>
            {/* Hit area for hover/click (transparent, never rendered visibly). */}
            <mesh position-y={HOLO.hit.y} onPointerOver={onOver(i)} onPointerOut={onOut(i)} onClick={onClick(i)}>
              <planeGeometry args={[HOLO.hit.width, HOLO.hit.height]} />
              <meshBasicMaterial transparent opacity={0} depthWrite={false} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}
