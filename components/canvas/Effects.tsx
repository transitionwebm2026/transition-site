'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import {
  BlendFunction,
  BloomEffect,
  EffectComposer,
  EffectPass,
  NoiseEffect,
  RenderPass,
  SMAAEffect,
  ToneMappingEffect,
  ToneMappingMode,
  VignetteEffect,
} from 'postprocessing';
import { HalfFloatType } from 'three';
import { useStore } from '@/lib/store';
import { post } from './precompilePasses';

/** Bloom's buffer size, as a share of the drawing buffer. */
const BLOOM_SCALE = { mid: 0.35, high: 0.5 } as const;

/**
 * Light post stack: bloom (HDR) → AgX tone mapping → film grain → vignette, then SMAA in its own pass.
 * Built directly on `postprocessing` (the R3F wrapper's single bundle also ships an unused AO library, ~20 KB gz).
 * A device that starts at low tier has no composer; the renderer's own AgX tone mapping takes over.
 * A device that steps down to low tier mid-visit keeps its composer, on fewer pixels: dropping it would switch every
 * program in the scene to its straight-to-screen variant (tone mapping and colour space are compiled in), compiled on
 * the spot — a long freeze. Only `lean` (still too slow at low tier) drops it, once.
 */
export default function Effects() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  const dpr = useThree((s) => s.viewport.dpr);
  const tier = useStore((s) => s.tier);
  const off = useStore((s) => s.off.has('post') || s.lean);
  const live = useStore((s) => s.sceneLive);
  // Until the scene runs, nothing has drawn through it: the composer simply follows the tier (detection may still
  // lower it). From the first frame on, a composer in use is kept.
  const kept = useRef(false);
  if (live && tier > 1) kept.current = true;
  const active = (tier > 1 || kept.current) && !off;

  const stack = useMemo(() => {
    if (!active) return null;
    const composer = new EffectComposer(gl, { frameBufferType: HalfFloatType, multisampling: 0 });
    composer.addPass(new RenderPass(scene, camera));
    const bloom = new BloomEffect({
      mipmapBlur: true,
      luminanceThreshold: 0.6,
      luminanceSmoothing: 0.25,
      intensity: 0.85,
      radius: 0.72,
      resolutionScale: BLOOM_SCALE.mid,
    });
    const toneMapping = new ToneMappingEffect({ mode: ToneMappingMode.AGX });
    const noise = new NoiseEffect({ premultiply: true, blendFunction: BlendFunction.SCREEN });
    noise.blendMode.opacity.value = 0.18;
    const vignette = new VignetteEffect({ offset: 0.28, darkness: 0.72 });
    composer.addPass(new EffectPass(camera, bloom, toneMapping, noise, vignette));
    composer.addPass(new EffectPass(camera, new SMAAEffect()));
    return { composer, bloom };
  }, [gl, scene, camera, active]);
  const composer = stack?.composer ?? null;

  useEffect(() => {
    post.composer = composer;
    return () => {
      post.composer = null;
      composer?.dispose();
    };
  }, [composer]);

  // Bloom's buffers by tier: only their size changes, not the programs.
  useEffect(() => {
    if (stack) stack.bloom.resolution.scale = tier >= 3 ? BLOOM_SCALE.high : BLOOM_SCALE.mid;
  }, [stack, tier]);

  // Match the renderer's drawing buffer (CSS size × DPR) whenever either changes.
  useEffect(() => {
    // Same CSS size R3F already gave the renderer, so this only resizes the buffers (to the drawing buffer).
    composer?.setSize(size.width, size.height, false);
  }, [composer, size, dpr]);

  // Priority 1 takes over rendering from R3F while the composer is active; priority 0 leaves R3F in charge.
  useFrame((_, delta) => {
    if (composer) composer.render(delta);
  }, composer ? 1 : 0);

  return null;
}
