import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import sharp from 'sharp';

const REVIEW_DIR = fileURLToPath(new URL('../qq-cutouts-review/', import.meta.url));
const RIGS_DIR = fileURLToPath(new URL('../public/assets/rigs/', import.meta.url));
const RIG_17_JSON = fileURLToPath(new URL('../public/assets/rig/rig-config.json', import.meta.url));
const GENERATED_MANIFEST_JS = fileURLToPath(new URL('../src/rig-manifest.js', import.meta.url));

// front2: 正面坐姿，拆成「身體」與「頭部」兩層（僅頸部交界柔邊，外緣完全不裁切，無重影無破圖）
// intact: 側面／趴姿／叼球／角度照，保留完整單層主體搭配骨架呼吸／輕晃動畫（零破圖零重影，且載入極快）
// keep17: 保留已精調的 17 號 5 部位骨架
const TARGETS = [
  { id: '01', file: '01_IMG_5581_walk.png', mode: 'intact' },
  { id: '02', file: '02_IMG_5582_sleep_paw.png', mode: 'intact' },
  { id: '03', file: '03_IMG_5583_sleep_side.png', mode: 'intact' },
  { id: '04', file: '04_IMG_5584_smile.png', mode: 'front2', neckRatio: 0.42 },
  { id: '05', file: '05_003154EE_leash.png', mode: 'intact' },
  { id: '06', file: '06_084D6755_puppy.png', mode: 'front2', neckRatio: 0.48 },
  { id: '07', file: '07_08C2546E_closeup.png', mode: 'front2', neckRatio: 0.43 },
  { id: '08', file: '08_1797F8B4_held.png', mode: 'front2', neckRatio: 0.44 },
  { id: '09a', file: '09a_1D18001F_sofa_sit.png', mode: 'front2', neckRatio: 0.40 },
  { id: '09b', file: '09b_1D18001F_sofa_lie.png', mode: 'intact' },
  { id: '09c', file: '09c_1D18001F_sofa_stand.png', mode: 'intact' },
  { id: '09d', file: '09d_1D18001F_sofa_front.png', mode: 'front2', neckRatio: 0.42 },
  { id: '10', file: '10_30E85894_rest.png', mode: 'intact' },
  { id: '11', file: '11_3E75B0A3_donut.png', mode: 'intact' },
  { id: '12', file: '12_4F18328C_belly.png', mode: 'front2', neckRatio: 0.36 },
  { id: '13', file: '13_559E45C2_car.png', mode: 'front2', neckRatio: 0.44 },
  { id: '14', file: '14_60ED6A03_table.png', mode: 'intact' },
  { id: '16', file: '16_858A9C1C_red_stand.png', mode: 'intact' },
  { id: '17', file: '17_8F6D6A6D_pet_squint.png', mode: 'keep17' },
  { id: '18', file: '18_9883D47A_bee.png', mode: 'intact' },
  { id: '19', file: '19_9ACD6E4A_toy.png', mode: 'intact' },
  { id: '21', file: '21_C03CA376_bandana.png', mode: 'intact' },
  { id: '22', file: '22_CAD2B8F1_outdoor.png', mode: 'intact' },
  { id: '23', file: '23_CDB68389_ball.png', mode: 'intact' },
  { id: '24', file: '24_D171D2B6_sit_floor.png', mode: 'front2', neckRatio: 0.45 },
  { id: '25', file: '25_EBAF570D_stretch.png', mode: 'intact' },
  { id: '26a', file: '26a_FD7CC202_bowtie_sit.png', mode: 'front2', neckRatio: 0.44 },
  { id: '26b', file: '26b_FD7CC202_bowtie_salon.png', mode: 'front2', neckRatio: 0.44 }
];

async function findAlphaBounds(pngBuf, width, height) {
  const { data } = await sharp(pngBuf).extractChannel('alpha').raw().toBuffer({ resolveWithObject: true });
  let minX = width, minY = height, maxX = 0, maxY = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[y * width + x] > 20) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX <= minX || maxY <= minY) return { bx: 0, by: 0, bw: width, bh: height };
  return { bx: minX, by: minY, bw: maxX - minX + 1, bh: maxY - minY + 1 };
}

/**
 * 僅針對單一水平線（頭部底緣）做柔和過渡，其餘外緣 100% 保留不裁切
 */
