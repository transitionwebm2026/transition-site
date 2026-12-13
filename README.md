<div align="center">

<img src="docs/assets/banner.jpg" alt="Transition — Advertising Agency" width="100%" />

<h1>Transition</h1>

<p><strong>A scroll-driven, real-time 3D website for Transition Advertising Agency.</strong></p>

<p>One continuous camera journey: from deep space, through the lens of the logo, to a ring of service holograms standing on the Moon.</p>

<p>
  <img alt="Next.js 16" src="https://img.shields.io/badge/Next.js-16-000000?style=flat-square&logo=nextdotjs&logoColor=white" />
  <img alt="React 19" src="https://img.shields.io/badge/React-19-149ECA?style=flat-square&logo=react&logoColor=white" />
  <img alt="Three.js r187" src="https://img.shields.io/badge/Three.js-r187-000000?style=flat-square&logo=threedotjs&logoColor=white" />
  <img alt="React Three Fiber 9" src="https://img.shields.io/badge/React_Three_Fiber-9-222222?style=flat-square" />
  <img alt="TypeScript strict" src="https://img.shields.io/badge/TypeScript-strict-3178C6?style=flat-square&logo=typescript&logoColor=white" />
  <img alt="Tailwind CSS 4" src="https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" />
  <img alt="GSAP 3" src="https://img.shields.io/badge/GSAP-3-0AE448?style=flat-square&logo=greensock&logoColor=black" />
  <img alt="License: proprietary" src="https://img.shields.io/badge/license-proprietary-9A93A8?style=flat-square" />
</p>

<p>
  <a href="#overview">Overview</a> ·
  <a href="#getting-started">Getting started</a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="#content-and-tuning">Content</a> ·
  <a href="#performance">Performance</a> ·
  <a href="#quality-assurance">QA</a> ·
  <a href="#deployment">Deployment</a>
</p>

</div>

---

## Overview

Transition's site is told as a single shot. There are no page sections to scroll past: the scroll bar drives a
camera through four chapters, and every frame is rendered live in the browser.

| | |
|:---:|:---:|
| <img src="docs/assets/01-space.jpg" alt="Chapter 1: social icons flying through deep space" /> | <img src="docs/assets/02-logo.jpg" alt="Chapter 2: the debris forms the 3D logo" /> |
| **01 · Entering space**<br/><sub>The social platforms stream out of a photographic night sky toward the camera.</sub> | **02 · Signals align**<br/><sub>The first scroll detonates them; the debris curves into the extruded 3D logo.</sub> |
| <img src="docs/assets/03-dive.jpg" alt="Chapter 3: the camera dives through the logo's aperture" /> | <img src="docs/assets/04-moon.jpg" alt="Chapter 4: service holograms on the Moon" /> |
| **03 · Into the lens**<br/><sub>The shutter blades open like an iris and carry the camera inside.</sub> | **04 · What we do**<br/><sub>Five service holograms on a cratered lunar plain, the Sun in frame and the Earth rising.</sub> |

<details>
<summary><strong>On mobile</strong></summary>
<br/>
<div align="center">
  <img src="docs/assets/mobile-01-space.jpg" alt="Mobile: space" width="30%" />
  &nbsp;
  <img src="docs/assets/mobile-02-logo.jpg" alt="Mobile: 3D logo" width="30%" />
  &nbsp;
  <img src="docs/assets/mobile-04-moon.jpg" alt="Mobile: services on the Moon" width="30%" />
</div>
</details>

### Highlights

- **One persistent WebGL canvas** across every route. Opening a service page and coming back returns the visitor to
  the same hologram, without reloading the scene.
- **Fully procedural.** The sky, the Moon's terrain and craters, the Earth, the holograms and the 3D logo are generated
  or baked on the device. The site ships no 3D models and no scene textures.
- **Cinematic entrance.** A turning 7-blade camera shutter that opens straight onto the site, and a hero word whose letters
  converge from scattered beams of light into focus.
- **Generative sound.** A score synthesised live with the Web Audio API and cued to the journey. Opt-in, and it
  adds about 5 KB to the bundle.
- **Adaptive quality.** GPU tiering (detect-gpu with self-hosted benchmarks) plus runtime frame-rate monitoring
  scales the scene from flagship desktops down to entry-level phones.
- **Static pages without a GPU.** Devices that would draw WebGL on the CPU (and data-saver visitors) get the same
  first screen and pages with a CSS sky instead of the 3D.
