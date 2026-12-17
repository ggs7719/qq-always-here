import ffmpegPath from 'ffmpeg-static';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdir, readdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';

const SRC_DIR = resolve('raw-assets/QQvideo');
const OUT_DIR = resolve('public/assets/videos');
const MAX_DIM = 480;

const VIDEO_MAP = [
  { id: 'v01', match: 'fc6bba7d', poses: ['greet', 'feedChicken'] },
  { id: 'v02', match: '38eec796', poses: ['greet', 'sofa'] },
  { id: 'v03', match: '6e2fb08f', poses: ['sofa', 'pet'] },
  { id: 'v04', match: 'd27d1817', poses: ['greet', 'sofa'] },
  { id: 'v05', match: 'f9d34d0c', poses: ['greet', 'sofa'] },
  { id: 'v06', match: '3ca8bc28', poses: ['sofa', 'nest'] },
  { id: 'v07', match: '1863d847', poses: ['pet', 'sofa'] },
  { id: 'v08', match: '8229f920', poses: ['greet', 'sofa'] },
  { id: 'v09', match: 'f3903131', poses: ['greet', 'sofa'] },
  { id: 'v10', match: 'fe7404a9', poses: ['nest', 'sofa'] },
  { id: 'v11', match: '283d39eb', poses: ['ball'], protectInteriorWhite: true },
  { id: 'v12', match: '01df197d', poses: ['greet', 'sofa'] },
  { id: 'v13', match: '7f08d7c7', poses: ['walk'] },
  { id: 'v14', match: '797684d8', poses: ['greet', 'sofa'] },
  { id: 'v15', match: '8d1cc4b2', poses: ['greet', 'sofa'] },
  { id: 'v16', match: '64678b58', poses: ['nest', 'sleepSide'], vignetteOnly: true },
  { id: 'v17', match: 'ef17f112', poses: ['feedKibble', 'drink', 'walk'] },
  { id: 'v18', match: '332c361b', poses: ['nest', 'sofa'] },
  { id: 'v19', match: '280a1d77', poses: ['pet', 'feedCan'] },
  { id: 'v20', match: 'a10534e0', poses: ['belly'] },
  { id: 'v21', match: '037c3052', poses: ['greet', 'walk'] },
  { id: 'v22', match: '9495b8d9', poses: ['walk'] },
  { id: 'v23', match: '875820d0', poses: ['walk'] },
  { id: 'v24', match: '2508542f', poses: ['sofa', 'pet'] },
  { id: 'v25', match: '9174d7d4', poses: ['sofa', 'greet'] },
  { id: 'v26', match: '89be7fab', poses: ['greet', 'feedChicken', 'drink'] },
  { id: 'v27', match: '514f31f2', poses: ['sleepCurl'] },
  { id: 'v28', match: 'b176489a', poses: ['sleepSide'] },
  { id: 'v29', match: '9340f46e', poses: ['sleepSide', 'sleepCurl'] }
];

