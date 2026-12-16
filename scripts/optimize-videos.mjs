import ffmpegPath from 'ffmpeg-static';
import { execFileSync } from 'node:child_process';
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
  { id: 'v11', match: '283d39eb', poses: ['ball'] },
  { id: 'v12', match: '01df197d', poses: ['greet', 'sofa'] },
  { id: 'v13', match: '7f08d7c7', poses: ['walk'] },
  { id: 'v14', match: '797684d8', poses: ['greet', 'sofa'] },
  { id: 'v15', match: '8d1cc4b2', poses: ['greet', 'sofa'] },
  { id: 'v16', match: '64678b58', poses: ['nest', 'sleepSide'], skipKey: true },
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

    // Stacked Alpha: 上半部為去背去白邊後的 RGB 畫面，下半部為灰階 Alpha 遮罩
    const filter = item.skipKey
      ? `[0:v]scale=${outW}:${outH}:flags=lanczos,format=yuv420p[color];color=c=white:s=${outW}x${outH},format=yuv420p[alpha];[color][alpha]vstack`
      : `[0:v]scale=${outW}:${outH}:flags=lanczos,format=rgba,colorkey=0xFFFFFF:0.045:0.04,split[rgb][a];[a]alphaextract,format=yuv420p[alpha];color=c=#8b684c:s=${outW}x${outH}[bg];[bg][rgb]overlay=format=auto,format=yuv420p[color];[color][alpha]vstack`;

    execFileSync(
      ffmpegPath,
      [
        '-y',
        '-i', srcPath,
        '-filter_complex', filter,
        '-t', '4.0',
        '-r', '24',
        '-c:v', 'libx264',
        '-profile:v', 'main',
        '-pix_fmt', 'yuv420p',
        '-crf', '27',
        '-preset', 'medium',
        '-an',
        '-movflags', '+faststart',
        outPath
      ],
      { stdio: 'pipe' }
    );

    manifest[item.id] = {
      src: `./assets/videos/${item.id}.mp4`,
      width: outW,
      height: outH,
      poses: item.poses
    };
    console.log(`Built ${item.id}.mp4 (${outW}x${outH} stacked -> ${outW}x${outH * 2})`);
  }

  await writeFile(join(OUT_DIR, 'manifest.json'), JSON.stringify(manifest, null, 2));
  console.log(`Done! Generated ${Object.keys(manifest).length} Stacked Alpha MP4 videos.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
