import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import sharp from 'sharp';

const REVIEW_DIR = fileURLToPath(new URL('../qq-cutouts-review/', import.meta.url));
const RIGS_DIR = fileURLToPath(new URL('../public/assets/rigs/', import.meta.url));
const BALL_OUT = fileURLToPath(new URL('../public/assets/pose_ball.webp', import.meta.url));

const TARGETS = [
  { id: '01', file: '01_IMG_5581_walk.png', mode: 'upright' },
  { id: '02', file: '02_IMG_5582_sleep_paw.png', mode: 'sideSleep' },
  { id: '03', file: '03_IMG_5583_sleep_side.png', mode: 'sideSleep' },
  { id: '04', file: '04_IMG_5584_smile.png', mode: 'upright' },
  { id: '05', file: '05_003154EE_leash.png', mode: 'upright' },
  { id: '06', file: '06_084D6755_puppy.png', mode: 'upright' },
  { id: '07', file: '07_08C2546E_closeup.png', mode: 'upright' },
  { id: '08', file: '08_1797F8B4_held.png', mode: 'upright' },
  { id: '09a', file: '09a_1D18001F_sofa_sit.png', mode: 'upright' },
  { id: '09b', file: '09b_1D18001F_sofa_lie.png', mode: 'lying' },
  { id: '09c', file: '09c_1D18001F_sofa_stand.png', mode: 'upright' },
  { id: '09d', file: '09d_1D18001F_sofa_front.png', mode: 'upright' },
  { id: '10', file: '10_30E85894_rest.png', mode: 'lying' },
  { id: '11', file: '11_3E75B0A3_donut.png', mode: 'upright' },
  { id: '12', file: '12_4F18328C_belly.png', mode: 'upright' },
  { id: '13', file: '13_559E45C2_car.png', mode: 'upright' },
  { id: '14', file: '14_60ED6A03_table.png', mode: 'upright' },
  { id: '16', file: '16_858A9C1C_red_stand.png', mode: 'upright' },
  { id: '17', file: '17_8F6D6A6D_pet_squint.png', mode: 'keep17' },
  { id: '18', file: '18_9883D47A_bee.png', mode: 'upright' },
  { id: '19', file: '19_9ACD6E4A_toy.png', mode: 'lying' },
  { id: '21', file: '21_C03CA376_bandana.png', mode: 'lying' },
  { id: '22', file: '22_CAD2B8F1_outdoor.png', mode: 'standLeft' },
  { id: '23', file: '23_CDB68389_ball.png', mode: 'standLeft' },
  { id: '24', file: '24_D171D2B6_sit_floor.png', mode: 'upright' },
  { id: '25', file: '25_EBAF570D_stretch.png', mode: 'lying' },
  { id: '26a', file: '26a_FD7CC202_bowtie_sit.png', mode: 'upright' },
  { id: '26b', file: '26b_FD7CC202_bowtie_salon.png', mode: 'upright' }
];

async function findAlphaBounds(pngBuf, width, height) {
  const { data } = await sharp(pngBuf).extractChannel('alpha').raw().toBuffer({ resolveWithObject: true });
  let minX = width, minY = height, maxX = 0, maxY = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[y * width + x] > 25) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX <= minX || maxY <= minY) {
    return { bx: 0, by: 0, bw: width, bh: height };
  }
  return { bx: minX, by: minY, bw: maxX - minX + 1, bh: maxY - minY + 1 };
}

