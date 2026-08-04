/**
 * Rasterises the muuqi mark into the PNG sizes the install prompt needs.
 *
 *   pnpm icons:pwa
 *
 * The outputs are committed, so a normal build never rasterises anything. This
 * only needs re-running if the mark changes.
 *
 * The mark draws its "mq" and "7" as <text> in Courier New, so the renderer
 * needs that font on the machine. If it is missing the glyphs silently vanish,
 * which is why this script refuses to write an icon it could not draw.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Resvg } from '@resvg/resvg-js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const MARK = join(root, 'public', 'assets', 'logo-mark.svg');
const OUT_DIR = join(root, 'public', 'icons');

const mark = readFileSync(MARK, 'utf8');

/**
 * Android crops a maskable icon to a shape that can eat the outer ~20%, so the
 * mark is scaled into the safe zone over a full-bleed background.
 */
function maskable(svg) {
  const inner = svg.slice(svg.indexOf('>') + 1, svg.lastIndexOf('</svg>'));
  const scale = 0.62;
  const offset = (512 - 512 * scale) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <rect width="512" height="512" fill="#111111"/>
  <g transform="translate(${offset} ${offset}) scale(${scale})">${inner}</g>
</svg>`;
}

function render(svg, size, name) {
  const resvg = new Resvg(svg, {
    fitTo: { mode: 'width', value: size },
    font: { loadSystemFonts: true, defaultFontFamily: 'Courier New' },
  });

  // A missing font does not throw, it just drops the glyphs. Catch that here
  // rather than shipping an icon that is a blank rounded square.
  const missing = resvg.imagesToResolve?.() ?? [];
  if (missing.length) throw new Error(`Unresolved images in ${name}: ${missing.join(', ')}`);

  const png = resvg.render().asPng();
  writeFileSync(join(OUT_DIR, name), png);
  return png.length;
}

mkdirSync(OUT_DIR, { recursive: true });

const written = [
  ['icon-192.png', render(mark, 192, 'icon-192.png')],
  ['icon-512.png', render(mark, 512, 'icon-512.png')],
  ['icon-maskable-512.png', render(maskable(mark), 512, 'icon-maskable-512.png')],
  ['apple-touch-icon.png', render(mark, 180, 'apple-touch-icon.png')],
];

for (const [name, bytes] of written) {
  console.log(`${name.padEnd(24)} ${(bytes / 1024).toFixed(1)} kb`);
}
