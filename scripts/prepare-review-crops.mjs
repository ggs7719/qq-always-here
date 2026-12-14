import { mkdir, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import sharp from 'sharp';

const RAW_DIR = fileURLToPath(new URL('../raw-assets/', import.meta.url));
const STAGE_DIR = fileURLToPath(new URL('../raw-assets/review-cropped/', import.meta.url));

// 26 張原始照片（含拼貼切格）對應裁切設定，盡可能保留 QQ 全身與身上物件、裁除 IG UI 與背景人臉
export const REVIEW_SPECS = [
  { id: '01_IMG_5581_walk', src: 'IMG_5581.PNG', crop: { left: 180, top: 450, width: 480, height: 560 }, note: '牽繩戶外抬頭（完整身體＋紅藍衣＋牽繩）' },
  { id: '02_IMG_5582_sleep_paw', src: 'IMG_5582.PNG', crop: { left: 0, top: 315, width: 828, height: 825 }, note: '紅衣睡好熟特寫（局部）' },
  { id: '03_IMG_5583_sleep_side', src: 'IMG_5583.PNG', crop: { left: 0, top: 315, width: 828, height: 825 }, note: '側躺睡（完整全身＋紅格衣）' },
  { id: '04_IMG_5584_smile', src: 'IMG_5584.PNG', crop: { left: 260, top: 650, width: 520, height: 490 }, note: '開心笑臉（缺下半身，需補全）' },
  { id: '05_003154EE_leash', src: '003154EE-5D7C-4A4A-80AF-3598C2F11D2C.jpeg', crop: { left: 170, top: 760, width: 340, height: 540 }, note: '站立牽繩（完整全身＋牽繩）' },
  { id: '06_084D6755_puppy', src: '084D6755-ED81-4BA2-8EE5-E05478332AC3.jpeg', crop: { left: 55, top: 270, width: 390, height: 500 }, note: '幼犬坐姿（完整全身）' },
  { id: '07_08C2546E_closeup', src: '08C2546E-6D67-4855-9588-81730A7AD6FE.jpeg', crop: { left: 20, top: 20, width: 572, height: 572 }, note: '床上近照（缺下半身，需補全）' },
  { id: '08_1797F8B4_held', src: '1797F8B4-B41A-4F54-8468-B67A6DACF5C7.jpeg', crop: { left: 450, top: 920, width: 980, height: 1080 }, note: '懷抱照（含人手，需去手補全）' },
  { id: '09a_1D18001F_sofa_sit', src: '1D18001F-E255-45D5-8B39-F3BFDC028356.jpeg', crop: { left: 45, top: 45, width: 300, height: 430 }, note: '沙發坐姿（完整全身）' },
  { id: '09b_1D18001F_sofa_lie', src: '1D18001F-E255-45D5-8B39-F3BFDC028356.jpeg', crop: { left: 365, top: 45, width: 300, height: 430 }, note: '沙發伸長趴姿（完整全身）' },
  { id: '09c_1D18001F_sofa_stand', src: '1D18001F-E255-45D5-8B39-F3BFDC028356.jpeg', crop: { left: 45, top: 490, width: 300, height: 430 }, note: '沙發側面站姿（完整全身）' },
  { id: '09d_1D18001F_sofa_front', src: '1D18001F-E255-45D5-8B39-F3BFDC028356.jpeg', crop: { left: 365, top: 490, width: 300, height: 430 }, note: '沙發正面站姿（完整全身）' },
  { id: '10_30E85894_rest', src: '30E85894-1E1D-4A13-A4D1-19018468C648.jpeg', crop: { left: 290, top: 35, width: 310, height: 240 }, note: '頭靠著休息（僅頭部，需補全身）' },
  { id: '11_3E75B0A3_donut', src: '3E75B0A3-22EA-4B27-B8BA-DDE19AF0B000.jpeg', crop: { left: 40, top: 0, width: 530, height: 612 }, note: '甜甜圈頭套（含背後手臂，需去手補全）' },
  { id: '12_4F18328C_belly', src: '4F18328C-466D-46FE-B803-50F4895813F8.jpeg', crop: { left: 440, top: 780, width: 520, height: 920 }, note: '被抱著（胸口有人手，需去手補全）' },
  { id: '13_559E45C2_car', src: '559E45C2-C2B0-4463-BF85-62DE7F6BF409.jpeg', crop: { left: 0, top: 210, width: 470, height: 590 }, note: '車上近照（有貼紙與缺下半身）' },
  { id: '14_60ED6A03_table', src: '60ED6A03-AB9B-4614-9A62-315AD7F07FA6.jpeg', crop: { left: 500, top: 750, width: 440, height: 680 }, note: '沙發旁探頭（被手臂遮擋，需補全）' },
  { id: '15_6F1DDD69_blanket_sleep', src: '6F1DDD69-D865-471B-B2E2-7B5098787717.jpeg', crop: { left: 36, top: 36, width: 728, height: 728 }, note: '蓋白被子睡（完整含被子）' },
  { id: '16_858A9C1C_red_stand', src: '858A9C1C-FFCE-4FEE-B156-D6D8B5BB9051.jpeg', crop: null, note: '紅衣站立抬頭（完整全身）' },
  { id: '17_8F6D6A6D_pet_squint', src: '8F6D6A6D-47AF-4E0C-BC36-1651E25CF755.jpeg', crop: { left: 0, top: 345, width: 645, height: 615 }, note: '被摸瞇眼睛（含人手，需去手補全）' },
  { id: '18_9883D47A_bee', src: '9883D47A-168D-45B4-A9B6-F341873F6B82.jpeg', crop: null, note: '小蜜蜂裝（底部有貼紙字，需去字補腳）' },
  { id: '19_9ACD6E4A_toy', src: '9ACD6E4A-F70A-46DC-A4FA-79918D339506.jpeg', crop: { left: 0, top: 240, width: 1200, height: 1750 }, note: '咬粉紅花玩具（完整含玩具）' },
  { id: '20_BF229423_blanket_rest', src: 'BF229423-FFB6-4875-87C5-B9EE22E38319.jpeg', crop: { left: 60, top: 120, width: 560, height: 500 }, note: '毯子趴著休息（完整）' },
  { id: '21_C03CA376_bandana', src: 'C03CA376-6FC1-4F57-8E8B-E3B1030F0510.jpeg', crop: { left: 10, top: 80, width: 470, height: 850 }, note: '紅領巾趴沙發（完整全身）' },
  { id: '22_CAD2B8F1_outdoor', src: 'CAD2B8F1-A0A7-4F3D-B2B4-AE4EB4EEF2FA.jpeg', crop: { left: 465, top: 390, width: 190, height: 225 }, note: '戶外花圃站立（完整全身＋牽繩）' },
  { id: '23_CDB68389_ball', src: 'CDB68389-1141-4DB7-AC94-BCCD30D03DDF.jpeg', crop: null, note: '嘴叼足球（完整全身＋足球）' },
  { id: '24_D171D2B6_sit_floor', src: 'D171D2B6-3279-4B40-9F71-1DE167ED58A7.jpeg', crop: { left: 380, top: 290, width: 660, height: 940 }, note: '坐地板看鏡頭（完整全身＋蝴蝶結）' },
  { id: '25_EBAF570D_stretch', src: 'EBAF570D-1FC9-4D1F-947F-3E9ABFA77556.jpeg', crop: { left: 260, top: 10, width: 375, height: 950 }, note: '沙發伸長趴姿（完整全身）' },
  { id: '26a_FD7CC202_bowtie_sit', src: 'FD7CC202-C8B2-40D4-A508-57B954A38A76.jpeg', crop: { left: 325, top: 10, width: 305, height: 245 }, note: '紅領結坐姿（右上格）' },
  { id: '26b_FD7CC202_bowtie_salon', src: 'FD7CC202-C8B2-40D4-A508-57B954A38A76.jpeg', crop: { left: 325, top: 265, width: 295, height: 285 }, note: '紅領結坐姿（右下格，底部有貼紙）' }
];

async function main() {
  await mkdir(STAGE_DIR, { recursive: true });
  for (const spec of REVIEW_SPECS) {
    let p = sharp(join(RAW_DIR, spec.src)).rotate();
    if (spec.crop) p = p.extract(spec.crop);
    await p
      .resize({ width: 720, height: 720, fit: 'inside', withoutEnlargement: true })
      .png()
      .toFile(join(STAGE_DIR, `${spec.id}.png`));
  }
  console.log(`Prepared ${REVIEW_SPECS.length} cropped images for background removal.`);
}

main().catch((e) => { console.error(e); process.exit(1); });
