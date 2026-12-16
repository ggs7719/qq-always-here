import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { removeBackground } from '@imgly/background-removal-node';

const BRAIN_DIR = 'C:/Users/user/.gemini/antigravity/brain/9753ae1b-84d3-4cab-984e-a81254bfcd06';
const OUT_DIR = fileURLToPath(new URL('../qq-cutouts-review/', import.meta.url));

const RESTORED_BATCH2 = [
  {
    src: join(BRAIN_DIR, 'qq_sleep_paw_extended_noshadow_1797421357709.jpg'),
    out: '02_IMG_5582_sleep_paw.png'
  },
  {
    src: join(BRAIN_DIR, 'qq_closeup_fullbody_white_v2_1797421298208.jpg'),
    out: '07_08C2546E_closeup.png'
  },
  {
    src: join(BRAIN_DIR, 'qq_13_car_sitting_white_noshadow_1797421367394.jpg'),
    out: '13_559E45C2_car.png'
  },
  {
    src: join(BRAIN_DIR, 'qq_14_table_isolated_1797421337428.jpg'),
    out: '14_60ED6A03_table.png'
  },
  {
    src: join(BRAIN_DIR, 'qq_bee_clean_cutout_1797421287728.jpg'),
    out: '18_9883D47A_bee.png'
  },
  {
    src: join(BRAIN_DIR, '21_c03ca376_bandana_isolated_1797421281196.jpg'),
    out: '21_C03CA376_bandana.png'
  },
  {
    src: join(BRAIN_DIR, 'qq_ball_isolated_white_1797421292509.jpg'),
    out: '23_CDB68389_ball.png'
  },
  {
    src: join(BRAIN_DIR, 'qq_bowtie_salon_clean_v2_1797421298656.jpg'),
    out: '26b_FD7CC202_bowtie_salon.png'
  }
];

async function main() {
  for (const item of RESTORED_BATCH2) {
    const buf = await readFile(item.src);
    const blob = new Blob([buf], { type: 'image/jpeg' });
    const outBlob = await removeBackground(blob, { output: { format: 'image/png' } });
    const outBuf = Buffer.from(await outBlob.arrayBuffer());
    await writeFile(join(OUT_DIR, item.out), outBuf);
    console.log('Saved clean transparent PNG (no white border):', item.out);
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
