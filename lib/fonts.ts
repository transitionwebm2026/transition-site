import localFont from 'next/font/local';

// Self-hosted variable fonts (Fontsource files, bundled by next/font/local — no build-time network fetch).
// Only the English layout imports them, so only English pages preload them (Arabic uses Alexandria everywhere).
export const archivo = localFont({
  src: '../node_modules/@fontsource-variable/archivo/files/archivo-latin-wdth-normal.woff2',
  weight: '100 900',
  // next/font/local has no font-stretch option; the range is declared via `declarations`.
  declarations: [{ prop: 'font-stretch', value: '62% 125%' }],
  variable: '--font-archivo',
  display: 'swap',
});
export const manrope = localFont({
  src: '../node_modules/@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2',
  weight: '200 800',
  variable: '--font-manrope',
  display: 'swap',
});
// JetBrains Mono cut down to what the labels use (Latin-1, dashes, quotes, arrows; weights 400–700): 13 KB, not 40.
// Preloaded: the first screen is set in it, and found through the CSS it arrived a round trip late.
export const mono = localFont({
  src: './fontFiles/jetbrains-mono-subset.woff2',
  weight: '400 700',
  variable: '--font-jetbrains',
  display: 'swap',
});
