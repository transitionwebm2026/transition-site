# Performance report — milestone (f)

Measured on 2026-12-02 against a **production build** (`next build && next start`), Chromium (Playwright) on the
development laptop's **Intel UHD Graphics** (integrated GPU, D3D11). Budgets are the defaults of the
`3d-web-performance-assets` skill. Scripts: `scripts/fps.mjs`, `scripts/vitals.mjs`.

## Results vs budgets

| Item | Budget (desktop / mobile) | Measured | |
|---|---|---|---|
| LCP | < 2.5 s / < 2.5 s | **0.18 s** / **0.75 s** (slow 4G + CPU ×4) — the SSR hero `h1` | ✅ |
| CLS | 0 | **0.000** / **0.002** | ✅ |
| FPS | 60 / stable 30–60 | **60** at every journey position on desktop (tier 3) and mobile 390 px @2× and @3× (tier 2) | ✅ |
| FPS, CPU ×4 throttle | stable | tier 2–3 (adaptive tiering off in the test): 39–60; **tier 1 (the auto-fallback): 60 everywhere** | ✅ |
| Draw calls | ≤ 300 / ≤ 120 | max **38** desktop, **30** mobile; tier 1: 4–18 | ✅ |
| Triangles on screen | ≤ 500k / ≤ 150k | max **~4k** (everything is procedural / points) | ✅ |
| Max texture size | 2048 / 1024 | sky cube face 768 (tier 3) / 512 (tier 2); title canvases 1024×256; mark 1024 px | ✅ |
| Hero model | ≤ 3 MB / ≤ 1.5 MB | no models — all geometry is procedural | ✅ |
| Memory growth across navigation | none | 26 geometries / 35 textures / 22 MB JS heap — identical after 1 and 6 ring ↔ service round trips | ✅ |

## Loading

| | Desktop (no throttling) | Mobile (slow 4G 1.6 Mbps / 150 ms, CPU ×4) |
|---|---|---|
| First paint (preloader + SSR text) | 0.18 s | 0.75 s |
| 3D chunk evaluated | 0.37 s | 5.2 s |
| Canvas created | 0.74 s | 5.6 s |
| Scene ready (shaders compiled, bakes done) | 2.0 s | 6.5–8.5 s* |
| Preloader hands over | 2.6 s | 7.0–9.0 s* |

\* Run-to-run variance on this machine is large under throttling.

**JavaScript:** 549 KB compressed in total — 3D chunk **346 KB** (lazy, fetched as soon as the page JS runs, in
parallel with hydration), framework + app ~200 KB. Largest packages (gzip): three 180 KB, Next/React ~170 KB,
postprocessing 70 KB, @react-three/fiber 51 KB, GSAP (+ScrollTrigger, SplitText) 48 KB, app code 43 KB.
**All resources:** 822 KB compressed (fonts self-hosted, GPU benchmarks self-hosted, logo PNGs).

## What was optimised along the way

- Sky nebula baked once into a cube map, clouds baked into textures (was 20 FPS with live fbm → 60).
- Flash noise computed only in the band around its edge.
- Meteors, warp streaks and logo particles are single instanced draw calls; attributes packed (GPU limit 16).
- simple-icons imported by name (a namespace import would bundle ~3,000 icons).
- Post stack built directly on `postprocessing` instead of the R3F wrapper, which shipped an unused AO library (−25 KB gz).
- Device tiering: detect-gpu (self-hosted benchmarks) + drei PerformanceMonitor; touch devices capped at tier 2.
- NaN guards in shaders (one NaN pixel blacks out the whole frame through bloom).

## Addendum — the Moon (scene 4), 2026-12-02

Measured on the dev server (same laptop and GPU), ring at p = 0.6625:

| Item | Budget (desktop / mobile) | Measured | |
|---|---|---|---|
| FPS | 60 / stable 30–60 | **60** desktop tier 3; **55–60** mobile 390 px @2×/@3× tier 2 | ✅ |
| FPS, CPU ×4 | stable | **48** desktop at tier 2, **60** mobile | ✅ |
| Draw calls | ≤ 300 / ≤ 120 | **38** / **30** (tier 1: 18 / 10) | ✅ |
| Triangles on screen | ≤ 500k / ≤ 150k | **139k** desktop (terrain 240² grid) / **75k** mobile (160² grid); 96² on tiers 0–1 | ✅ |
| New textures | 2048 / 1024 | crater detail 512² (generated on the CPU), Earth 1024×512 (baked once on the GPU) | ✅ |

Everything is procedural: the terrain, crater map, Earth and sky add **no downloads**.

## Addendum — deep space (scene 1) and load time, 2026-12-02

The space scene now has the Milky Way, 24.5k stars (tier 3), spiked bright stars, galaxies and shooting stars:
**+3 draw calls** (30 at p = 0), **~5k triangles**, **59–60 FPS** desktop tier 3 and mobile tier 2; 51–60 with CPU ×4.

These changes plus the Moon and the 3D logo had pushed desktop "scene ready" from 2.0 s to **3.3 s**. Profiled with
`node scripts/vitals.mjs --profile`, then fixed:

| Cause | Fix | Saved (desktop) |
|---|---|---|
| Heavy builds re-ran on every Suspense retry (terrain ×2, logo ×4) | results cached by key (`utils/buildCache.ts`) | ~350 ms |
| Terrain tested every crater at every vertex (4M checks) | each crater only visits the vertices in its reach — identical result | ~110 ms |
| Crater map built at 512 px on phones | 256 px on tiers ≤ 2 (heights scaled, same look) | ~270 ms on mobile (CPU ×4) |
| Bake shaders compiled one after another on first use (~1.5 s cold on ANGLE/D3D11) | compiled in parallel up front (`BakeWarmup`, `compileAsync`); noise loops no longer unrolled; the sky skips the half of the sphere the camera never faces | ~600 ms |

Result on the production build (same laptop), median of two runs:

| | Milestone (f) | Before the fixes | Now |
|---|---|---|---|
| Desktop: scene ready / preloader hands over | 2.0 s / 2.6 s | 3.3 s / 3.9 s | **1.85 s / 2.65 s** |
| Mobile slow 4G + CPU ×4: scene ready / hands over | 6.5–8.5 s / 7.0–9.0 s | 8.5 s / 9.0 s | **6.9 s / 7.4 s** |

LCP is unchanged (the SSR heading): **0.2 s** desktop, **0.75 s** mobile. JS 559 KB compressed.
Shader compile times are for a cold GPU cache (a first visit); repeat visits hit Chrome's shader cache.

## Addendum — sound, 2026-12-02

Synthesised (no audio files): **+5 KB** JS compressed (564 KB total), no extra requests. The preloader now ends on
the sound gate, shown at **2.6 s** desktop / **7.6–7.8 s** mobile (slow 4G + CPU ×4) — where the preloader used to
hand over. CLS **0.000 / 0.001** (the gate's space is reserved from the start). Audio runs on the browser's audio
thread; while sound is off (or the tab hidden) the AudioContext is suspended and the score does no work.

## Recommendations for launch

1. Host on a CDN with HTTP/2+ and long-lived caching (already configured for `/brand` and `/gpu-benchmarks`).
2. Test on a real mid-range Android phone — emulated CPU throttling here was noisy; real devices usually do better
   on load and worse on sustained GPU heat.
3. If the slow-4G preloader time matters for the audience, the next step is splitting the ring (scene 4) into a
   second lazy chunk loaded after the preloader hands over.