- **Accessible by design.** Reduced-motion stations, a static no-WebGL site, and a service menu that works with the
  keyboard and screen readers at every point of the journey.

## Tech stack

| Layer | Technology |
|---|---|
| Framework | [Next.js 16](https://nextjs.org) (App Router), [React 19](https://react.dev), TypeScript (strict) |
| 3D rendering | [Three.js](https://threejs.org), [React Three Fiber](https://r3f.docs.pmnd.rs), [drei](https://drei.docs.pmnd.rs), custom GLSL shaders |
| Post-processing | [postprocessing](https://github.com/pmndrs/postprocessing): bloom, AgX tone mapping, film grain, vignette, SMAA (FXAA below tier 3) |
| Motion and scroll | [GSAP](https://gsap.com) (ScrollTrigger, SplitText), [Lenis](https://lenis.darkroom.engineering) smooth scroll |
| State | [Zustand](https://zustand.docs.pmnd.rs) |
| Styling | [Tailwind CSS 4](https://tailwindcss.com), self-hosted variable fonts (Archivo, Manrope, JetBrains Mono) |
| Audio | Web Audio API, generative and synthesised, with no audio files |
| Device tiering | [detect-gpu](https://github.com/pmndrs/detect-gpu) plus drei `PerformanceMonitor` |
| QA | [Playwright](https://playwright.dev) scripts for screenshots, FPS, Web Vitals, navigation and sound |

## Getting started

### Prerequisites

- **Node.js 20.9 or newer** (developed on Node.js 24)
- **npm 10 or newer**
- A browser with **WebGL2** for the 3D experience. Browsers without it get the static site.

### Install and run

```bash
git clone https://github.com/transitionwebm2026/transition-site.git
cd transition-site

npm install        # also copies detect-gpu's benchmark data into /public
npm run dev        # http://localhost:3000
```

### Production build

```bash
npm run build
npm start          # http://localhost:3000
```

### Available scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Create an optimised production build |
| `npm start` | Serve the production build |
| `npm run typecheck` | Type-check the whole project (`tsc --noEmit`) |
| `npm run images` | Make the smaller copies and versions of new or changed pictures, and the versions of videos (see [Service pages](#service-pages)) |
| `npm run shoot -- --name <run>` | Capture screenshots of the journey into `.shots/<run>/` (see [Quality assurance](#quality-assurance)) |

## Architecture

The journey is **data, not choreography**. Scroll position becomes a single `progress` value. Every scene, the
camera, the HTML overlay and the sound score read that value and decide what to show from the shared timeline in
`lib/timeline.ts`. Scrolling backwards therefore plays everything in reverse.

```mermaid
flowchart LR
    IN["Wheel · touch · keys"] --> LE["Lenis<br/>smooth scroll"]
    LE --> ST["GSAP ScrollTrigger<br/>(journey track)"]
    ST -- "progress 0 → 1" --> SS[("Zustand store")]
    TL["lib/timeline.ts<br/>phases · camera spline · windows"] --> CR
    TL --> SC
    SS --> CR["CameraRig"]
    SS --> SC["Scenes<br/>space · logo · dive · ring"]
    CR --> CV["R3F canvas"]
    SC --> CV
    CV --> FX["Post-processing<br/>bloom · AgX · grain · SMAA"]
    SS --> UI["HTML overlay<br/>hero · chapters · service nav"]
    SS --> SD["SoundDirector"] --> AU["lib/audio<br/>score → Web Audio engine"]
```

| Progress | Phase | What happens |
|---|---|---|
| `0.00 – 0.06` | **space** | Social icons stream toward the camera and explode from `0.02` |
| `0.06 – 0.40` | **assemble** | The debris forms the particle logo, then the 3D logo (complete by `0.24`) |
| `0.40 – 0.55` | **dive** | The camera dives through the logo's aperture |
| `0.55 – 1.00` | **ring** | The hologram ring on the Moon, with five snap points and an endless carousel |

<details>
<summary><strong>Key engineering decisions</strong></summary>
<br/>

- **The 3D loads after the entrance.** The server-rendered hero is the LCP element and never waits for WebGL; the
  3D chunk is fetched once the shutter has opened and fades up over a CSS sky.
- **The scene is built in small tasks.** Stages mount one per task (`Scene.tsx`), long CPU builds yield as they go
  (`utils/slice.ts`), and every shader compiles before the render loop starts, so the page stays responsive while
  loading and there are no compile hitches mid-dive.
- **The GPU check runs in a worker** (`lib/capability.ts`): creating a software WebGL context takes over a second.
- **Expensive work is baked once.** The sky nebula is baked into a cube map, clouds into textures, and the Earth on
  the GPU. Heavy CPU builds (terrain, logo geometry) are cached by key so Suspense retries don't redo them.
- **Instancing everywhere.** Meteors, warp streaks and logo particles are each a single instanced draw call.
- **Post-processing is built directly on `postprocessing`**, without the R3F wrapper, which saves about 25 KB gzipped.

</details>

### Project structure

```text
.
├── app/                    # App Router: home, /services/…, /contact (and the same under /ar), robots, sitemap
├── components/
│   ├── canvas/             # The single persistent R3F canvas
│   │   ├── space/          #   Chapter 1: sky, Milky Way, stars, galaxies, icon meteors
│   │   ├── logo/           #   Chapter 2: particle logo and extruded 3D logo
│   │   ├── dive/           #   Chapter 3: aperture light, warp streaks, flash
│   │   ├── ring/           #   Chapter 4: hologram ring, lunar surface, Earth and Sun
│   │   ├── shaders/        #   GLSL sources
│   │   ├── materials/      #   Shader materials
│   │   └── utils/          #   GPU bakes, build cache, instancing helpers
│   ├── home/               # Scroll track, hero, wordmark, ring overlay, snapping
│   ├── service/            # Service, profile, video and brand pages; carousel, call to action
│   ├── contact/            # Contact page
│   ├── static/             # No-3D fallback (sky, services below the hero)
│   ├── ui/                 # Intro shutter, sound and language toggles, WhatsApp and call buttons
│   └── scroll/ system/ debug/
├── lib/                    # Timeline, content, per-scene tuning, store
│   └── audio/              # Generative score and Web Audio engine
├── public/brand/           # Logo PNGs, traced vector shapes, wordmark SVGs
├── scripts/                # Logo tracing and the Playwright QA suite
├── docs/                   # Design brief, performance report, README assets
└── types/
```

## Content and tuning

### Editing content

Company copy lives in **[`lib/content.ts`](lib/content.ts)** (Arabic in `lib/contentAr.ts`): the tagline, the five
services (title, slug, description, intro, deliverables, 3D symbol) and the shared "How we work" steps. The work
shown inside the services lives in **[`lib/work.ts`](lib/work.ts)**. UI labels for both languages are in
`lib/i18n.ts`. English is served at `/`, Arabic at `/ar`.

Contact details are in `lib/content.ts`: `CONTACT` (WhatsApp, phone, email, address, social links) and `ABOUT`.
Anything left empty stays off the site.

> [!NOTE]
> Every entry marked `PLACEHOLDER` is temporary copy, to be replaced once the client sends the final content.

| Asset | Location | Notes |
|---|---|---|
| Logo | `public/brand/` | Cropped from `logo-01.png`. Particles are sampled from `mark-1024.webp`. |
| 3D logo shapes | `public/brand/mark-shapes.json` | Traced from the PNG with `node scripts/trace-logo.mjs`. Re-run it if the mark changes; an SVG can replace the file in the same format. |
| Wordmark | `public/brand/wordmark-*.svg` | Traced from the original lettering with `node scripts/trace-wordmark.mjs` |
| Social platforms | `lib/content.ts`, `lib/icons.ts` | Brand marks come from `simple-icons`, imported by name so only the icons in use are bundled |
| Sound | `lib/audio/score.ts`, `lib/audio/engine.ts` | The score sets what plays when and how loud. Each one-shot can later play a recorded file without changing the cue points. |

### Tuning knobs

Numbers live in data files, not inside components:

| File | Controls |
|---|---|
| [`lib/timeline.ts`](lib/timeline.ts) | Phases, camera keyframes (monotone spline), visibility windows, dive timing, reduced-motion stations |
| [`lib/space.ts`](lib/space.ts) | Milky Way band, star counts per tier, bright stars, galaxies, shooting-star rate |
| [`lib/logo.ts`](lib/logo.ts) · [`lib/dive.ts`](lib/dive.ts) · [`lib/ring.ts`](lib/ring.ts) | Logo assembly, dive and hologram ring |
| [`lib/moon.ts`](lib/moon.ts) | Sun position and strength, terrain, craters, Earth placement |
| [`components/home/exposure.ts`](components/home/exposure.ts) | `EXPOSURE`: the hero word's light-convergence reveal |
| [`components/ui/Intro.tsx`](components/ui/Intro.tsx) | `IRIS`: blade count, rotation and duration of the entrance shutter; `WAIT`: how long it turns before opening |
| [`lib/audio/score.ts`](lib/audio/score.ts) | Sound cues and levels along the journey |

## Accessibility and resilience

| Scenario | Behaviour |
|---|---|
| `prefers-reduced-motion` | No camera flights, warp or flashes. The camera holds at fixed stations and crossfades between them, programmatic scrolls are instant, and holograms don't glitch or flicker. |
| No WebGL2, software rendering, or data saver | The same hero and pages over a CSS sky; the services are cards below the hero |
| Keyboard and screen readers | The service list is always reachable. Focusing an item takes the journey to that hologram, and previous/next buttons turn the ring. |
| Sound | Off on a first visit; the header toggle turns it on. The choice is remembered and resumes on the first tap or key of the next visit. Sound pauses when the tab is hidden. |
| Low-end devices | Tiers 1 to 3 scale particle counts, terrain resolution, bake sizes and post-processing. The tier drops automatically if the frame rate does. |

## Performance

Measured on a production build in Chromium on an integrated GPU (Intel UHD). Mobile figures use slow 4G and a 4×
CPU slowdown. The full report is in **[`docs/PERFORMANCE.md`](docs/PERFORMANCE.md)**.

| Metric | Budget | Desktop | Mobile |
|---|---|---|---|
| Largest Contentful Paint | < 2.5 s | **0.2 s** | **0.75 s** |
| Cumulative Layout Shift | 0 | **0.000** | **0.001** |
| Frame rate | 60 / stable 30–60 | **60 FPS** | **55–60 FPS** |
| Draw calls | ≤ 300 / ≤ 120 | **≤ 38** | **≤ 30** |

- **JavaScript:** 564 KB compressed in total. The 3D chunk is lazy-loaded in parallel with hydration.
- **Memory:** geometry, texture and heap counts are identical after 1 and after 6 ring ↔ service round trips.
- **Pictures:** each comes in the width the screen needs and is cached for a year. A profile page downloads 590 KB
  of pictures on a phone and 460 KB on a computer (1,050 KB before); the logo gallery 110–140 KB (310 KB before).

## Quality assurance

The project includes a Playwright-based QA suite that drives a real browser through the journey. Start the app first
(`npm run dev`, or `npm run build && npm start -- -p 3100` for performance runs).

### URL parameters

| Parameter | Effect |
|---|---|
| `?debug` | HUD with progress, phase, FPS, draw calls, camera and tier |
| `?tier=1\|2\|3` | Force a quality tier and disable automatic tier changes |
| `?off=warp,flash,inner,post,icons,exposure` | Switch individual layers off |
| `?shot` | Skip the entrance shutter for deterministic frames |
| `?profile` | Make GPU bakes synchronous so each load step can be timed |
| `?slowmo=6` | With `?debug` or `?shot`, run every GSAP animation six times slower |

### Scripts

| Script | Checks |
|---|---|
| `npm run shoot -- --name <run> [--widths 1440,390] [--progress 0,0.3] [--reduced] [--nowebgl] [--intro]` | Screenshots at chosen journey positions, widths and modes |
| `node scripts/vitals.mjs [--url] [--profile]` | FCP, LCP, CLS, the load timeline and JS size. With `--profile`, each load step. |
| `node scripts/fps.mjs [--progress] [--cpu 4] [--tier 1]` | Steady-state FPS per device profile |
| `node scripts/hitch-check.mjs [--tier 2]` | Worst frame times on a first visit, which catch shader-compile hitches |
| `node scripts/scroll-check.mjs [--only mobile] [--early]` | The journey scrolled with a wheel and with a finger: frame pacing, canvas resizes, and how long the page glides |
| `node scripts/intro-check.mjs [--width 390] [--slowmo 5]` | The entrance: FPS while the hero word converges, and its final state |
| `node scripts/flow.mjs [--ring 2] [--reduced]` | Hover, click, service page, then back to the same hologram |
| `node scripts/nav-check.mjs` | Every navigation path, failing on any page error |
| `node scripts/ring-check.mjs` | Ring carousel with wheel and arrow keys, plus back to top |
| `node scripts/snap-check.mjs` | Ring snapping and the no-rest zone inside the flash |
| `node scripts/sound-check.mjs [--url]` | Silent first visit, each cue at its moment, output levels, the toggle and the reduced-motion path |

## Deployment

The site is a standard Next.js application. It deploys to [Vercel](https://vercel.com) with no configuration, or to
any Node.js host with `npm run build && npm start`.

- Long-lived immutable caching is already configured for `/brand/*` and `/gpu-benchmarks/*` in `next.config.ts`.
- Set `NEXT_PUBLIC_SITE_URL` once the site has its own domain: canonical links, the sitemap and share cards use it.
- The share picture is `public/og.png` (`node scripts/og-image.mjs`).
- Serve it over HTTP/2 or newer from a CDN.
- Before launch, test on a real mid-range Android phone. Emulated throttling is noisy, and real devices behave
  differently under sustained GPU load.

## Roadmap

Waiting on client inputs:

- [ ] Real WhatsApp and phone numbers, email and social links (`lib/content.ts`)
- [ ] Final tagline and the five services' copy (`lib/content.ts`)
- [ ] Doctors' and clients' profiles, videos and logos (`lib/work.ts`)
- [ ] Official LinkedIn SVG (no longer included in `simple-icons`)
- [ ] Logo as SVG, for cleaner extrusion than the traced PNG
- [ ] Recorded sound design to replace the synthesised placeholder

## Documentation

- [`docs/BRIEF.md`](docs/BRIEF.md): the approved creative brief (concept, palette, type, motion, sound)
- [`docs/PERFORMANCE.md`](docs/PERFORMANCE.md): performance budgets, measurements and optimisation log

## License

Copyright © 2026 Transition Advertising Agency. All rights reserved.

This repository and its contents (source code, brand assets and design) are proprietary and confidential. Copying,
distributing or using any part of it without written permission is prohibited.

## Service pages

All of the content is in `lib/work.ts`; what is there now is sample content, except the websites. An entry's `id`
is its page address.

| Address | Page |
|---|---|
| `/services/<slug>` | The way in, filling one screen: two 3D cards (`medical`, `others`); for branding, a grid of logos |
| `/services/social-media/<category>` | Six profile badges |
| `/services/social-media/<category>/<id>` | A profile: photo and words beside two carousels, designs over videos |
| `/services/media-production/<category>` | The scroll-driven video library, with a share button on each video |
| `/services/media-production/<category>/<id>` | One video on its own, to send to someone |
| `/services/branding/<id>` | A logo taken into glass layers that scroll assembles, then colours, type and applications |
| `/services/web-development/<category>` | Our sites, in a phone (medical) or a browser window (others) |
| `/services/systems/<category>` | "Coming soon" |
| `/contact` | WhatsApp, phone, and a form that writes the WhatsApp message |

- **Videos** are portrait (9:16). Re-encode each to H.264 720p into `public/work/<client>/` with a frame of it as the
  poster, and set `src` and `poster`; the raw files stay in their own folder under `public/`, kept out of git.
- **Profiles:** `photo` and `designs` are images under `public/work/`.
- **Brands:** drop the logo in `public/logos/` (kept out of git), describe how it splits into layers in
  `scripts/brand-assets.mjs`, and run `node scripts/brand-assets.mjs <id>`. It writes the layers, logo, mark, gallery
  icon and lettering samples to `public/work/brands/<id>/`, and prints the artboard size and the logo's colours for
  `lib/work.ts`.
- **Websites** are framed live; one that refuses framing (`embed: false`) is shown as scrollable screenshots.
  Capture them with `node scripts/site-shots.mjs <name> <url>` (re-run when the site changes).
- **Pictures** under `public/work/` are WebP. After adding or replacing any, run `npm run images` (it also runs
  before every build): it writes smaller copies (`<name>.w<width>.webp`) and records each picture's size, version
  and main colour in `lib/images.json`. Pages show them through `components/ui/Img.tsx`, so a phone downloads the
  copy its screen needs, and the versioned URLs are cached by browsers for a year.
- **Videos** under `public/work/` are H.264 MP4 (720×1280, at most 30 fps, `+faststart`). `npm run images` records
  their version too, so they are cached the same way.
