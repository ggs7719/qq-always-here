import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { removeBackground } from '@imgly/background-removal-node';

const STAGE_DIR = fileURLToPath(new URL('../raw-assets/review-cropped/', import.meta.url));
const OUT_DIR = fileURLToPath(new URL('../qq-cutouts-review/', import.meta.url));

async function main() {
  await mkdir(OUT_DIR, { recursive: true });
  const files = (await readdir(STAGE_DIR)).filter((f) => f.endsWith('.png')).sort();
  for (const [idx, f] of files.entries()) {
    const buf = await readFile(join(STAGE_DIR, f));
    const blob = new Blob([buf], { type: 'image/png' });
    const outBlob = await removeBackground(blob, { output: { format: 'image/png' } });
    const outBuf = Buffer.from(await outBlob.arrayBuffer());
    await writeFile(join(OUT_DIR, f), outBuf);
    console.log(`[${idx + 1}/${files.length}] Cutout (no white border): ${f}`);
  }
  console.log('Done! All clean cutouts saved to qq-cutouts-review/');
}

main().catch((e) => { console.error(e); process.exit(1); });
