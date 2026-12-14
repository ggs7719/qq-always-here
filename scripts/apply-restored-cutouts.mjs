import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { removeBackground } from '@imgly/background-removal-node';

const BRAIN_DIR = 'C:/Users/user/.gemini/antigravity/brain/9753ae1b-84d3-4cab-984e-a81254bfcd06';
const OUT_DIR = fileURLToPath(new URL('../qq-cutouts-review/', import.meta.url));

const RESTORED = [
  {
    src: join(BRAIN_DIR, 'qq_01_walk_isolated_1797242273787.jpg'),
    out: '01_IMG_5581_walk.png'
  },
  {
    src: join(BRAIN_DIR, '03_img_5583_sleep_side_isolated_1797242273298.jpg'),
    out: '03_IMG_5583_sleep_side.png'
  },
  {
    src: join(BRAIN_DIR, 'qq_smile_sitting_isolated_1797242274678.jpg'),
    out: '04_IMG_5584_smile.png'
  },
  {
    src: join(BRAIN_DIR, 'qq_08_held_sitting_clean_1797242285499.jpg'),
    out: '08_1797F8B4_held.png'
  },
  {
    src: join(BRAIN_DIR, 'qq_rest_isolated_1797242323615.jpg'),
    out: '10_30E85894_rest.png'
  },
  {
    src: join(BRAIN_DIR, 'qq_donut_sitting_white_bg_1797242285193.jpg'),
    out: '11_3E75B0A3_donut.png'
  },
  {
    src: join(BRAIN_DIR, 'qq_12_belly_clean_white_1797242318223.jpg'),
    out: '12_4F18328C_belly.png'
  },
  {
    src: join(BRAIN_DIR, '17_8f6d6a6d_pet_squint_v2_1797242217015.jpg'),
    out: '17_8F6D6A6D_pet_squint.png'
  }
];

async function main() {
  for (const item of RESTORED) {
    const buf = await readFile(item.src);
    const blob = new Blob([buf], { type: 'image/jpeg' });
    const outBlob = await removeBackground(blob, { output: { format: 'image/png' } });
    const outBuf = Buffer.from(await outBlob.arrayBuffer());
    await writeFile(join(OUT_DIR, item.out), outBuf);
    console.log('Saved clean transparent PNG (no white border):', item.out);
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
