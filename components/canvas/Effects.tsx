'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import {
  BlendFunction,
  BloomEffect,
  EffectComposer,
  EffectPass,
  FXAAEffect,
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
 * Bloom's buffer size, as a share of the drawing buffer. Exactly half: its first step reads the frame with one
 * bilinear tap per texel, which at half size averages each 2×2 block. At any smaller share it skips pixels, and the
 * thin bright strokes of the flying icons blinked in and out of the glow from one frame to the next.
 */
const BLOOM_SCALE = 0.5;

/**
 * Light post stack: bloom (HDR) → AgX tone mapping → film grain → vignette, and anti-aliasing: SMAA in its own pass
 * on strong GPUs (tier 3), FXAA below, merged into the same pass (first, on the frame as rendered). SMAA's three
 * full-screen passes cost about half of every frame on integrated graphics and phones; FXAA in a pass of its own still
 * cost a full-screen write and read (a 120 Hz laptop on Intel UHD: 30 → 48 fps without it).
 * Built directly on `postprocessing` (the R3F wrapper's single bundle also ships an unused AO library, ~20 KB gz).
 * A device that starts at low tier has no composer; the renderer's own AgX tone mapping takes over.
 * A device that steps down mid-visit keeps its composer, on fewer pixels: dropping it would switch every program in
 * the scene to its straight-to-screen variant (tone mapping and colour space are compiled in), compiled on the spot —
 * a freeze of up to a second in the middle of a scroll. So does `lean` (still too slow at low tier): fewer pixels
 * again (Scene.tsx), never fewer passes.
 */
export default function Effects() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  const dpr = useThree((s) => s.viewport.dpr);
  const tier = useStore((s) => s.tier);
  const off = useStore((s) => s.off.has('post'));
  const antialias = useStore((s) => !s.off.has('aa'));
  const live = useStore((s) => s.sceneLive);
  // What the GPU rated, not the current tier (a step down must not rebuild the composer), and fixed once frames run: a
  // late detection must not either.
  const rated = useStore((s) => s.detectedTier >= 3);
  const strongRef = useRef(rated);
  if (!live) strongRef.current = rated;
  const strong = strongRef.current;
  // Until the scene runs, nothing has drawn through it: the composer simply follows the tier (detection may still
  // lower it). From the first frame on, a composer in use is kept.
  const kept = useRef(false);
  if (live && tier > 1) kept.current = true;
  const active = (tier > 1 || kept.current) && !off;

  const composer = useMemo(() => {
    if (!active) return null;
    const composer = new EffectComposer(gl, { frameBufferType: HalfFloatType, multisampling: 0 });
    composer.addPass(new RenderPass(scene, camera));
    const bloom = new BloomEffect({
      mipmapBlur: true,
      luminanceThreshold: 0.6,
      luminanceSmoothing: 0.25,
      intensity: 0.85,
      radius: 0.72,
      resolutionScale: BLOOM_SCALE,
    });
    const toneMapping = new ToneMappingEffect({ mode: ToneMappingMode.AGX });
    const noise = new NoiseEffect({ premultiply: true, blendFunction: BlendFunction.SCREEN });
    noise.blendMode.opacity.value = 0.18;
    const vignette = new VignetteEffect({ offset: 0.28, darkness: 0.72 });
    const fxaa = antialias && !strong ? [new FXAAEffect()] : [];
    composer.addPass(new EffectPass(camera, ...fxaa, bloom, toneMapping, noise, vignette));
    if (antialias && strong) composer.addPass(new EffectPass(camera, new SMAAEffect()));
    return composer;
  }, [gl, scene, camera, active, antialias, strong]);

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
