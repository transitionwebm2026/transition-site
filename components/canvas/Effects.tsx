'use client';

import { useEffect, useMemo } from 'react';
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

/**
 * Light post stack: bloom (HDR) → AgX tone mapping → film grain → vignette, then SMAA in its own pass.
 * Built directly on `postprocessing` (the R3F wrapper's single bundle also ships an unused AO library, ~20 KB gz).
 * Low tier skips the composer entirely; the renderer's own AgX tone mapping takes over.
 */
export default function Effects() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  const dpr = useThree((s) => s.viewport.dpr);
  const tier = useStore((s) => s.tier);
  const off = useStore((s) => s.off.has('post'));
  const enabled = tier > 1 && !off;

  const composer = useMemo(() => {
    if (!enabled) return null;
    const c = new EffectComposer(gl, { frameBufferType: HalfFloatType, multisampling: 0 });
    c.addPass(new RenderPass(scene, camera));
    const bloom = new BloomEffect({
      mipmapBlur: true,
      luminanceThreshold: 0.6,
      luminanceSmoothing: 0.25,
      intensity: 0.85,
      radius: 0.72,
      resolutionScale: tier >= 3 ? 0.5 : 0.35,
    });
    const toneMapping = new ToneMappingEffect({ mode: ToneMappingMode.AGX });
    const noise = new NoiseEffect({ premultiply: true, blendFunction: BlendFunction.SCREEN });
    noise.blendMode.opacity.value = 0.18;
    const vignette = new VignetteEffect({ offset: 0.28, darkness: 0.72 });
    c.addPass(new EffectPass(camera, bloom, toneMapping, noise, vignette));
    c.addPass(new EffectPass(camera, new SMAAEffect()));
    return c;
  }, [gl, scene, camera, enabled, tier]);

  useEffect(() => {
    post.composer = composer;
    return () => {
      post.composer = null;
      composer?.dispose();
    };
  }, [composer]);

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
