import { readdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import sharp from 'sharp';

const REVIEW_DIR = fileURLToPath(new URL('../qq-cutouts-review/', import.meta.url));
const ASSETS_DIR = fileURLToPath(new URL('../public/assets/', import.meta.url));

/**
 * 清理透明圖的模糊邊緣、半透明陰影與孤立雜訊色塊：
 * 1. 移除半透明灰邊 (alpha < 110 -> 0，其餘平滑拉高至實心)
 * 2. 連通區域分析：只保留主體狗（及面積 >= 8% 主體的相鄰部位），清除孤立色塊與雜點
 * 3. 外緣 2px 去灰影（低飽和度且偏暗/偏灰的外緣像素剔除）
 */
async function cleanAlphaAndIslands(filePath, isWebp = false) {
  const inputBuf = await readFile(filePath);
  const { data, info } = await sharp(inputBuf)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const { width: W, height: H } = info;
  const buf = Buffer.from(data);

  // Step 1: 清理半透明模糊邊緣
  for (let i = 0; i < W * H; i++) {
    const a = buf[i * 4 + 3];
    if (a < 115) {
      buf[i * 4 + 3] = 0;
    } else if (a < 230) {
      buf[i * 4 + 3] = Math.min(255, Math.round(((a - 115) / 115) * 255));
    }
  }

  // Step 2: 外緣 2px 檢查，移除明顯灰色/陰影/白霧邊緣
  const origAlpha = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) origAlpha[i] = buf[i * 4 + 3];

  for (let y = 1; y < H - 1; y++) {
    for (let x = 1; x < W - 1; x++) {
      const idx = y * W + x;
      if (origAlpha[idx] === 0) continue;
      const isEdge =
        origAlpha[idx - 1] === 0 ||
        origAlpha[idx + 1] === 0 ||
        origAlpha[idx - W] === 0 ||
        origAlpha[idx + W] === 0;
      if (isEdge) {
        const r = buf[idx * 4];
        const g = buf[idx * 4 + 1];
        const b = buf[idx * 4 + 2];
        const maxC = Math.max(r, g, b);
        const minC = Math.min(r, g, b);
        const sat = maxC === 0 ? 0 : (maxC - minC) / maxC;
        // 幾乎無飽和度的亮白霧邊或暗灰陰影邊
        if ((sat < 0.14 && maxC > 195) || (sat < 0.12 && maxC < 65)) {
          buf[idx * 4 + 3] = 0;
        }
      }
    }
  }

  // Step 3: 連通區域分析 (BFS) 去除孤立色塊與雜點
  const visited = new Uint8Array(W * H);
  const components = [];
  const queue = new Int32Array(W * H);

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

        const neighbors = [
          cx > 0 ? cur - 1 : -1,
          cx < W - 1 ? cur + 1 : -1,
          cy > 0 ? cur - W : -1,
          cy < H - 1 ? cur + W : -1
        ];
        for (const n of neighbors) {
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
    const mainSize = components[0].length;
    for (let c = 1; c < components.length; c++) {
      // 小於主體 8% 的孤立色塊全數清除
      if (components[c].length < mainSize * 0.08) {
        for (const px of components[c]) {
          buf[px * 4 + 3] = 0;
        }
      }
    }
  }

  const pipeline = sharp(buf, { raw: { width: W, height: H, channels: 4 } });
  const outBuf = isWebp
    ? await pipeline.webp({ quality: 88, alphaQuality: 92 }).toBuffer()
    : await pipeline.png().toBuffer();
  await writeFile(filePath, outBuf);
}

async function main() {
  const reviewFiles = (await readdir(REVIEW_DIR)).filter((f) => f.endsWith('.png'));
  for (const f of reviewFiles) {
    await cleanAlphaAndIslands(join(REVIEW_DIR, f), false);
  }
  console.log(`Cleaned ${reviewFiles.length} review PNGs.`);

  const poseFiles = (await readdir(ASSETS_DIR)).filter((f) => f.startsWith('pose_') && f.endsWith('.webp'));
  for (const f of poseFiles) {
    await cleanAlphaAndIslands(join(ASSETS_DIR, f), true);
  }
  console.log(`Cleaned ${poseFiles.length} pose WebPs.`);
}

main().catch((e) => { console.error(e); process.exit(1); });