async function sliceHeadWithSoftBottom(srcBuf, box, outPath, fadePx = 14) {
  const cropped = await sharp(srcBuf).extract(box).ensureAlpha().png().toBuffer();
  const { data, info } = await sharp(cropped).raw().toBuffer({ resolveWithObject: true });
  const buf = Buffer.from(data);
  const startFadeY = Math.max(0, info.height - fadePx);
  for (let y = startFadeY; y < info.height; y++) {
    const factor = 1 - (y - startFadeY) / fadePx;
    for (let x = 0; x < info.width; x++) {
      const idx = (y * info.width + x) * 4 + 3;
      buf[idx] = Math.round(buf[idx] * Math.max(0, factor));
    }
  }
  await sharp(buf, { raw: { width: info.width, height: info.height, channels: 4 } })
    .webp({ quality: 82, alphaQuality: 88 })
    .toFile(outPath);
}

async function buildRig(target) {
  if (target.mode === 'keep17') {
    const { readFile } = await import('node:fs/promises');
    return { id: '17', cfg: JSON.parse(await readFile(RIG_17_JSON, 'utf8')) };
  }

  const outSubdir = join(RIGS_DIR, target.id);
  await mkdir(outSubdir, { recursive: true });

  // 縮放至最大 440px（符合螢幕顯示大小，大幅加快載入速度）
  const baseBuf = await sharp(join(REVIEW_DIR, target.file))
    .trim()
    .resize({ width: 440, height: 440, fit: 'inside', withoutEnlargement: true })
    .ensureAlpha()
    .png()
    .toBuffer();

  const meta = await sharp(baseBuf).metadata();
  const W = meta.width;
  const H = meta.height;

  const parts = [];

  if (target.mode === 'front2') {
    const { by, bh } = await findAlphaBounds(baseBuf, W, H);
    const neckY = Math.round(by + bh * target.neckRatio);
    const headBottom = Math.min(H, neckY + 14);
    const torsoTop = Math.max(0, neckY - 4);

    await sliceHeadWithSoftBottom(
      baseBuf,
      { left: 0, top: 0, width: W, height: headBottom },
      join(outSubdir, 'rig-head.webp'),
      14
    );
    await sharp(baseBuf)
      .extract({ left: 0, top: torsoTop, width: W, height: H - torsoTop })
      .webp({ quality: 82, alphaQuality: 88 })
      .toFile(join(outSubdir, 'rig-torso.webp'));

    parts.push({
      id: 'torso',
      src: `./assets/rigs/${target.id}/rig-torso.webp`,
      leftPct: 0,
      topPct: Number(((torsoTop / H) * 100).toFixed(2)),
      widthPct: 100,
      heightPct: Number((((H - torsoTop) / H) * 100).toFixed(2)),
      origin: '50% 95%',
      zIndex: 2
    });
    parts.push({
      id: 'head',
      src: `./assets/rigs/${target.id}/rig-head.webp`,
      leftPct: 0,
      topPct: 0,
      widthPct: 100,
      heightPct: Number(((headBottom / H) * 100).toFixed(2)),
      origin: '50% 88%',
      zIndex: 4
    });
  } else {
    // intact: 完整無切線單層主體（零重影零破圖）
    await sharp(baseBuf)
      .webp({ quality: 82, alphaQuality: 88 })
      .toFile(join(outSubdir, 'rig-torso.webp'));

    parts.push({
      id: 'torso',
      src: `./assets/rigs/${target.id}/rig-torso.webp`,
      leftPct: 0,
      topPct: 0,
      widthPct: 100,
      heightPct: 100,
      origin: '50% 92%',
      zIndex: 2
    });
  }

  const cfg = { width: W, height: H, mode: target.mode, parts };
  await writeFile(join(outSubdir, 'rig-config.json'), JSON.stringify(cfg, null, 2));
  return { id: target.id, cfg };
}

async function main() {
  await mkdir(RIGS_DIR, { recursive: true });
  const rigMap = {};
  for (const t of TARGETS) {
    const res = await buildRig(t);
    rigMap[res.id] = res.cfg;
    console.log(`Built clean rig [${t.id}] (${t.mode})`);
  }

  // 直接內嵌進 src/rig-manifest.js，省去所有 rig-config.json 網路請求
  const jsOut = `// Auto-generated by scripts/build-all-rigs.mjs\nexport const RIG_CONFIGS = ${JSON.stringify(rigMap)};\n`;
  await writeFile(GENERATED_MANIFEST_JS, jsOut);
  console.log(`Done! Built ${TARGETS.length} clean rigs & generated src/rig-manifest.js`);
}

main().catch((e) => { console.error(e); process.exit(1); });
