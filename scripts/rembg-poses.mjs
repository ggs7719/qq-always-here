import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { removeBackground } from '@imgly/background-removal-node';

const CROPPED_DIR = fileURLToPath(new URL('../raw-assets/cropped/', import.meta.url));
const CUTOUT_DIR = fileURLToPath(new URL('../raw-assets/cutouts/', import.meta.url));

async function main() {
  await mkdir(CUTOUT_DIR, { recursive: true });
  const files = (await readdir(CROPPED_DIR)).filter((f) => f.endsWith('.png'));
  for (const f of files) {
    const buf = await readFile(join(CROPPED_DIR, f));
    const blob = new Blob([buf], { type: 'image/png' });
    const outBlob = await removeBackground(blob, { output: { format: 'image/png' } });
    const outBuf = Buffer.from(await outBlob.arrayBuffer());
    await writeFile(join(CUTOUT_DIR, f), outBuf);
    console.log('Removed bg:', f);
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
