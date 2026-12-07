import { CanvasTexture, LinearFilter, LinearMipmapLinearFilter, type Texture } from 'three';
import { suspend } from 'suspend-react';
import { getContent, type Service } from '@/lib/content';
import { currentLocale, type Locale } from '@/lib/i18n';
import { slicer } from '../utils/slice';
import { prepare } from '../utils/prepared';

const W = 1024;
const H = 256;

function cssFont(variable: string, fallback: string) {
  const v = getComputedStyle(document.documentElement).getPropertyValue(variable).trim();
  return v || fallback;
}

/**
 * Title panels drawn with the site's own fonts (expanded Archivo + JetBrains Mono) into canvas textures,
 * so the hologram typography matches the HTML. White on transparent; the shader tints it.
 */
async function buildTitleTextures(services: readonly Service[], locale: Locale): Promise<Texture[]> {
  const arabic = locale === 'ar';
  const display = cssFont('--font-archivo', 'sans-serif');
  const mono = cssFont('--font-jetbrains', 'monospace');
  const sample = services.map((s) => s.title).join(' ');
  // A font file that fails to download (flaky mobile network, data saver) rejects with "A network error occurred":
  // that must not take the whole 3D scene down. The panels then draw with the fallback font, and are redrawn on
  // the next visit.
  await Promise.allSettled([document.fonts.load(`700 96px ${display}`, sample), document.fonts.load(`500 30px ${mono}`, '0123456789 /')]);

  // One at a time, letting the browser breathe between them.
  const rest = slicer();
  const draw = (s: Service, i: number) => {
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';

    // Index line: "— 01 / 05 —"
    ctx.direction = 'ltr';
    ctx.font = `500 30px ${mono}`;
    ctx.letterSpacing = '10px';
    ctx.globalAlpha = 0.75;
    ctx.fillText(`${String(i + 1).padStart(2, '0')} / ${String(services.length).padStart(2, '0')}`, W / 2, 62);

    // Title, fitted to the width.
    ctx.globalAlpha = 1;
    ctx.direction = arabic ? 'rtl' : 'ltr';
    if (!arabic) ctx.fontStretch = 'expanded';
    ctx.letterSpacing = arabic ? '0px' : '4px';
    let size = 104;
    const title = s.title.toUpperCase();
    do {
      ctx.font = `700 ${size}px ${display}`;
      size -= 4;
    } while (ctx.measureText(title).width > W * 0.92 && size > 40);
    ctx.fillText(title, W / 2, 190);

    // Hairline under the title.
    ctx.globalAlpha = 0.5;
    ctx.fillRect(W / 2 - 60, 222, 120, 2);

    const t = new CanvasTexture(canvas);
    t.generateMipmaps = true;
    t.minFilter = LinearMipmapLinearFilter;
    t.magFilter = LinearFilter;
    t.anisotropy = 4;
    return t;
  };
  const textures: Texture[] = [];
  for (const [i, s] of services.entries()) {
    textures.push(draw(s, i));
    await rest();
  }
  return textures;
}

const build = (_key: string, locale: Locale) => buildTitleTextures(getContent(locale).services, locale);

/** Suspends until fonts are ready and the textures are drawn. */
export function useTitleTextures(): Texture[] {
  return suspend(build, ['ring-titles', currentLocale()]);
}

/** Draws the panels ahead of the ring mounting (see utils/prepared.ts). */
export const prepareTitleTextures = () => {
  const locale = currentLocale();
  return prepare(() => build('ring-titles', locale), ['ring-titles', locale]);
};
