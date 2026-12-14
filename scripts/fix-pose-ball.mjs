import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const HEAD_BALL_SRC = fileURLToPath(new URL('../qq-cutouts-review/23_CDB68389_ball.png', import.meta.url));
const BODY_SRC = fileURLToPath(new URL('../qq-cutouts-review/09c_1D18001F_sofa_stand.png', import.meta.url));
const OUT_PATH = fileURLToPath(new URL('../public/assets/pose_ball.webp', import.meta.url));

async function main() {
  // 1. 取 09c 站立身體，水平翻轉為面朝左側，並裁掉頭部保留完整身體與四肢
  const bodyFull = await sharp(BODY_SRC)
    .flop()
    .resize(360, 516, { fit: 'fill' })
    .ensureAlpha()
    .png()
    .toBuffer();

  // 遮罩掉 09c 原頭部與耳朵區域（保留 y >= 245 的身體、四肢與尾巴，並柔化邊緣）
  const bodyRaw = await sharp(bodyFull)
    .extract({ left: 0, top: 245, width: 360, height: 271 })
    .ensureAlpha()
    .png()
    .toBuffer();

  const bodyMask = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="360" height="271">
    <defs><filter id="b" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="8"/></filter></defs>
    <rect x="8" y="10" width="344" height="253" rx="28" fill="#fff" filter="url(#b)"/>
  </svg>`);

  const bodyOnly = await sharp(bodyRaw)
    .composite([{ input: bodyMask, blend: 'dest-in' }])
    .png()
    .toBuffer();

  // 2. 取 23_CDB68389_ball.png 左上側的 QQ 頭與足球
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

  // 3. 合成到 440x460 畫布，無白邊透明輸出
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

  console.log('Fixed pose_ball.webp with full standing body + soccer ball!');
}

main().catch((e) => { console.error(e); process.exit(1); });
