import { stat, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import gifenc from 'gifenc';

const { GIFEncoder, quantize, applyPalette } = gifenc;

const SRC_PATH = fileURLToPath(new URL('../public/assets/pose_sofa.webp', import.meta.url));
const OUT_PATH = fileURLToPath(new URL('../public/assets/qq-greet.gif', import.meta.url));

async function main() {
  const canvasW = 340;
  const canvasH = 400;
  const frameCount = 12;

  const baseImg = await sharp(SRC_PATH)
    .resize({ width: 240, height: 300, fit: 'inside', withoutEnlargement: true })
    .ensureAlpha()
    .png()
    .toBuffer();

  const meta = await sharp(baseImg).metadata();
  const gif = GIFEncoder();

  for (let i = 0; i < frameCount; i++) {
    const t = (i / frameCount) * Math.PI * 2;
    // 輕快彈跳 + 微幅歪頭
    const bounceY = Math.round(Math.abs(Math.sin(t)) * -20);
    const angle = Math.sin(t) * 4.5;
    const scaleY = 1 + Math.sin(t * 2) * 0.03;

    const transformed = await sharp(baseImg)
      .resize({
        width: meta.width,
        height: Math.max(1, Math.round(meta.height * scaleY)),
        fit: 'fill'
      })
      .rotate(angle, { background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .png()
      .toBuffer();

    const tMeta = await sharp(transformed).metadata();
    const left = Math.max(0, Math.round((canvasW - tMeta.width) / 2));
    const top = Math.max(0, Math.round(canvasH - tMeta.height - 24 + bounceY));

    const { data: rgba } = await sharp({
      create: {
        width: canvasW,
        height: canvasH,
        channels: 4,
        background: { r: 0, g: 0, b: 0, alpha: 0 }
      }
    })
      .composite([{ input: transformed, left, top }])
      .raw()
      .toBuffer({ resolveWithObject: true });

    const palette = quantize(rgba, 256, { format: 'rgba4444', oneBitAlpha: true });
    const index = applyPalette(rgba, palette, 'rgba4444');
    const transparentIndex = palette.findIndex((c) => c[3] === 0);

    gif.writeFrame(index, canvasW, canvasH, {
      palette,
      delay: 85,
      repeat: 0,
      dispose: 2,
      transparent: transparentIndex !== -1,
      transparentIndex: transparentIndex !== -1 ? transparentIndex : 0
    });
  }

  gif.finish();
  await writeFile(OUT_PATH, Buffer.from(gif.bytes()));

  const info = await stat(OUT_PATH);
  const outMeta = await sharp(OUT_PATH, { animated: true }).metadata();
  console.log(
    `Generated qq-greet.gif: ${(info.size / 1024).toFixed(1)} KB, ${outMeta.width}x${outMeta.pageHeight}, pages=${outMeta.pages}`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
