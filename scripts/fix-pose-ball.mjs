import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const HEAD_BALL_SRC = fileURLToPath(new URL('../qq-cutouts-review/23_CDB68389_ball.png', import.meta.url));
const BODY_SRC = fileURLToPath(new URL('../qq-cutouts-review/09c_1D18001F_sofa_stand.png', import.meta.url));
const OUT_PATH = fileURLToPath(new URL('../public/assets/pose_ball.webp', import.meta.url));

async function getOpaqueMeanRgb(pngBuf) {
  const { data, info } = await sharp(pngBuf).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let r = 0, g = 0, b = 0, count = 0;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] > 180) {
      // Exclude bright white/greenish soccer ball pixels (high luminance + low redness)
      const pr = data[i], pg = data[i + 1], pb = data[i + 2];
      if (pr > 195 && pg > 195 && pb > 195) continue;
      r += pr;
      g += pg;
      b += pb;
      count++;
    }
  }
  return count ? { r: r / count, g: g / count, b: b / count } : { r: 150, g: 110, b: 70 };
}

async function main() {
  const bodyFull = await sharp(BODY_SRC)
    .flop()
    .resize(360, 516, { fit: 'fill' })
    .ensureAlpha()
    .png()
    .toBuffer();

  const bodyRaw = await sharp(bodyFull)
    .extract({ left: 0, top: 245, width: 360, height: 271 })
    .ensureAlpha()
    .png()
    .toBuffer();

  const hbMeta = await sharp(HEAD_BALL_SRC).metadata();
  const headCrop = await sharp(HEAD_BALL_SRC)
    .extract({
      left: 0,
      top: 0,
      width: Math.round(hbMeta.width * 0.56),
      height: Math.round(hbMeta.height * 0.70)
    })
    .resize(235, 235, { fit: 'inside' })
    .ensureAlpha()
    .png()
    .toBuffer();

  // 計算頭與身體的毛色平均 RGB，將身體色調與亮度對齊頭部
  const headMean = await getOpaqueMeanRgb(headCrop);
  const bodyMean = await getOpaqueMeanRgb(bodyRaw);
  const rGain = Math.min(1.8, Math.max(0.7, headMean.r / bodyMean.r));
  const gGain = Math.min(1.8, Math.max(0.7, headMean.g / bodyMean.g));
  const bGain = Math.min(1.8, Math.max(0.7, headMean.b / bodyMean.b));

  const bodyColorMatched = await sharp(bodyRaw)
    .recomb([
      [rGain, 0, 0],
      [0, gGain, 0],
      [0, 0, bGain]
    ])
    .png()
    .toBuffer();

  const bodyMask = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="360" height="271">
    <defs><filter id="b" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="8"/></filter></defs>
    <rect x="8" y="10" width="344" height="253" rx="28" fill="#fff" filter="url(#b)"/>
  </svg>`);

  const bodyOnly = await sharp(bodyColorMatched)
    .composite([{ input: bodyMask, blend: 'dest-in' }])
    .png()
    .toBuffer();

  const canvas = await sharp({
    create: {
      width: 440,
      height: 460,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 }
    }
  })
    .composite([
      { input: bodyOnly, left: 80, top: 170 },
      { input: headCrop, left: 46, top: 45 }
    ])
    .png()
    .toBuffer();

  await sharp(canvas)
    .trim()
    .resize({ width: 480, height: 480, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 88, alphaQuality: 92 })
    .toFile(OUT_PATH);

  console.log(`Color-matched pose_ball.webp (gains: R=${rGain.toFixed(2)}, G=${gGain.toFixed(2)}, B=${bGain.toFixed(2)})`);
}

main().catch((e) => { console.error(e); process.exit(1); });
