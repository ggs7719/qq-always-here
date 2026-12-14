import { mkdir, readdir, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import sharp from 'sharp';

const CUTOUT_DIR = fileURLToPath(new URL('../raw-assets/cutouts/', import.meta.url));
const OUT_DIR = fileURLToPath(new URL('../public/assets/', import.meta.url));

async function addStickerOutline(inputPath, outPath, outlinePx = 6) {
  const pad = outlinePx + 12;
  const padded = await sharp(inputPath)
    .ensureAlpha()
    .extend({
      top: pad,
      bottom: pad,
      left: pad,
      right: pad,
      background: { r: 0, g: 0, b: 0, alpha: 0 }
    })
    .png()
    .toBuffer();

  const { data: alpha, info } = await sharp(padded)
    .extractChannel('alpha')
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width, height } = info;

  const dilated = Buffer.alloc(width * height);
  const r2 = outlinePx * outlinePx;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let maxA = 0;
      const y0 = Math.max(0, y - outlinePx);
      const y1 = Math.min(height - 1, y + outlinePx);
      const x0 = Math.max(0, x - outlinePx);
      const x1 = Math.min(width - 1, x + outlinePx);
      for (let yy = y0; yy <= y1; yy++) {
        const dy = yy - y;
        for (let xx = x0; xx <= x1; xx++) {
          const dx = xx - x;
          if (dx * dx + dy * dy <= r2) {
            const val = alpha[yy * width + xx];
            if (val > maxA) maxA = val;
          }
        }
      }
      dilated[y * width + x] = maxA > 60 ? 255 : 0;
    }
  }

  const whiteRgba = Buffer.alloc(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    whiteRgba[i * 4] = 255;
    whiteRgba[i * 4 + 1] = 255;
    whiteRgba[i * 4 + 2] = 255;
    whiteRgba[i * 4 + 3] = dilated[i];
  }

  const composited = await sharp(whiteRgba, { raw: { width, height, channels: 4 } })
    .composite([{ input: padded, blend: 'over' }])
    .png()
    .toBuffer();

  await sharp(composited)
    .trim()
    .resize({ width: 520, height: 520, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 86, alphaQuality: 90 })
    .toFile(outPath);

  const st = await stat(outPath);
  console.log(`Built ${outPath.split(/[\\/]/).pop()}: ${(st.size / 1024).toFixed(1)} KB`);
}

async function main() {
  await mkdir(OUT_DIR, { recursive: true });
  const files = (await readdir(CUTOUT_DIR)).filter((f) => f.endsWith('.png'));
  for (const f of files) {
    await addStickerOutline(join(CUTOUT_DIR, f), join(OUT_DIR, f.replace('.png', '.webp')), 6);
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
