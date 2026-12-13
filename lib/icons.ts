// Named imports only: a namespace import would bundle all ~3,000 simple-icons.
import {
  siBehance,
  siFacebook,
  siInstagram,
  siMessenger,
  siPinterest,
  siReddit,
  siSnapchat,
  siTelegram,
  siThreads,
  siTiktok,
  siWhatsapp,
  siX,
  siYoutube,
} from 'simple-icons';
import { CanvasTexture, Color, DataTexture, LinearFilter, LinearMipmapLinearFilter, RGBAFormat } from 'three';
import { PALETTE } from './palette';
import { createRandom } from './random';

/**
 * The flying icons: the social platforms (filled brand glyphs, simple-icons) mixed with the agency's craft —
 * camera, video, target, sound, production, content (stroke icons drawn here on a 24×24 grid, with a bold line so
 * they stay whole at small sizes). Removed at the client's request: the megaphone and the play icon (read as cut),
 * the growth chart and the lightbulb (their fine lines shimmered in flight).
 * LinkedIn is missing on purpose: removed from simple-icons, waiting for the client's official SVG.
 */
export type FlyingIcon = { id: string; label: string; path: string; hex: string; mode: 'fill' | 'stroke' };

type SimpleIcon = { path: string; hex: string; title: string };
const social = (id: string, icon: SimpleIcon, hex = `#${icon.hex}`): FlyingIcon => ({
  id,
  label: icon.title,
  path: icon.path,
  hex,
  mode: 'fill',
});

/** Most used first: a weak device draws fewer icons (METEORS.count), the first ones in the flying order. */
export const SOCIAL_ICONS: readonly FlyingIcon[] = [
  social('instagram', siInstagram),
  social('facebook', siFacebook),
  // Black-logo brands get an accent so they don't all turn ivory (TikTok's red).
  social('tiktok', siTiktok, '#FF0050'),
  social('youtube', siYoutube),
  social('x', siX),
  social('snapchat', siSnapchat),
  social('whatsapp', siWhatsapp),
  social('threads', siThreads),
  social('telegram', siTelegram),
  // Messenger's mark is a blue-to-violet gradient: the violet, so it doesn't read as a second Facebook.
  social('messenger', siMessenger, '#A334FA'),
  social('pinterest', siPinterest),
  social('behance', siBehance),
  social('reddit', siReddit),
];

const CRAFT_ICONS: readonly Omit<FlyingIcon, 'mode'>[] = [
  {
    id: 'camera',
    label: 'Photo camera',
    path: 'M4 7.5h3l1.6-2.5h6.8l1.6 2.5h3a1.5 1.5 0 0 1 1.5 1.5v9a1.5 1.5 0 0 1-1.5 1.5H4a1.5 1.5 0 0 1-1.5-1.5V9A1.5 1.5 0 0 1 4 7.5Z M12 10a3.5 3.5 0 1 0 0 7a3.5 3.5 0 1 0 0-7Z',
    hex: PALETTE.ink,
  },
  {
    id: 'video',
    label: 'Video camera',
    path: 'M3.5 7h10a1.5 1.5 0 0 1 1.5 1.5v7a1.5 1.5 0 0 1-1.5 1.5h-10A1.5 1.5 0 0 1 2 15.5v-7A1.5 1.5 0 0 1 3.5 7Z M15 10.5l6-3.5v10l-6-3.5',
    hex: PALETTE.amber,
  },
  {
    id: 'target',
    label: 'Target',
    path: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18Z M12 7.5a4.5 4.5 0 1 0 0 9a4.5 4.5 0 1 0 0-9Z M12 11a1 1 0 1 0 0 2a1 1 0 1 0 0-2Z',
    hex: PALETTE.rose,
  },
  {
    id: 'mic',
    label: 'Microphone',
    path: 'M12 2.5a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0v-6a3 3 0 0 0-3-3Z M5.5 11a6.5 6.5 0 0 0 13 0 M12 17.5v4 M8.5 21.5h7',
    hex: PALETTE.gold,
  },
  {
    id: 'clapper',
    label: 'Production',
    path: 'M3 10h18v9.5a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 19.5Z M3 10 2.4 7.2a1.2 1.2 0 0 1 .9-1.4L18.5 2.6a1.2 1.2 0 0 1 1.4.9L20.6 6.2 M7.2 5l2.6 3.6 M12.6 3.9l2.6 3.5',
    hex: PALETTE.orange,
  },
  {
    id: 'hashtag',
    label: 'Social content',
    path: 'M4.5 9h16 M3.5 15h16 M10 3.5 8 20.5 M16 3.5 14 20.5',
    hex: PALETTE.rose,
  },
];

