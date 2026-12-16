export const POSE_TO_VIDEO_IDS = {
  greet: ['v01', 'v02', 'v04', 'v05', 'v08', 'v09', 'v12', 'v14', 'v15', 'v21', 'v25', 'v26'],
  feedChicken: ['v01', 'v26'],
  feedCan: ['v19', 'v07'],
  feedKibble: ['v17', 'v26'],
  drink: ['v17', 'v26'],
  pet: ['v07', 'v19', 'v03', 'v24'],
  belly: ['v20'],
  sofa: ['v02', 'v03', 'v04', 'v05', 'v06', 'v07', 'v08', 'v09', 'v10', 'v12', 'v14', 'v15', 'v18', 'v24', 'v25'],
  nest: ['v06', 'v10', 'v16', 'v18'],
  sleepSide: ['v28', 'v29', 'v16'],
  sleepCurl: ['v27', 'v29'],
  walk: ['v13', 'v17', 'v21', 'v22', 'v23'],
  ball: ['v11']
};

export const DEFAULT_POSES = {
  greet: ['./assets/pose_greet_2.webp', './assets/pose_sofa.webp'],
  sofa: ['./assets/pose_sofa.webp', './assets/pose_sofa_2.webp'],
  nest: ['./assets/pose_nest.webp'],
  pet: ['./assets/pose_pet.webp'],
  sleepSide: ['./assets/pose_sleep_side.webp'],
  sleepCurl: ['./assets/pose_sleep_curl.webp'],
  ball: ['./assets/pose_ball.webp'],
  walk: ['./assets/pose_walk.webp']
};

export const MEMORY_PHOTOS = [
  { src: './assets/memory/mem_01.webp', caption: '牽著繩出門散步的 QQ' },
  { src: './assets/memory/mem_02.webp', caption: '穿紅衣睡得好熟' },
  { src: './assets/memory/mem_03.webp', caption: '在毯子上側躺打瞌睡' },
  { src: './assets/memory/mem_04.webp', caption: '笑得好開心的 QQ' },
  { src: './assets/memory/mem_05.webp', caption: '站在門口準備散步' },
  { src: './assets/memory/mem_06.webp', caption: '小時候的可愛模樣' },
  { src: './assets/memory/mem_07.webp', caption: '在床上近距離看鏡頭' },
  { src: './assets/memory/mem_08.webp', caption: '毛茸茸的大眼睛近照' },
  { src: './assets/memory/mem_09.webp', caption: '在藍色沙發上的四連拍' },
  { src: './assets/memory/mem_10.webp', caption: '把頭靠著休息' },
  { src: './assets/memory/mem_11.webp', caption: '戴著粉紅甜甜圈頭套' },
  { src: './assets/memory/mem_12.webp', caption: '被抱起來的可愛樣子' },
  { src: './assets/memory/mem_13.webp', caption: '出門兜風看鏡頭' },
  { src: './assets/memory/mem_14.webp', caption: '在沙發旁探頭張望' },
  { src: './assets/memory/mem_15.webp', caption: '蓋著白被子在沙發上睡覺' },
  { src: './assets/memory/mem_16.webp', caption: '穿紅衣服抬頭看著你' },
  { src: './assets/memory/mem_17.webp', caption: '被摸摸時舒服地瞇起眼睛' },
  { src: './assets/memory/mem_18.webp', caption: '穿著可愛的小蜜蜂裝' },
  { src: './assets/memory/mem_19.webp', caption: '咬著粉紅花朵小玩具' },
  { src: './assets/memory/mem_20.webp', caption: '在毯子上舒服地趴著' },
  { src: './assets/memory/mem_21.webp', caption: '繫著紅領巾趴在沙發上' },
  { src: './assets/memory/mem_22.webp', caption: '戶外花圃上的小身影' },
  { src: './assets/memory/mem_23.webp', caption: '最喜歡叼著小足球' },
  { src: './assets/memory/mem_24.webp', caption: '戴著小蝴蝶結坐得直直的' },
  { src: './assets/memory/mem_25.webp', caption: '伸長前腳趴在沙發上' },
  { src: './assets/memory/mem_26.webp', caption: '戴上紅色小領結' }
];

export const SCENES = {
  living: {
    id: 'living',
    name: '客廳',
    bg: './assets/bg-living.webp',
    anchors: {
      center: { x: 52, y: 84, scale: 1.0 },
      sofa: { x: 22, y: 60, scale: 0.82 },
      nest: { x: 29, y: 78, scale: 0.85 },
      foodBowl: { x: 75, y: 71, scale: 0.74 },
      waterBowl: { x: 84, y: 71, scale: 0.74 }
    }
  },
  park: {
    id: 'park',
    name: '公園',
    bg: './assets/bg-park.webp?v=0.1.10',
    anchors: {
      center: { x: 50, y: 84, scale: 0.96 },
      walkLeft: { x: 25, y: 86, scale: 0.92 },
      walkRight: { x: 75, y: 83, scale: 0.9 },
      sniffGrass: { x: 38, y: 74, scale: 0.84 },
      ballTarget: { x: 76, y: 78, scale: 0.86 }
    }
  }
};
