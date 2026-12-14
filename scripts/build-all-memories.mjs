import { mkdir, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import sharp from 'sharp';

const RAW_DIR = fileURLToPath(new URL('../raw-assets/', import.meta.url));
const REVIEW_DIR = fileURLToPath(new URL('../qq-cutouts-review/', import.meta.url));
const MEM_DIR = fileURLToPath(new URL('../public/assets/memory/', import.meta.url));

// 全部 26 張原始照片：裁切掉人物與手機介面，以 QQ 為中心
export const ALL_26_MEMORIES = [
  { out: 'mem_01.webp', src: 'IMG_5581.PNG', crop: { left: 100, top: 340, width: 620, height: 740 }, caption: '牽著繩出門散步的 QQ' },
  { out: 'mem_02.webp', src: 'IMG_5582.PNG', crop: { left: 0, top: 315, width: 828, height: 825 }, caption: '穿紅衣睡得好熟' },
  { out: 'mem_03.webp', src: 'IMG_5583.PNG', crop: { left: 0, top: 315, width: 828, height: 825 }, caption: '在毯子上側躺打瞌睡' },
  { out: 'mem_04.webp', src: '04_IMG_5584_smile.png', fromReview: true, caption: '笑得好開心的 QQ' },
  { out: 'mem_05.webp', src: '003154EE-5D7C-4A4A-80AF-3598C2F11D2C.jpeg', crop: { left: 145, top: 730, width: 410, height: 570 }, caption: '站在門口準備散步' },
  { out: 'mem_06.webp', src: '084D6755-ED81-4BA2-8EE5-E05478332AC3.jpeg', crop: { left: 55, top: 250, width: 400, height: 520 }, caption: '小時候的可愛模樣' },
  { out: 'mem_07.webp', src: '08C2546E-6D67-4855-9588-81730A7AD6FE.jpeg', crop: { left: 20, top: 20, width: 572, height: 572 }, caption: '在床上近距離看鏡頭' },
  { out: 'mem_08.webp', src: '1797F8B4-B41A-4F54-8468-B67A6DACF5C7.jpeg', crop: { left: 590, top: 930, width: 860, height: 860 }, caption: '毛茸茸的大眼睛近照' },
  { out: 'mem_09.webp', src: '1D18001F-E255-45D5-8B39-F3BFDC028356.jpeg', crop: { left: 25, top: 25, width: 660, height: 910 }, caption: '在藍色沙發上的四連拍' },
  { out: 'mem_10.webp', src: '30E85894-1E1D-4A13-A4D1-19018468C648.jpeg', crop: { left: 270, top: 25, width: 340, height: 270 }, caption: '把頭靠著休息' },
  { out: 'mem_11.webp', src: '3E75B0A3-22EA-4B27-B8BA-DDE19AF0B000.jpeg', crop: { left: 60, top: 0, width: 490, height: 520 }, caption: '戴著粉紅甜甜圈頭套' },
  { out: 'mem_12.webp', src: '4F18328C-466D-46FE-B803-50F4895813F8.jpeg', crop: { left: 420, top: 770, width: 540, height: 700 }, caption: '被抱起來的可愛樣子' },
  { out: 'mem_13.webp', src: '559E45C2-C2B0-4463-BF85-62DE7F6BF409.jpeg', crop: { left: 0, top: 305, width: 460, height: 485 }, caption: '出門兜風看鏡頭' },
  { out: 'mem_14.webp', src: '60ED6A03-AB9B-4614-9A62-315AD7F07FA6.jpeg', crop: { left: 500, top: 760, width: 420, height: 560 }, caption: '在沙發旁探頭張望' },
  { out: 'mem_15.webp', src: '6F1DDD69-D865-471B-B2E2-7B5098787717.jpeg', crop: { left: 36, top: 36, width: 728, height: 728 }, caption: '蓋著白被子在沙發上睡覺' },
  { out: 'mem_16.webp', src: '858A9C1C-FFCE-4FEE-B156-D6D8B5BB9051.jpeg', crop: null, caption: '穿紅衣服抬頭看著你' },
  { out: 'mem_17.webp', src: '8F6D6A6D-47AF-4E0C-BC36-1651E25CF755.jpeg', crop: { left: 0, top: 345, width: 650, height: 615 }, caption: '被摸摸時舒服地瞇起眼睛' },
  { out: 'mem_18.webp', src: '9883D47A-168D-45B4-A9B6-F341873F6B82.jpeg', crop: null, caption: '穿著可愛的小蜜蜂裝' },
  { out: 'mem_19.webp', src: '9ACD6E4A-F70A-46DC-A4FA-79918D339506.jpeg', crop: { left: 0, top: 430, width: 1180, height: 1520 }, caption: '咬著粉紅花朵小玩具' },
  { out: 'mem_20.webp', src: 'BF229423-FFB6-4875-87C5-B9EE22E38319.jpeg', crop: null, caption: '在毯子上舒服地趴著' },
  { out: 'mem_21.webp', src: 'C03CA376-6FC1-4F57-8E8B-E3B1030F0510.jpeg', crop: { left: 10, top: 80, width: 470, height: 850 }, caption: '繫著紅領巾趴在沙發上' },
  { out: 'mem_22.webp', src: 'CAD2B8F1-A0A7-4F3D-B2B4-AE4EB4EEF2FA.jpeg', crop: { left: 455, top: 380, width: 220, height: 250 }, caption: '戶外花圃上的小身影' },
  { out: 'mem_23.webp', src: 'CDB68389-1141-4DB7-AC94-BCCD30D03DDF.jpeg', crop: null, caption: '最喜歡叼著小足球' },
  { out: 'mem_24.webp', src: 'D171D2B6-3279-4B40-9F71-1DE167ED58A7.jpeg', crop: { left: 360, top: 260, width: 700, height: 980 }, caption: '戴著小蝴蝶結坐得直直的' },
  { out: 'mem_25.webp', src: 'EBAF570D-1FC9-4D1F-947F-3E9ABFA77556.jpeg', crop: { left: 260, top: 10, width: 375, height: 950 }, caption: '伸長前腳趴在沙發上' },
  { out: 'mem_26.webp', src: 'FD7CC202-C8B2-40D4-A508-57B954A38A76.jpeg', crop: { left: 325, top: 10, width: 305, height: 245 }, caption: '戴上紅色小領結' }
];

async function main() {
  await mkdir(MEM_DIR, { recursive: true });
  let totalBytes = 0;
  for (const item of ALL_26_MEMORIES) {
    const outPath = join(MEM_DIR, item.out);
    if (item.fromReview) {
      const cutout = await sharp(join(REVIEW_DIR, item.src))
        .resize({ width: 620, height: 620, fit: 'inside', withoutEnlargement: true })
        .png()
        .toBuffer();
      await sharp({
        create: { width: 720, height: 720, channels: 4, background: { r: 248, g: 239, b: 226, alpha: 255 } }
      })
        .composite([{ input: cutout, gravity: 'center' }])
        .webp({ quality: 82 })
        .toFile(outPath);
    } else {
      let p = sharp(join(RAW_DIR, item.src)).rotate();
      if (item.crop) p = p.extract(item.crop);
      if (item.blurTopRight) {
        const baseBuf = await p.png().toBuffer();
        const blurPatch = await sharp(baseBuf)
          .extract({ left: 170, top: 0, width: 290, height: 110 })
          .blur(22)
          .png()
          .toBuffer();
        p = sharp(baseBuf).composite([{ input: blurPatch, left: 170, top: 0 }]);
      }
      await p
        .resize({ width: 720, height: 720, fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 80 })
        .toFile(outPath);
    }
    const st = await stat(outPath);
    totalBytes += st.size;
  }
  console.log(`Generated all 26 memory WebPs! Total memory size: ${(totalBytes / 1024).toFixed(1)} KB`);
}

main().catch((e) => { console.error(e); process.exit(1); });