/** Social and craft icons interleaved, two social to one craft, so every stretch of lanes gets both. */
export const FLYING_ICONS: readonly FlyingIcon[] = (() => {
  const craft = CRAFT_ICONS.map((c) => ({ ...c, mode: 'stroke' as const }));
  const out: FlyingIcon[] = [];
  let s = 0;
  let c = 0;
  while (s < SOCIAL_ICONS.length || c < craft.length) {
    for (let k = 0; k < 2 && s < SOCIAL_ICONS.length; k++) out.push(SOCIAL_ICONS[s++]);
    if (c < craft.length) out.push(craft[c++]);
  }
  return out;
})();

const luminance = (c: Color) => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;

/**
 * Icon colour pulled toward the warm palette, then normalised to a common brightness so no icon dominates.
 * Returns a linear-space Color for shaders.
 */
export function softenedBrandColor(hex: string, warmMix: number, targetLum = 0.34): Color {
  const c = new Color(hex);
  if (luminance(c) < 0.02) c.set(PALETTE.ink);
  c.lerp(new Color(PALETTE.amber), warmMix);
  const k = Math.min(1.8, Math.max(0.55, targetLum / Math.max(luminance(c), 1e-4)));
  return c.multiplyScalar(k);
}

/**
 * Draws every icon (white, 24×24 grid; brand glyphs filled, craft icons stroked) into one atlas. The shader tints it.
 * Also samples `debris` points on each icon's ink (texture: width = debris, height = icon; RG = position in the
 * icon cell, y up) — where each grain of its explosion starts, so an icon blows apart from its own shape.
 */
export function buildIconAtlas(icons: readonly FlyingIcon[], debris: number, seed = 7, cell = 192) {
  const cols = 4;
  const rows = Math.ceil(icons.length / cols);
  const canvas = document.createElement('canvas');
  canvas.width = cols * cell;
  canvas.height = rows * cell;
  const ctx = canvas.getContext('2d')!;
  const pad = cell * 0.1;
  const scale = (cell - pad * 2) / 24;
  icons.forEach((icon, i) => {
    ctx.save();
    ctx.translate((i % cols) * cell + pad, Math.floor(i / cols) * cell + pad);
    ctx.scale(scale, scale);
    if (icon.mode === 'fill') {
      ctx.fillStyle = '#fff';
      ctx.fill(new Path2D(icon.path));
    } else {
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2.3;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke(new Path2D(icon.path));
    }
    ctx.restore();
  });
  const texture = new CanvasTexture(canvas);
  texture.generateMipmaps = true;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  texture.anisotropy = 4;

  // Debris start points: random pixels of each icon's ink (seeded, so every load explodes the same way).
  const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const ink = new Uint8Array(debris * icons.length * 4);
  const rnd = createRandom(seed);
  icons.forEach((_, i) => {
    const x0 = (i % cols) * cell;
    const y0 = Math.floor(i / cols) * cell;
    const pts: number[] = [];
    for (let y = 0; y < cell; y += 2) {
      for (let x = 0; x < cell; x += 2) if (data[((y0 + y) * canvas.width + x0 + x) * 4 + 3] > 140) pts.push(x, y);
    }
    for (let d = 0; d < debris; d++) {
      const k = Math.floor(rnd.next() * (pts.length / 2)) * 2;
      const o = (i * debris + d) * 4;
      ink[o] = Math.round(((pts[k] ?? cell / 2) / cell) * 255);
      ink[o + 1] = Math.round((1 - (pts[k + 1] ?? cell / 2) / cell) * 255);
      ink[o + 3] = 255;
    }
  });
  const inkTexture = new DataTexture(ink, debris, icons.length, RGBAFormat);
  inkTexture.needsUpdate = true;
  return { texture, grid: [cols, rows] as [number, number], ink: inkTexture };
}
