#!/usr/bin/env node
/**
 * AURELLE asset preparation.
 * Resizes the licensed source photographs (Kaboompics full-resolution downloads)
 * into responsive WebP derivatives served by the static site.
 *
 * Usage: SOURCE_DIR=/path/to/originals node scripts/prepare-assets.mjs
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const sourceDir =
  process.env.SOURCE_DIR || '/home/ubuntu/.hermes/cache/scratch/opencode/aimgs';
const outDir = join(root, 'assets', 'images');
mkdirSync(outDir, { recursive: true });

// output name -> [source key, widths]
const manifest = {
  'hero': ['hero', [2400, 1600, 1000]],
  'editorial-sideboard': ['hero2', [1600, 900]],
  'spaces-sofa': ['hero3', [1600, 900]],
  'arlo-chair': ['chair', [1400, 800]],
  'console-lamp': ['chair2', [1400, 800]],
  'soren-table': ['table', [1400, 800]],
  'soren-detail': ['table2', [1400, 800]],
  'elian-sideboard': ['sideboard', [1400, 800]],
  'noa-pendant': ['pendant', [1400, 800]],
  'noa-detail': ['pendant2', [1400, 800]],
  'forma-vase': ['vase', [1400, 800]],
  'forma-detail': ['vase2', [1400, 800]],
  'sol-candle': ['candle', [1400, 800]],
  'sol-detail': ['candle2', [1400, 800]],
  'luma-throw': ['throw2', [1400, 800]],
  'luma-detail': ['throw', [1400, 800]],
  'norr-bowl': ['bowl', [1400, 800]],
  'norr-detail': ['bowl2', [1400, 800]],
  'craft-swatches': ['craft1', [1600, 900]],
  'craft-studio': ['craft2', [1600, 900]],
  'craft-measure': ['craft3', [1600, 900]],
  'craft-walnut': ['wood', [1600, 900]],
  'craft-oak': ['wood2', [1400, 800]],
  'light-linen': ['light', [1600, 900]],
  'light-sheer': ['light2', [1600, 900]],
  'light-shadow': ['light3', [1600, 900]],
  'stillness-bed': ['bed', [1600, 900]],
  'stillness-bed-detail': ['bed2', [1400, 800]],
  'arch-stair': ['arch', [1400, 800]],
  'arch-facade': ['arch2', [1400, 800]],
  'coast': ['coast', [1600, 900]],
  'walnut-shelf': ['shelf', [1400, 800]],
  'walnut-shelf-books': ['shelf2', [1400, 800]],
  'wall-console': ['console', [1400, 800]],
  'linen-pillows': ['pillows', [1400, 800]],
  'sculpt-lamp': ['sculpt', [1400, 800]],
  'plaster-texture': ['plaster', [1400, 800]],
};

let done = 0;
let totalBytes = 0;
if (process.env.AVIF_ONLY !== '1') {
for (const [name, [key, widths]] of Object.entries(manifest)) {
  const src = join(sourceDir, `${key}.jpg`);
  if (!existsSync(src)) {
    console.warn(`skip ${name}: missing ${src}`);
    continue;
  }
  for (const width of widths) {
    const out = join(outDir, `${name}-${width}.webp`);
    execFileSync('convert', [
      src,
      '-auto-orient',
      '-strip',
      '-resize',
      `${width}x>`,
      '-quality',
      '74',
      '-define',
      'webp:method=6',
      out,
    ]);
    totalBytes += statSync(out).size;
    done += 1;
  }
}
}

/* AVIF derivatives for the full-bleed hero photographs. AVIF is roughly half
   the weight of WebP for these detailed landscapes; <picture> falls back to WebP. */
const avifManifest = {
  'coast': ['coast', [1600, 1200, 750], 28],
  'light-sheer': ['light2', [1600, 900]],
  'stillness-bed': ['bed', [1600, 900]],
  'spaces-sofa': ['hero3', [1600, 900]],
  'craft-studio': ['craft2', [1600, 900]],
};
if (process.env.WEBP_ONLY !== '1') {
  for (const [name, [key, widths, quality = 38]] of Object.entries(avifManifest)) {
    const src = join(sourceDir, `${key}.jpg`);
    if (!existsSync(src)) continue;
    for (const width of widths) {
      const out = join(outDir, `${name}-${width}.avif`);
      execFileSync('convert', [
        src,
        '-auto-orient',
        '-strip',
        '-resize',
        `${width}x>`,
        '-quality',
        String(quality),
        '-define',
        'heic:speed=6',
        out,
      ]);
      totalBytes += statSync(out).size;
      done += 1;
    }
  }
}
console.log(`Prepared ${done} derivatives, ${(totalBytes / 1024 / 1024).toFixed(1)} MB total.`);
