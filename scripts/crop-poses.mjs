import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import sharp from 'sharp';

const RAW_DIR = fileURLToPath(new URL('../raw-assets/', import.meta.url));
const CROPPED_DIR = fileURLToPath(new URL('../raw-assets/cropped/', import.meta.url));
const MEM_DIR = fileURLToPath(new URL('../public/assets/memory/', import.meta.url));

export const POSE_SPECS = [
  { out: 'pose_greet.webp', src: '858A9C1C-FFCE-4FEE-B156-D6D8B5BB9051.jpeg', crop: null },
  { out: 'pose_greet_2.webp', src: 'D171D2B6-3279-4B40-9F71-1DE167ED58A7.jpeg', crop: { left: 380, top: 290, width: 660, height: 940 } },
  { out: 'pose_sofa.webp', src: '1D18001F-E255-45D5-8B39-F3BFDC028356.jpeg', crop: { left: 45, top: 45, width: 300, height: 430 } },
  { out: 'pose_sofa_2.webp', src: '1D18001F-E255-45D5-8B39-F3BFDC028356.jpeg', crop: { left: 365, top: 45, width: 300, height: 430 } },
  { out: 'pose_nest.webp', src: 'BF229423-FFB6-4875-87C5-B9EE22E38319.jpeg', crop: { left: 30, top: 80, width: 580, height: 520 } },
  { out: 'pose_pet.webp', src: '8F6D6A6D-47AF-4E0C-BC36-1651E25CF755.jpeg', crop: { left: 0, top: 345, width: 645, height: 615 } },
  { out: 'pose_sleep_side.webp', src: 'IMG_5583.PNG', crop: { left: 0, top: 315, width: 828, height: 825 } },
  { out: 'pose_sleep_curl.webp', src: '6F1DDD69-D865-471B-B2E2-7B5098787717.jpeg', crop: { left: 36, top: 36, width: 728, height: 728 } },
  { out: 'pose_ball.webp', src: 'CDB68389-1141-4DB7-AC94-BCCD30D03DDF.jpeg', crop: null },
  { out: 'pose_walk.webp', src: 'IMG_5581.PNG', crop: { left: 0, top: 315, width: 828, height: 825 } }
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

async function main() {
  await mkdir(CROPPED_DIR, { recursive: true });
  await mkdir(MEM_DIR, { recursive: true });

  for (const spec of POSE_SPECS) {
    let p = sharp(join(RAW_DIR, spec.src)).rotate();
    if (spec.crop) p = p.extract(spec.crop);
    await p
      .resize({ width: 640, height: 640, fit: 'inside', withoutEnlargement: true })
      .png()
      .toFile(join(CROPPED_DIR, spec.out.replace('.webp', '.png')));
  }

  for (const spec of MEMORY_SPECS) {
    let p = sharp(join(RAW_DIR, spec.src)).rotate();
    if (spec.crop) p = p.extract(spec.crop);
    await p
      .resize({ width: 900, height: 900, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 82 })
      .toFile(join(MEM_DIR, spec.out));
  }
  console.log('Cropped poses and generated memory WebPs.');
}

main().catch((e) => { console.error(e); process.exit(1); });
