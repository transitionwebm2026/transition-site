// The share picture (public/og.png, 1200×630): the logo on deep space. Run after the logo changes.
//   node scripts/og-image.mjs
import sharp from 'sharp';

const W = 1200;
const H = 630;
const stars = Array.from({ length: 150 }, (_, i) => {
  // Deterministic scatter.
  const x = (i * 733.7) % W;
  const y = (i * 419.3 + (i % 7) * 61) % H;
  return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(0.6 + (i % 5) * 0.28).toFixed(2)}" fill="#f4ece1" opacity="${(0.25 + (i % 4) * 0.18).toFixed(2)}"/>`;
}).join('');
const sky = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
  <defs>
    <radialGradient id="a" cx="0.22" cy="0.2" r="0.6"><stop offset="0" stop-color="#ffb45c" stop-opacity="0.28"/><stop offset="1" stop-color="#ffb45c" stop-opacity="0"/></radialGradient>
    <radialGradient id="b" cx="0.8" cy="0.82" r="0.65"><stop offset="0" stop-color="#3b3192" stop-opacity="0.55"/><stop offset="1" stop-color="#3b3192" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="#07060d"/><rect width="${W}" height="${H}" fill="url(#a)"/><rect width="${W}" height="${H}" fill="url(#b)"/>
  ${stars}
</svg>`;

const logo = await sharp('public/brand/logo-1024.webp').resize({ height: 430 }).png().toBuffer();
await sharp(Buffer.from(sky)).composite([{ input: logo, gravity: 'centre' }]).png({ compressionLevel: 9, palette: true, quality: 90 }).toFile('public/og.png');
console.log('public/og.png');
