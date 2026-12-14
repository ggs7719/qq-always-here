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
  { src: './assets/memory/mem_01_greet.webp', caption: '穿紅衣服抬頭看人的 QQ' },
  { src: './assets/memory/mem_02_ball.webp', caption: '最喜歡叼著小足球' },
  { src: './assets/memory/mem_03_blanket.webp', caption: '在毯子上舒服地趴著' },
  { src: './assets/memory/mem_04_sleep.webp', caption: '蓋著被子在沙發上睡覺' },
  { src: './assets/memory/mem_05_bee.webp', caption: '可愛的小蜜蜂裝' },
  { src: './assets/memory/mem_06_donut.webp', caption: '戴著甜甜圈頭套' },
  { src: './assets/memory/mem_07_nap.webp', caption: '在毯子上側躺打瞌睡' },
  { src: './assets/memory/mem_08_walk.webp', caption: '牽著繩出門散步' }
];

export const SCENES = {
  living: {
    id: 'living',
    name: '客廳',
    bg: './assets/bg-living.webp',
    anchors: {
      center: { x: 50, y: 72, scale: 1 },
      sofa: { x: 22, y: 55, scale: 0.88 },
      nest: { x: 29, y: 74, scale: 0.9 },
      foodBowl: { x: 70, y: 70, scale: 0.82 },
      waterBowl: { x: 79, y: 70, scale: 0.82 }
    }
  },
  park: {
    id: 'park',
    name: '公園',
    bg: './assets/bg-park.webp',
    anchors: {
      center: { x: 50, y: 74, scale: 1 },
      walkLeft: { x: 26, y: 75, scale: 0.92 },
      walkRight: { x: 74, y: 73, scale: 0.92 },
      sniffGrass: { x: 38, y: 65, scale: 0.88 },
      ballTarget: { x: 76, y: 69, scale: 0.9 }
    }
  }
};
