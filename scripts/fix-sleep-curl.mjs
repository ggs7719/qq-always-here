import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const RAW_6F1 = fileURLToPath(new URL('../raw-assets/6F1DDD69-D865-471B-B2E2-7B5098787717.jpeg', import.meta.url));
const OUT_PATH = fileURLToPath(new URL('../public/assets/pose_sleep_curl.webp', import.meta.url));

async function main() {
  // 1. 從原圖 6F1DDD69 裁出真實的白色小被子＋QQ 區域
  const rawCrop = await sharp(RAW_6F1)
    .extract({ left: 36, top: 205, width: 690, height: 550 })
    .resize(460, 366, { fit: 'fill' })
    .ensureAlpha()
    .png()
    .toBuffer();

  // 2. 剔除深綠／暗色皮革沙發像素，保留真實白色小被子與暖金色 QQ
  const { data, info } = await sharp(rawCrop).raw().toBuffer({ resolveWithObject: true });
  const buf = Buffer.from(data);
  const W = info.width;
  const H = info.height;

  for (let i = 0; i < W * H; i++) {
    const r = buf[i * 4];
    const g = buf[i * 4 + 1];
    const b = buf[i * 4 + 2];
    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    // 沙發為綠色系（g 接近或高於 r，且非高亮度純白被子）或暗部陰影；QQ 毛色偏暖紅金（r 明顯高於 g）
    const isWhiteBlanket = minC > 185;
    const isGreenSofa = !isWhiteBlanket && (
      (g >= r - 6 && maxC < 190) ||
      (maxC < 130 && r - g < 16)
    );
    if (isGreenSofa) {
      buf[i * 4 + 3] = 0;
    }
  }

  // 3. 連通區域分析：只保留最大主體（白被子＋QQ），清除零星暗角雜點
  const visited = new Uint8Array(W * H);
  const queue = new Int32Array(W * H);
  const components = [];
  for (let i = 0; i < W * H; i++) {
    if (buf[i * 4 + 3] > 0 && !visited[i]) {
      let head = 0, tail = 0;
      queue[tail++] = i;
      visited[i] = 1;
      const pixels = [];
      while (head < tail) {
        const cur = queue[head++];
        pixels.push(cur);
        const cx = cur % W;
        const cy = (cur - cx) / W;
        const nbs = [cx > 0 ? cur - 1 : -1, cx < W - 1 ? cur + 1 : -1, cy > 0 ? cur - W : -1, cy < H - 1 ? cur + W : -1];
        for (const n of nbs) {
          if (n >= 0 && !visited[n] && buf[n * 4 + 3] > 0) {
            visited[n] = 1;
            queue[tail++] = n;
          }
        }
      }
      components.push(pixels);
    }
  }
  if (components.length > 1) {
    components.sort((a, b) => b.length - a.length);
    for (let c = 1; c < components.length; c++) {
      for (const px of components[c]) buf[px * 4 + 3] = 0;
    }
  }

  await sharp(buf, { raw: { width: W, height: H, channels: 4 } })
    .trim()
    .resize({ width: 440, height: 440, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 88, alphaQuality: 92 })
    .toFile(OUT_PATH);

  console.log('Fixed pose_sleep_curl.webp cleanly with real blanket & QQ.');
}

main().catch((e) => { console.error(e); process.exit(1); });
