import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import sharp from 'sharp';

const RAW_DIR = fileURLToPath(new URL('../raw-assets/', import.meta.url));
const OUT_DIR = fileURLToPath(new URL('../public/assets/', import.meta.url));

const bowlsSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1000">
  <ellipse cx="1220" cy="762" rx="34" ry="12" fill="rgba(20,12,6,0.35)"/>
  <ellipse cx="1350" cy="766" rx="34" ry="12" fill="rgba(20,12,6,0.35)"/>
  <path d="M1190 738 L1250 738 L1244 761 Q1220 769 1196 761 Z" fill="#D88C5A" stroke="#9E5E35" stroke-width="2"/>
  <ellipse cx="1220" cy="738" rx="30" ry="9" fill="#F5EDE3" stroke="#9E5E35" stroke-width="2"/>
  <circle cx="1212" cy="738" r="3.5" fill="#6E4423"/>
  <circle cx="1221" cy="736" r="4" fill="#5C361A"/>
  <circle cx="1229" cy="739" r="3.5" fill="#6E4423"/>
  <path d="M1320 742 L1380 742 L1374 765 Q1350 773 1326 765 Z" fill="#6E9EC0" stroke="#446E8C" stroke-width="2"/>
  <ellipse cx="1350" cy="742" rx="30" ry="9" fill="#F7FBFE" stroke="#446E8C" stroke-width="2"/>
  <ellipse cx="1350" cy="743" rx="24" ry="6" fill="#AED6F1"/>
</svg>`;

async function main() {
  await sharp(join(RAW_DIR, 'living_17494720.jpg'))
    .resize(1600, 1000, { fit: 'cover' })
    .composite([{ input: Buffer.from(bowlsSvg), blend: 'over' }])
    .webp({ quality: 86 })
    .toFile(join(OUT_DIR, 'bg-living.webp'));

  await sharp(join(RAW_DIR, 'park_16333958.jpg'))
    .resize(1600, 1000, { fit: 'cover' })
    .webp({ quality: 86 })
    .toFile(join(OUT_DIR, 'bg-park.webp'));

  console.log('Updated bg-living.webp and bg-park.webp with photorealistic images.');
}

main().catch((e) => { console.error(e); process.exit(1); });