function probeVideoSize(filePath) {
  try {
    execFileSync(ffmpegPath, ['-i', filePath], { stdio: 'pipe' });
  } catch (e) {
    const stderr = e.stderr.toString();
    const m = stderr.match(/Stream #0:0.*?,\s*(\d+)x(\d+)/);
    if (m) return { width: Number(m[1]), height: Number(m[2]) };
  }
  return { width: 720, height: 1280 };
}

function even(n) {
  return Math.max(2, Math.round(n / 2) * 2);
}

/**
 * 將單幀 RGB 去背並輸出上下堆疊的 Stacked Alpha RGB 緩衝（高 2*H）
 */
function buildStackedFrame(rgb, offset, W, H, options = {}) {
  const N = W * H;
  const out = Buffer.allocUnsafe(N * 2 * 3);

  if (options.vignetteOnly) {
    // 毯子背景：複製上半部原圖，下半部輸出柔邊橢圓遮罩避免生硬方框
    rgb.copy(out, 0, offset, offset + N * 3);
    const cx = W * 0.5;
    const cy = H * 0.5;
    for (let y = 0; y < H; y++) {
      const dy = (y - cy) / (H * 0.48);
      for (let x = 0; x < W; x++) {
        const dx = (x - cx) / (W * 0.48);
        const r = Math.hypot(dx, dy);
        const a = r <= 0.78 ? 255 : r >= 1.0 ? 0 : Math.round(((1.0 - r) / 0.22) * 255);
        const ap = (N + y * W + x) * 3;
        out[ap] = a;
        out[ap + 1] = a;
        out[ap + 2] = a;
      }
    }
    return out;
  }

  const bg = new Uint8Array(N);
  const queue = new Int32Array(N);
  let head = 0;
  let tail = 0;

  const isPureBg = (idx) => {
    const p = offset + idx * 3;
    const r = rgb[p], g = rgb[p + 1], b = rgb[p + 2];
    const maxC = r > g ? (r > b ? r : b) : (g > b ? g : b);
    const minC = r < g ? (r < b ? r : b) : (g < b ? g : b);
    const luma = (r * 77 + g * 150 + b * 29) >> 8;
    return luma >= 244 && (maxC - minC) <= 13;
  };

  for (let x = 0; x < W; x++) {
    const top = x;
    const bot = (H - 1) * W + x;
    if (!bg[top] && isPureBg(top)) { bg[top] = 1; queue[tail++] = top; }
    if (!bg[bot] && isPureBg(bot)) { bg[bot] = 1; queue[tail++] = bot; }
  }
  for (let y = 1; y < H - 1; y++) {
    const left = y * W;
    const right = y * W + (W - 1);
    if (!bg[left] && isPureBg(left)) { bg[left] = 1; queue[tail++] = left; }
    if (!bg[right] && isPureBg(right)) { bg[right] = 1; queue[tail++] = right; }
  }

  while (head < tail) {
    const cur = queue[head++];
    const cx = cur % W;
    const cy = (cur - cx) / W;
    if (cx > 0) { const n = cur - 1; if (!bg[n] && isPureBg(n)) { bg[n] = 1; queue[tail++] = n; } }
    if (cx + 1 < W) { const n = cur + 1; if (!bg[n] && isPureBg(n)) { bg[n] = 1; queue[tail++] = n; } }
    if (cy > 0) { const n = cur - W; if (!bg[n] && isPureBg(n)) { bg[n] = 1; queue[tail++] = n; } }
    if (cy + 1 < H) { const n = cur + W; if (!bg[n] && isPureBg(n)) { bg[n] = 1; queue[tail++] = n; } }
  }

  // 清除底部腳邊與縫隙的灰白色地板陰影（保護有白色足球的影片）
  if (!options.protectInteriorWhite) {
    const shadowFloorY = Math.floor(H * 0.72);
    for (let i = shadowFloorY * W; i < N; i++) {
      if (bg[i]) continue;
      const p = offset + i * 3;
      const r = rgb[p], g = rgb[p + 1], b = rgb[p + 2];
      const maxC = r > g ? (r > b ? r : b) : (g > b ? g : b);
      const minC = r < g ? (r < b ? r : b) : (g < b ? g : b);
      const luma = (r * 77 + g * 150 + b * 29) >> 8;
      if ((maxC - minC) <= 18 && luma >= 184) {
        bg[i] = 1;
      }
    }
  }

  // 邊緣 2px 擴張清除反光白邊
  let frontier = [];
  for (let i = 0; i < N; i++) {
    if (bg[i]) continue;
    const x = i % W, y = (i - x) / W;
    if ((x > 0 && bg[i - 1]) || (x + 1 < W && bg[i + 1]) || (y > 0 && bg[i - W]) || (y + 1 < H && bg[i + W])) {
      frontier.push(i);
    }
  }
  for (let step = 0; step < 2 && frontier.length > 0; step++) {
    const nextFrontier = [];
    for (const idx of frontier) {
      if (bg[idx]) continue;
      const p = offset + idx * 3;
      const r = rgb[p], g = rgb[p + 1], b = rgb[p + 2];
      const maxC = r > g ? (r > b ? r : b) : (g > b ? g : b);
      const minC = r < g ? (r < b ? r : b) : (g < b ? g : b);
      const luma = (r * 77 + g * 150 + b * 29) >> 8;
      if ((maxC - minC) <= 18 && luma >= 214) {
        bg[idx] = 1;
        const x = idx % W, y = (idx - x) / W;
        if (x > 0 && !bg[idx - 1]) nextFrontier.push(idx - 1);
        if (x + 1 < W && !bg[idx + 1]) nextFrontier.push(idx + 1);
        if (y > 0 && !bg[idx - W]) nextFrontier.push(idx - W);
        if (y + 1 < H && !bg[idx + W]) nextFrontier.push(idx + W);
      }
    }
    frontier = nextFrontier;
  }

  // 寫入上半部 RGB（含邊緣色彩去污）與下半部 Alpha 遮罩
  for (let i = 0; i < N; i++) {
    const dstC = i * 3;
    const dstA = (N + i) * 3;
    if (bg[i]) {
      out[dstC] = 122; out[dstC + 1] = 88; out[dstC + 2] = 62;
      out[dstA] = 0; out[dstA + 1] = 0; out[dstA + 2] = 0;
      continue;
    }

    const srcP = offset + i * 3;
    let r = rgb[srcP], g = rgb[srcP + 1], b = rgb[srcP + 2];
    const x = i % W, y = (i - x) / W;
    let bgNeighbors = 0;
    if (x > 0 && bg[i - 1]) bgNeighbors++;
    if (x + 1 < W && bg[i + 1]) bgNeighbors++;
    if (y > 0 && bg[i - W]) bgNeighbors++;
    if (y + 1 < H && bg[i + W]) bgNeighbors++;

    let a = 255;
    if (bgNeighbors > 0) {
      const maxC = r > g ? (r > b ? r : b) : (g > b ? g : b);
      const minC = r < g ? (r < b ? r : b) : (g < b ? g : b);
      const luma = (r * 77 + g * 150 + b * 29) >> 8;
      if (luma > 185 && (maxC - minC) < 26) {
        a = Math.max(40, 220 - bgNeighbors * 45);
        r = Math.round(r * 0.55 + 115 * 0.45);
        g = Math.round(g * 0.55 + 82 * 0.45);
        b = Math.round(b * 0.55 + 56 * 0.45);
      } else {
        a = bgNeighbors >= 2 ? 210 : 245;
      }
    }

    out[dstC] = r; out[dstC + 1] = g; out[dstC + 2] = b;
    out[dstA] = a; out[dstA + 1] = a; out[dstA + 2] = a;
  }

  return out;
}

async function main() {
  await mkdir(OUT_DIR, { recursive: true });
  const files = (await readdir(SRC_DIR)).filter((f) => f.endsWith('.mp4'));
  const manifest = {};

  for (const item of VIDEO_MAP) {
    const srcFile = files.find((f) => f.includes(item.match));
    if (!srcFile) throw new Error(`Missing source file for ${item.id} (${item.match})`);

    const srcPath = join(SRC_DIR, srcFile);
    const outPath = join(OUT_DIR, `${item.id}.mp4`);
    const { width: srcW, height: srcH } = probeVideoSize(srcPath);

    let outW, outH;
    if (srcH >= srcW) {
      outH = MAX_DIM;
      outW = even((srcW / srcH) * MAX_DIM);
    } else {
      outW = MAX_DIM;
      outH = even((srcH / srcW) * MAX_DIM);
    }

    const rawRgb = execFileSync(
      ffmpegPath,
      [
        '-i', srcPath,
        '-t', '4.0',
        '-r', '24',
        '-vf', `scale=${outW}:${outH}:flags=lanczos`,
        '-f', 'rawvideo',
        '-pix_fmt', 'rgb24',
        'pipe:1'
      ],
      { maxBuffer: 80 * 1024 * 1024 }
    );

    const frameBytes = outW * outH * 3;
    const frameCount = Math.floor(rawRgb.length / frameBytes);
    const stackedChunks = [];
    for (let f = 0; f < frameCount; f++) {
      stackedChunks.push(buildStackedFrame(rawRgb, f * frameBytes, outW, outH, item));
    }
    const stackedAll = Buffer.concat(stackedChunks);

    const enc = spawnSync(
      ffmpegPath,
      [
        '-y',
        '-f', 'rawvideo',
        '-pix_fmt', 'rgb24',
        '-s', `${outW}x${outH * 2}`,
        '-r', '24',
        '-i', 'pipe:0',
        '-c:v', 'libx264',
        '-profile:v', 'main',
        '-pix_fmt', 'yuv420p',
        '-crf', '25',
        '-preset', 'medium',
        '-an',
        '-movflags', '+faststart',
        outPath
      ],
      { input: stackedAll, maxBuffer: 20 * 1024 * 1024 }
    );
    if (enc.status !== 0) {
      throw new Error(`ffmpeg encode failed for ${item.id}: ${enc.stderr?.toString()}`);
    }

    manifest[item.id] = {
      src: `./assets/videos/${item.id}.mp4`,
      width: outW,
      height: outH,
      poses: item.poses
    };
    console.log(`Built ${item.id}.mp4 (${frameCount} frames, ${outW}x${outH})`);
  }

  await writeFile(join(OUT_DIR, 'manifest.json'), JSON.stringify(manifest, null, 2));
  console.log(`Done! Rebuilt ${Object.keys(manifest).length} clean Stacked Alpha MP4 videos.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
