import { mkdir, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import sharp from 'sharp';
import { removeBackground } from '@imgly/background-removal-node';

const RAW_DIR = fileURLToPath(new URL('../raw-assets/', import.meta.url));
const OUT_DIR = fileURLToPath(new URL('../public/assets/', import.meta.url));
const MEM_DIR = fileURLToPath(new URL('../public/assets/memory/', import.meta.url));

const POSE_SPECS = [
  {
    out: 'pose_greet.webp',
    src: '858A9C1C-FFCE-4FEE-B156-D6D8B5BB9051.jpeg',
    crop: null
  },
  {
    out: 'pose_greet_2.webp',
    src: 'D171D2B6-3279-4B40-9F71-1DE167ED58A7.jpeg',
    crop: { left: 380, top: 290, width: 660, height: 940 }
  },
  {
    out: 'pose_sofa.webp',
    src: '1D18001F-E255-45D5-8B39-F3BFDC028356.jpeg',
    crop: { left: 45, top: 45, width: 300, height: 430 }
  },
  {
    out: 'pose_sofa_2.webp',
    src: '1D18001F-E255-45D5-8B39-F3BFDC028356.jpeg',
    crop: { left: 365, top: 45, width: 300, height: 430 }
  },
  {
    out: 'pose_nest.webp',
    src: 'BF229423-FFB6-4875-87C5-B9EE22E38319.jpeg',
    crop: { left: 30, top: 80, width: 580, height: 520 }
  },
  {
    out: 'pose_pet.webp',
    src: '8F6D6A6D-47AF-4E0C-BC36-1651E25CF755.jpeg',
    crop: { left: 0, top: 345, width: 645, height: 615 }
  },
  {
    out: 'pose_sleep_side.webp',
    src: 'IMG_5583.PNG',
    crop: { left: 0, top: 315, width: 828, height: 825 }
  },
  {
    out: 'pose_sleep_curl.webp',
    src: '6F1DDD69-D865-471B-B2E2-7B5098787717.jpeg',
    crop: { left: 36, top: 36, width: 728, height: 728 }
  },
  {
    out: 'pose_ball.webp',
    src: 'CDB68389-1141-4DB7-AC94-BCCD30D03DDF.jpeg',
    crop: null
  },
  {
    out: 'pose_walk.webp',
    src: 'IMG_5581.PNG',
    crop: { left: 0, top: 315, width: 828, height: 825 }
  }
];

const MEMORY_SPECS = [
  { out: 'mem_01_greet.webp', src: '858A9C1C-FFCE-4FEE-B156-D6D8B5BB9051.jpeg', crop: null },
  { out: 'mem_02_ball.webp', src: 'CDB68389-1141-4DB7-AC94-BCCD30D03DDF.jpeg', crop: null },
  { out: 'mem_03_blanket.webp', src: 'BF229423-FFB6-4875-87C5-B9EE22E38319.jpeg', crop: null },
  { out: 'mem_04_sleep.webp', src: '6F1DDD69-D865-471B-B2E2-7B5098787717.jpeg', crop: { left: 36, top: 36, width: 728, height: 728 } },
  { out: 'mem_05_bee.webp', src: '9883D47A-168D-45B4-A9B6-F341873F6B82.jpeg', crop: null },
  { out: 'mem_06_donut.webp', src: '3E75B0A3-22EA-4B27-B8BA-DDE19AF0B000.jpeg', crop: null },
  { out: 'mem_07_nap.webp', src: 'IMG_5583.PNG', crop: { left: 0, top: 315, width: 828, height: 825 } },
  { out: 'mem_08_walk.webp', src: 'IMG_5581.PNG', crop: { left: 0, top: 315, width: 828, height: 825 } }
];

async function addStickerOutline(pngBuffer, outlinePx = 6) {
  const pad = outlinePx + 12;
  const padded = await sharp(pngBuffer)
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

  // Dilate alpha mask to create crisp white sticker border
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

  // Create solid white RGBA with dilated alpha
  const whiteRgba = Buffer.alloc(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    whiteRgba[i * 4] = 255;
    whiteRgba[i * 4 + 1] = 255;
    whiteRgba[i * 4 + 2] = 255;
    whiteRgba[i * 4 + 3] = dilated[i];
  }

  const whiteLayer = await sharp(whiteRgba, {
    raw: { width, height, channels: 4 }
  })
    .png()
    .toBuffer();

  return sharp(whiteLayer)
    .composite([{ input: padded, blend: 'over' }])
    .trim()
    .resize({ width: 520, height: 520, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 86, alphaQuality: 90 })
    .toBuffer();
}

async function processPose(spec) {
  const inputPath = join(RAW_DIR, spec.src);
  let pipeline = sharp(inputPath).rotate();
  if (spec.crop) {
    pipeline = pipeline.extract(spec.crop);
  }
  const croppedPng = await pipeline
    .resize({ width: 640, height: 640, fit: 'inside', withoutEnlargement: true })
    .png()
    .toBuffer();

  const blob = new Blob([croppedPng], { type: 'image/png' });
  const bgRemovedBlob = await removeBackground(blob, {
    output: { format: 'image/png' }
  });
  const bgRemovedBuf = Buffer.from(await bgRemovedBlob.arrayBuffer());
  const stickerWebp = await addStickerOutline(bgRemovedBuf, 5);

  const outPath = join(OUT_DIR, spec.out);
  await sharp(stickerWebp).toFile(outPath);
  const info = await stat(outPath);
  console.log(`Pose ${spec.out}: ${(info.size / 1024).toFixed(1)} KB`);
}

async function processMemory(spec) {
  const inputPath = join(RAW_DIR, spec.src);
  let pipeline = sharp(inputPath).rotate();
  if (spec.crop) {
    pipeline = pipeline.extract(spec.crop);
  }
  const outPath = join(MEM_DIR, spec.out);
  await pipeline
    .resize({ width: 900, height: 900, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 82 })
    .toFile(outPath);
  const info = await stat(outPath);
  console.log(`Memory ${spec.out}: ${(info.size / 1024).toFixed(1)} KB`);
}

async function main() {
  await mkdir(OUT_DIR, { recursive: true });
  await mkdir(MEM_DIR, { recursive: true });
  for (const spec of POSE_SPECS) {
    await processPose(spec);
  }
  for (const spec of MEMORY_SPECS) {
    await processMemory(spec);
  }
  console.log('All QQ poses & memory photos processed.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
