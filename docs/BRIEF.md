# Transition — design brief (approved)

## Concept: "Long Exposure"
A long-exposure photograph of the night sky: scattered light (the social platforms) is pulled into one lens.
Story: noise → focus → inside the studio.

Signature moments (revised at the client's request, 2026-12-02):
0. **The shutter opens, the word is exposed** (entrance, 2026-12-02). The visitor's "Enter" click opens a 7-blade
   camera iris on the scene, centred on the hero word (blade seams as hairlines, a thin amber rim, a soft shutter
   sound). Each letter of TRANSITION starts as three scattered, blurred light copies (amber, rose, cool blue) that
   converge centre-out — "every signal, one focus" — flaring white with a warm halo as they lock, then settling to
   ivory. Afterwards letters near the pointer drift out of focus, one letter glitches out of register every few
   seconds, and scrolling dissolves the word back into its colours as the icons explode.
1. **The platforms come at you — through real-looking space.** Social icons stream out of the depth toward the camera, trails pointing back into space. The sky reads like a telescope photograph: black void, the Milky Way crossing the frame diagonally (granular starlight, dark dust lanes, a rose emission nebula), dense stars in true stellar colours, the brightest with diffraction spikes, a few distant galaxies, and shooting stars every few seconds (none with reduced motion).
2. **Their explosion becomes the logo.** The first scroll detonates the icons (flash, sparks, soft shockwave). The logo's particles are born at the exploding icons themselves (their live positions are handed to the particle shader), fly out with the sparks, then curve into the mark; the **3D logo** (extruded, warm metal, traced from the PNG) grows out of the particles and sways with the pointer to show its depth.
3. **The aperture is the portal.** In the dive the 3D logo recedes into light back toward the lens, the shutter blades open like an iris, and one continuous shot carries us into the inner world.
4. **The holograms stand on the Moon.** A cratered lunar plain with a curved horizon, a black sky, the Sun close and blinding in the upper left (raking light, hard shadows, a camera glare), and the Earth as a crescent in the upper right. Everything is procedural (no texture downloads).

Mood: warm, cinematic, weightless.
References: lusion.co (particle craft), igloo.inc (continuous scroll-driven camera), the warm light around Gargantua in Interstellar.

## Palette
UI tokens (also in `app/globals.css` and `lib/palette.ts`):

| Token  | Hex       | Use |
|--------|-----------|-----|
| void   | `#07060D` | page background |
| ink    | `#F4ECE1` | text and logo (warm ivory, not pure white) |
| amber  | `#FFB45C` | accent: CTA, highlights, holograms |
| muted  | `#9A93A8` | secondary text |
| line   | `#231E38` | borders, surfaces |

Scene light (WebGL only): indigo `#1B1642`, orange `#FF7A45`, dusty rose `#C9849A`, gold `#E9C46A`, plus amber.
For realism the space sky adds natural tones that stay in the background: starlight `#FFF0DE`, a cool haze of
young stars `#5B6FC2`, and stellar colours from blue-white `#C8D6FF` to red-orange `#FFB98C`.
Light source: in space, a distant warm sun off-frame; on the Moon, the Sun in frame, low (11°) and near-white `#FFF4E6`. Holograms: warm amber-ivory `#FFC98A` with rim `#FFE9C7`, and their emitters pool warm light on the lunar ground; a thin rose/teal fringe only during glitches.

## Sound (placeholder until the client's sound design)
Generative, synthesised in the browser, scored to the journey: a slow A drone and a "solar wind" that opens with
scroll speed in space; soft whooshes as icons fly past; one deep, muffled boom for the explosion (client: "a muffled
boom, not noise" — a sub drop plus a low "whump" body under ~600 Hz so laptop and phone speakers hear it too; no
crackle or hiss); a
warm A add9 pad that grows with the assembly and lands on a chord when the logo forms; a rising rush through the
dive, a shimmer on the flash; near silence on the Moon (the holograms' hum), one pentatonic note per hologram,
tiny glassy ticks on hover. Beds sit around −26 dBFS RMS so the moments stand out. Opt-in at the preloader.

## Type
- Display: Archivo, expanded width (wdth 125), 600–800, uppercase for big headings.
- Text: Manrope.
- Mono: JetBrains Mono (preloader counter, indices `01/05`, labels).
- Arabic (if added later): Alexandria.

## Motion personality
Slow, heavy, weightless. The camera never fully stops (slow drift). Reveals 1.2–1.8s `expo.out`; transitions `power3.inOut`; only hover feedback is fast (200ms). No bounce or elastic.

## Scroll map (data lives in `lib/timeline.ts`)
| Range        | Phase |
|--------------|-------|
| 0 – 0.06     | space: icons stream toward the camera (they explode from 0.02) |
| 0.06 – 0.40  | the debris forms the particle logo, then the 3D logo (formed by 0.24) |
| 0.40 – 0.55  | dive through the aperture |
| 0.55 – 1.0   | hologram ring on the Moon, 5 snap points |

## Placeholder content (replace when the client sends the real copy)
- Tagline, the five services and their descriptions live in `lib/content.ts` and are marked `PLACEHOLDER`.
- LinkedIn is not in `simple-icons` (removed for trademark reasons). Waiting for the official SVG.
- The logo is a PNG (`logo-01.png`); points are sampled from its alpha. An SVG would replace this if provided.
