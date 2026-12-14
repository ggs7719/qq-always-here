import { mkdir, writeFile, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import sharp from 'sharp';
import gifenc from 'gifenc';

const { GIFEncoder, quantize, applyPalette } = gifenc;

const SRC_PATH = fileURLToPath(new URL('../qq-cutouts-review/17_8F6D6A6D_pet_squint.png', import.meta.url));
const RIG_DIR = fileURLToPath(new URL('../public/assets/rig/', import.meta.url));
const PREVIEW_GIF = fileURLToPath(new URL('../qq-cutouts-review/rig-preview.gif', import.meta.url));

/**
 * 將單張透明 PNG 依指定矩形與柔邊遮罩切出獨立骨架部位
 */
async function slicePart(srcBuf, srcW, srcH, box, outPath, featherPx = 10) {
  const { left, top, width, height } = box;
  const cropped = await sharp(srcBuf)
    .extract({ left, top, width, height })
    .ensureAlpha()
    .png()
    .toBuffer();

  // Create soft radial/edge feather mask so overlapping joints blend seamlessly
  const svgMask = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
    <defs>
      <filter id="f" x="-20%" y="-20%" width="140%" height="140%">
        <feGaussianBlur stdDeviation="${featherPx}"/>
      </filter>
    </defs>
    <rect x="${featherPx}" y="${featherPx}" width="${Math.max(1, width - featherPx * 2)}" height="${Math.max(1, height - featherPx * 2)}" rx="${featherPx * 2}" fill="#fff" filter="url(#f)"/>
  </svg>`;

  const maskBuf = await sharp(Buffer.from(svgMask)).png().toBuffer();

  await sharp(cropped)
    .composite([{ input: maskBuf, blend: 'dest-in' }])
    .webp({ quality: 90, alphaQuality: 95 })
    .toFile(outPath);
}

async function main() {
  await mkdir(RIG_DIR, { recursive: true });
  const srcMeta = await sharp(SRC_PATH).metadata();
  const W = srcMeta.width;   // 864
  const H = srcMeta.height;  // 1152
  const srcBuf = await sharp(SRC_PATH).ensureAlpha().png().toBuffer();

  // 部位定義（基於 864x1152）
  const parts = [
    {
      id: 'tail',
      file: 'rig-tail.webp',
      box: { left: 130, top: 685, width: 170, height: 165 },
      origin: '92% 72%',
      zIndex: 1,
      feather: 8
    },
    {
      id: 'torso',
      file: 'rig-torso.webp',
      box: { left: 245, top: 380, width: 410, height: 700 },
      origin: '50% 95%',
      zIndex: 2,
      feather: 10
    },
    {
      id: 'earL',
      file: 'rig-ear-l.webp',
      box: { left: 195, top: 185, width: 170, height: 225 },
      origin: '82% 22%',
      zIndex: 3,
      feather: 10
    },
    {
      id: 'earR',
      file: 'rig-ear-r.webp',
      box: { left: 535, top: 180, width: 165, height: 220 },
      origin: '18% 22%',
      zIndex: 3,
      feather: 10
    },
    {
      id: 'head',
      file: 'rig-head.webp',
      box: { left: 285, top: 95, width: 320, height: 345 },
      origin: '50% 85%',
      zIndex: 4,
      feather: 12
    }
  ];

  const config = {
    width: W,
    height: H,
    parts: parts.map((p) => ({
      id: p.id,
      src: `./assets/rig/${p.file}`,
      leftPct: Number(((p.box.left / W) * 100).toFixed(2)),
      topPct: Number(((p.box.top / H) * 100).toFixed(2)),
      widthPct: Number(((p.box.width / W) * 100).toFixed(2)),
      heightPct: Number(((p.box.height / H) * 100).toFixed(2)),
      origin: p.origin,
      zIndex: p.zIndex
    }))
  };

  for (const p of parts) {
    await slicePart(srcBuf, W, H, p.box, join(RIG_DIR, p.file), p.feather);
  }
  await writeFile(join(RIG_DIR, 'rig-config.json'), JSON.stringify(config, null, 2));
  console.log('Built 2D rig parts & rig-config.json');

  // 同時輸出 16 格 2D 骨架動態預覽 GIF 至 qq-cutouts-review/rig-preview.gif
  const scale = 0.36;
  const cw = Math.round(W * scale);
  const ch = Math.round(H * scale);
  const frameCount = 16;
  const gif = GIFEncoder();

  const partPngs = {};
  for (const p of parts) {
    partPngs[p.id] = await sharp(join(RIG_DIR, p.file))
      .resize(Math.round(p.box.width * scale), Math.round(p.box.height * scale))
      .png()
      .toBuffer();
  }

  for (let i = 0; i < frameCount; i++) {
    const t = (i / frameCount) * Math.PI * 2;
    const tailAngle = Math.sin(t * 2) * 16;
    const headAngle = Math.sin(t) * 4;
    const earL = Math.sin(t - 0.5) * 6;
    const earR = -Math.sin(t - 0.5) * 6;
    const bobY = Math.round(Math.sin(t * 2) * 3);

    const composites = [];
    for (const p of parts) {
      let ang = 0;
      let dy = bobY;
      if (p.id === 'tail') ang = tailAngle;
      if (p.id === 'head') ang = headAngle;
      if (p.id === 'earL') ang = earL;
      if (p.id === 'earR') ang = earR;
      if (p.id === 'torso') dy = Math.round(bobY * 0.4);

      const rotated = await sharp(partPngs[p.id])
        .rotate(ang, { background: { r: 0, g: 0, b: 0, alpha: 0 } })
        .png()
        .toBuffer();
      const rm = await sharp(rotated).metadata();
      const cx = Math.round((p.box.left + p.box.width / 2) * scale);
      const cy = Math.round((p.box.top + p.box.height / 2) * scale) + dy;
      composites.push({
        input: rotated,
        left: Math.max(0, Math.round(cx - rm.width / 2)),
        top: Math.max(0, Math.round(cy - rm.height / 2))
      });
    }

    const { data: rgba } = await sharp({
      create: { width: cw, height: ch, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } }
    })
      .composite(composites)
      .raw()
      .toBuffer({ resolveWithObject: true });

    const palette = quantize(rgba, 256, { format: 'rgba4444', oneBitAlpha: true });
    const index = applyPalette(rgba, palette, 'rgba4444');
    const transparentIndex = palette.findIndex((c) => c[3] === 0);

    gif.writeFrame(index, cw, ch, {
      palette,
      delay: 75,
      repeat: 0,
      dispose: 2,
      transparent: transparentIndex !== -1,
      transparentIndex: transparentIndex !== -1 ? transparentIndex : 0
    });
  }

  gif.finish();
  await writeFile(PREVIEW_GIF, Buffer.from(gif.bytes()));
  const st = await stat(PREVIEW_GIF);
  console.log(`Generated rig-preview.gif: ${(st.size / 1024).toFixed(1)} KB`);
}

main().catch((e) => { console.error(e); process.exit(1); });
