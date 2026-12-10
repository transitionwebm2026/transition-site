/**
 * Pictures under /public/work, as scripts/images.mjs prepared them: each has smaller copies (<name>.w<W>.webp) and a
 * version, so its URLs can be cached for good (next.config.ts) and change when the picture does. A picture that is
 * not in lib/images.json yet (the script has not run since it was added) is served as it is. Videos are listed there
 * too, for their version only (`asset()`).
 */
import manifest from './images.json';

type Entry = [width: number, height: number, version: string, widths: number[], color?: string];

const IMAGES = manifest as unknown as Record<string, Entry>;

const at = (src: string, version: string, w?: number) => `${w ? src.replace(/\.webp$/, `.w${w}.webp`) : src}?v=${version}`;

/** A picture's or a video's URL with its version. */
export function asset(src: string): string;
export function asset(src: string | undefined): string | undefined;
export function asset(src?: string) {
  const entry = src && IMAGES[src];
  return entry ? at(src, entry[2]) : src;
}

/** Everything an <img> needs to let the browser download the copy its screen needs. */
export function responsive(src: string) {
  const entry = IMAGES[src];
  if (!entry) return { src };
  const [width, height, version, widths, color] = entry;
  const srcSet = widths.length ? [...widths.map((w) => `${at(src, version, w)} ${w}w`), `${at(src, version)} ${width}w`].join(', ') : undefined;
  return { src: at(src, version), srcSet, width, height, color };
}