async function slicePart(srcBuf, box, outPath, featherPx = 8) {
  const left = Math.max(0, Math.round(box.left));
  const top = Math.max(0, Math.round(box.top));
  const width = Math.max(4, Math.round(box.width));
  const height = Math.max(4, Math.round(box.height));

  const cropped = await sharp(srcBuf)
    .extract({ left, top, width, height })
    .ensureAlpha()
    .png()
    .toBuffer();

  const f = Math.min(featherPx, Math.floor(Math.min(width, height) / 5));
  const svgMask = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
    <defs><filter id="f" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="${f}"/></filter></defs>
    <rect x="${f}" y="${f}" width="${Math.max(1, width - f * 2)}" height="${Math.max(1, height - f * 2)}" rx="${f * 2}" fill="#fff" filter="url(#f)"/>
  </svg>`;
  const maskBuf = await sharp(Buffer.from(svgMask)).png().toBuffer();

  await sharp(cropped)
    .composite([{ input: maskBuf, blend: 'dest-in' }])
    .webp({ quality: 86, alphaQuality: 90 })
    .toFile(outPath);

  return { left, top, width, height };
}

function clampBox(left, top, width, height, maxW, maxH) {
  const l = Math.max(0, Math.min(maxW - 4, Math.round(left)));
  const t = Math.max(0, Math.min(maxH - 4, Math.round(top)));
  const w = Math.max(4, Math.min(maxW - l, Math.round(width)));
  const h = Math.max(4, Math.min(maxH - t, Math.round(height)));
  return { left: l, top: t, width: w, height: h };
}

async function buildRig(target) {
  if (target.mode === 'keep17') {
    return { id: '17', configUrl: './assets/rig/rig-config.json' };
  }

  const outSubdir = join(RIGS_DIR, target.id);
  await mkdir(outSubdir, { recursive: true });

  const srcPath = join(REVIEW_DIR, target.file);
  const baseBuf = await sharp(srcPath)
    .resize({ width: 640, height: 640, fit: 'inside', withoutEnlargement: true })
    .ensureAlpha()
    .png()
    .toBuffer();

  const meta = await sharp(baseBuf).metadata();
  const W = meta.width;
  const H = meta.height;
  const { bx, by, bw, bh } = await findAlphaBounds(baseBuf, W, H);

  let partDefs = [];
  if (target.mode === 'upright') {
    partDefs = [
      { id: 'tail', box: clampBox(bx, by + bh * 0.48, bw * 0.30, bh * 0.34, W, H), origin: '90% 70%', zIndex: 1 },
      { id: 'torso', box: clampBox(bx + bw * 0.10, by + bh * 0.25, bw * 0.82, bh * 0.75, W, H), origin: '50% 95%', zIndex: 2 },
      { id: 'earL', box: clampBox(bx, by + bh * 0.06, bw * 0.36, bh * 0.32, W, H), origin: '82% 22%', zIndex: 3 },
      { id: 'earR', box: clampBox(bx + bw * 0.64, by + bh * 0.06, bw * 0.36, bh * 0.32, W, H), origin: '18% 22%', zIndex: 3 },
      { id: 'head', box: clampBox(bx + bw * 0.14, by, bw * 0.72, bh * 0.42, W, H), origin: '50% 85%', zIndex: 4 }
    ];
  } else if (target.mode === 'sideSleep') {
    partDefs = [
      { id: 'torso', box: clampBox(bx, by + bh * 0.05, bw * 0.72, bh * 0.95, W, H), origin: '50% 80%', zIndex: 2 },
      { id: 'head', box: clampBox(bx + bw * 0.45, by, bw * 0.55, bh * 0.72, W, H), origin: '25% 75%', zIndex: 4 }
    ];
  } else if (target.mode === 'standLeft') {
    // 頭在左側、身體與尾巴在右側（如 22_CAD2B8F1_outdoor、23_CDB68389_ball）
    partDefs = [
      { id: 'tail', box: clampBox(bx + bw * 0.78, by + bh * 0.22, bw * 0.22, bh * 0.34, W, H), origin: '15% 75%', zIndex: 1 },
      { id: 'torso', box: clampBox(bx + bw * 0.04, by + bh * 0.18, bw * 0.90, bh * 0.82, W, H), origin: '50% 95%', zIndex: 2 },
      { id: 'head', box: clampBox(bx, by, bw * 0.54, bh * 0.62, W, H), origin: '72% 65%', zIndex: 4 }
    ];
  } else {
    partDefs = [
      { id: 'torso', box: clampBox(bx, by + bh * 0.22, bw, bh * 0.78, W, H), origin: '50% 85%', zIndex: 2 },
      { id: 'earL', box: clampBox(bx + bw * 0.04, by + bh * 0.04, bw * 0.32, bh * 0.35, W, H), origin: '82% 22%', zIndex: 3 },
      { id: 'earR', box: clampBox(bx + bw * 0.62, by + bh * 0.04, bw * 0.32, bh * 0.35, W, H), origin: '18% 22%', zIndex: 3 },
      { id: 'head', box: clampBox(bx + bw * 0.15, by, bw * 0.70, bh * 0.52, W, H), origin: '50% 85%', zIndex: 4 }
    ];
  }

  const configParts = [];
  for (const p of partDefs) {
    const fileName = `rig-${p.id}.webp`;
    const actual = await slicePart(baseBuf, p.box, join(outSubdir, fileName), 8);
    configParts.push({
      id: p.id,
      src: `./assets/rigs/${target.id}/${fileName}`,
      leftPct: Number(((actual.left / W) * 100).toFixed(2)),
      topPct: Number(((actual.top / H) * 100).toFixed(2)),
      widthPct: Number(((actual.width / W) * 100).toFixed(2)),
      heightPct: Number(((actual.height / H) * 100).toFixed(2)),
      origin: p.origin,
      zIndex: p.zIndex
    });
  }

  const cfg = { width: W, height: H, mode: target.mode, parts: configParts };
  await writeFile(join(outSubdir, 'rig-config.json'), JSON.stringify(cfg, null, 2));
  console.log(`Built 2D rig [${target.id}] (${target.mode}) -> ${partDefs.length} parts`);
  return { id: target.id, configUrl: `./assets/rigs/${target.id}/rig-config.json` };
}

async function main() {
  await mkdir(RIGS_DIR, { recursive: true });
  const onlyArg = process.argv.find((a) => a.startsWith('--only='));
  const onlyId = onlyArg ? onlyArg.slice('--only='.length) : null;
  if (onlyId) {
    const t = TARGETS.find((item) => item.id === onlyId);
    if (!t) throw new Error(`Unknown rig id: ${onlyId}`);
    await buildRig(t);
    console.log(`Done! Rebuilt rig ${onlyId}.`);
    return;
  }

  const manifest = {};
  for (const t of TARGETS) {
    const res = await buildRig(t);
    manifest[res.id] = res.configUrl;
  }
  await writeFile(join(RIGS_DIR, 'manifest.json'), JSON.stringify(manifest, null, 2));

  // 同步將原圖完整去背的 23_CDB68389_ball.png 更新至 pose_ball.webp
  await sharp(join(REVIEW_DIR, '23_CDB68389_ball.png'))
    .trim()
    .resize({ width: 520, height: 520, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 88, alphaQuality: 92 })
    .toFile(BALL_OUT);

  console.log(`Done! Built ${TARGETS.length} 2D photo rigs & updated pose_ball.webp.`);
}

main().catch((e) => { console.error(e); process.exit(1); });
