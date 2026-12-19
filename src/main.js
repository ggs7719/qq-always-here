import './style.css';
import { getTimeState } from './time.js';
import { soundManager } from './audio.js';
import { DEFAULT_POSES, MEMORY_PHOTOS, POSE_TO_VIDEO_IDS, SCENES } from './scenes.js';
import { VideoManager } from './video-manager.js';
import { StackedVideoPlayer } from './stacked-video-player.js';
import {
  loadCustomPet,
  saveCustomPet,
  clearCustomPet,
  processUploadedImageInBrowser
} from './pet-custom.js';
import {
  pickRandom,
  getPetDisplayName,
  createLivingActions,
  createParkActions
} from './interactions.js';
import {
  loadAllRigManifest,
  loadRigById,
  POSE_TO_RIG_IDS,
  renderPhotoRig,
  setRigAnimation
} from './rig.js';

const stageEl = document.getElementById('stage');
const sceneBgEl = document.getElementById('scene-bg');
const petActorEl = document.getElementById('pet-actor');
const petImgEl = document.getElementById('pet-img');
const petRigEl = document.getElementById('pet-rig');
const petCanvasEl = document.getElementById('pet-canvas');
const versionBadgeEl = document.getElementById('version-badge');
const speechEl = document.getElementById('speech-bubble');
const actionBarEl = document.getElementById('action-bar');
const subMenuEl = document.getElementById('sub-menu');
const sleepChoicesEl = document.getElementById('sleep-choices');
const zzzEl = document.getElementById('zzz-indicator');
const heartsLayerEl = document.getElementById('hearts-layer');
const toyBallEl = document.getElementById('toy-ball');
const waterRippleEl = document.getElementById('water-ripple');
const otherDogEl = document.getElementById('other-dog');
const timeBadgeEl = document.getElementById('time-badge');
const gameTitleEl = document.getElementById('game-title');

const muteBtn = document.getElementById('mute-btn');
const muteIcon = document.getElementById('mute-icon');
const muteLabel = document.getElementById('mute-label');
const fullscreenBtn = document.getElementById('fullscreen-btn');
const fullscreenIcon = document.getElementById('fullscreen-icon');
const fullscreenLabel = document.getElementById('fullscreen-label');
const feedbackBtn = document.getElementById('feedback-btn');
const feedbackModal = document.getElementById('feedback-modal');
const closeFeedbackBtn = document.getElementById('close-feedback-btn');
const timeMenuBtn = document.getElementById('time-menu-btn');
const timeDrawer = document.getElementById('time-drawer');
const portraitGuard = document.getElementById('portrait-guard');
const dismissPortraitBtn = document.getElementById('dismiss-portrait-btn');

const memoryModal = document.getElementById('memory-modal');
const memoryGrid = document.getElementById('memory-grid');
const closeMemoryBtn = document.getElementById('close-memory-btn');
const lightbox = document.getElementById('lightbox');
const lightboxImg = document.getElementById('lightbox-img');
const lightboxCaption = document.getElementById('lightbox-caption');
const closeLightboxBtn = document.getElementById('close-lightbox-btn');

const customNameInput = document.getElementById('custom-name-input');
const customPhotoInput = document.getElementById('custom-photo-input');
const saveCustomBtn = document.getElementById('save-custom-btn');
const resetQqBtn = document.getElementById('reset-qq-btn');
const customStatus = document.getElementById('custom-status');

let currentScene = 'living';
let timeOverride = 'auto';
let machineState = 'awake'; // awake | nap | night | interacting
let customPet = loadCustomPet();
let companionTimer = null;
let rigReady = false;
let videoReady = false;
const videoManager = new VideoManager();
const videoPlayer = petCanvasEl ? new StackedVideoPlayer(petCanvasEl) : null;

function petName() {
  return getPetDisplayName(customPet);
}

async function setPose(poseKey, animClass = 'anim-breathe', rigMode = 'idle') {
  const videoCandidates = POSE_TO_VIDEO_IDS[poseKey];
  const canUseVideo = videoReady && videoPlayer && !customPet?.imageDataUrl && videoCandidates?.length > 0;

  if (canUseVideo) {
    const chosenId = videoManager.pickReadyId(videoCandidates);
    const meta = videoManager.getMeta(chosenId);
    const url = videoManager.getCachedUrl(chosenId) || (await videoManager.loadVideo(chosenId));
    if (url && meta) {
      petImgEl.classList.add('hidden');
      petRigEl.classList.add('hidden');
      petCanvasEl.classList.remove('hidden');
      petActorEl.classList.remove('custom-sticker');
      await videoPlayer.play(url, meta.width, meta.height);
      petActorEl.classList.remove('anim-breathe', 'anim-greet', 'anim-eat', 'anim-chase');
      if (animClass) {
        void petActorEl.offsetWidth;
        petActorEl.classList.add(animClass);
      }
      return;
    }
  }

  petCanvasEl?.classList.add('hidden');
  const rigCandidates = POSE_TO_RIG_IDS[poseKey];
  const canUseRig = rigReady && !customPet?.imageDataUrl && rigCandidates?.length > 0;

  if (canUseRig) {
    const chosenId = pickRandom(rigCandidates);
    const cfg = await loadRigById(chosenId);
    if (cfg) {
      petImgEl.classList.add('hidden');
      petRigEl.classList.remove('hidden');
      renderPhotoRig(petRigEl, cfg);
      setRigAnimation(petRigEl, rigMode);
      petActorEl.classList.remove('custom-sticker');
    }
  } else {
    petRigEl.classList.add('hidden');
    petImgEl.classList.remove('hidden');
    if (customPet?.imageDataUrl) {
      petImgEl.src = customPet.imageDataUrl;
      petActorEl.classList.add('custom-sticker');
    } else {
      const list = DEFAULT_POSES[poseKey] || DEFAULT_POSES.greet;
      petImgEl.src = pickRandom(list);
      petActorEl.classList.remove('custom-sticker');
    }
  }
  petActorEl.classList.remove('anim-breathe', 'anim-greet', 'anim-eat', 'anim-chase');
  if (animClass) {
    void petActorEl.offsetWidth;
    petActorEl.classList.add(animClass);
  }
}

function movePetTo(anchorName) {
  const anchor = SCENES[currentScene].anchors[anchorName] || SCENES[currentScene].anchors.center;
  petActorEl.style.left = `${anchor.x}%`;
  petActorEl.style.top = `${anchor.y}%`;
  petActorEl.style.transform = `translate(-50%, -88%) scale(${anchor.scale})`;
}

function setSpeech(text) {
  speechEl.textContent = text;
}

function hideSubMenu() {
  subMenuEl.classList.add('hidden');
  subMenuEl.innerHTML = '';
}

function showSubMenu(items) {
  subMenuEl.innerHTML = '';
  for (const item of items) {
    const btn = document.createElement('button');
    btn.className = 'choice-btn';
    btn.type = 'button';
    btn.textContent = item.label;
    btn.addEventListener('click', () => {
      soundManager.unlock();
      soundManager.playSoftTone(560, 0.07);
      hideSubMenu();
      item.onClick();
    });
    subMenuEl.appendChild(btn);
  }
  subMenuEl.classList.remove('hidden');
}

function spawnParticles(emoji, count = 5) {
  for (let i = 0; i < count; i++) {
    const h = document.createElement('span');
    h.className = 'heart-particle';
    h.textContent = emoji;
    h.style.left = `${22 + Math.random() * 56}%`;
    h.style.top = `${15 + Math.random() * 35}%`;
    h.style.animationDelay = `${i * 0.12}s`;
    heartsLayerEl.appendChild(h);
    setTimeout(() => h.remove(), 1600);
  }
}

function spawnHearts(count = 5) {
  spawnParticles('💛', count);
}

function clearTimersAndEffects() {
  if (companionTimer) {
    clearInterval(companionTimer);
    companionTimer = null;
  }
  waterRippleEl.classList.add('hidden');
  toyBallEl.classList.add('hidden');
  otherDogEl.classList.add('hidden');
}

function renderActionBar() {
  const actions =
    currentScene === 'living'
      ? createLivingActions(interactionCtx)
      : createParkActions(interactionCtx);

  actionBarEl.innerHTML = '';
  for (const act of actions) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `action-btn${act.primary ? ' primary' : ''}`;
    btn.textContent = act.label;
    btn.addEventListener('click', () => {
      soundManager.unlock();
      soundManager.playSoftTone(480, 0.06);
      act.onClick();
    });
    actionBarEl.appendChild(btn);
  }
}

function applyTimeAndGreeting(isInitial = false) {
  const tState = getTimeState(new Date(), timeOverride);
  stageEl.classList.remove('lighting-day', 'lighting-nap', 'lighting-night');
  stageEl.classList.add(`lighting-${tState.lighting}`);
  timeBadgeEl.textContent = tState.label;

  clearTimersAndEffects();
  hideSubMenu();

  if (tState.period === 'nap' || tState.period === 'night') {
    machineState = tState.period;
    const isNest = Math.random() > 0.45;
    movePetTo(isNest ? 'nest' : 'sofa');
    setPose(Math.random() > 0.5 ? 'sleepSide' : 'sleepCurl', 'anim-breathe');
    zzzEl.classList.remove('hidden');
    sleepChoicesEl.classList.remove('hidden');
    setSpeech(
      tState.period === 'nap'
        ? `${petName()} 正在睡午覺，呼吸輕輕的。`
        : `夜深了，${petName()} 已經窩好準備睡覺。`
    );
  } else {
    machineState = 'awake';
    zzzEl.classList.add('hidden');
    sleepChoicesEl.classList.add('hidden');
    movePetTo('center');
    setPose('greet', 'anim-greet', 'happy');
    setSpeech(`汪！${petName()} 跑過來迎接你，親切地叫。`);
    if (!isInitial) {
      soundManager.playBark(0);
    }
  }
}

const interactionCtx = {
  showSubMenu,
  doFeed(foodName) {
    clearTimersAndEffects();
    zzzEl.classList.add('hidden');
    sleepChoicesEl.classList.add('hidden');
    machineState = 'interacting';
    movePetTo('foodBowl');

    const eatBarks = Math.random() > 0.45 ? 2 : 1;
    if (foodName === '雞肉') {
      // 雞肉：開心進食 + 高亢輕叫 1~2 聲 + 金色星星與雞肉特效（單一動作不快速切換）
      setPose('feedChicken', 'anim-eat', 'happy');
      soundManager.playEatBark(eatBarks);
      spawnParticles('🍗', 4);
      setTimeout(() => spawnParticles('✨', 4), 250);
      setSpeech(`${petName()} 聞到香噴噴的雞肉，眼睛亮晶晶地大口吃起來！`);
    } else if (foodName === '罐頭') {
      // 罐頭：瞇眼享受 + 高亢輕叫 1~2 聲 + 愛心與罐頭特效
      setPose('feedCan', 'anim-eat', 'happy');
      soundManager.playEatBark(eatBarks);
      spawnParticles('🥫', 3);
      setTimeout(() => spawnParticles('💛', 5), 220);
      setSpeech(`${petName()} 吃著香濃的罐頭，開心到連耳朵都在跟著晃動！`);
    } else {
      // 飼料：咔滋咔滋低頭進食 + 高亢輕叫 1~2 聲 + 飽足搖尾巴
      setPose('feedKibble', 'anim-eat', 'idle');
      soundManager.playEatBark(eatBarks);
      spawnParticles('🥣', 3);
      setTimeout(() => spawnParticles('✨', 3), 300);
      setSpeech(`${petName()} 咔滋咔滋地把飼料吃得乾乾淨淨，滿足地搖搖尾巴。`);
    }
  },
  doDrink() {
    clearTimersAndEffects();
    zzzEl.classList.add('hidden');
    sleepChoicesEl.classList.add('hidden');
    machineState = 'interacting';
    movePetTo('waterBowl');
    setPose('drink', 'anim-eat');
    waterRippleEl.classList.remove('hidden');
    setSpeech(`${petName()} 在鋼琴下的水碗邊喝水，水面泛起小小的波紋。`);
  },
  doPet(part = 'head') {
    clearTimersAndEffects();
    zzzEl.classList.add('hidden');
    sleepChoicesEl.classList.add('hidden');
    machineState = 'interacting';
    setPose(part === 'belly' ? 'belly' : 'pet', 'anim-breathe', 'happy');
    spawnHearts(5);
    setSpeech(
      part === 'belly'
        ? `你輕輕摸了摸 ${petName()} 的肚子，牠舒服地瞇起眼睛。`
        : `你輕輕摸了摸 ${petName()} 的頭，牠開心地瞇起眼睛。`
    );
  },
  doAccompany() {
    clearTimersAndEffects();
    zzzEl.classList.add('hidden');
    sleepChoicesEl.classList.add('hidden');
    machineState = 'awake';
    let onSofa = true;
    const rotateSpot = () => {
      if (onSofa) {
        movePetTo('sofa');
        setPose('sofa', 'anim-breathe');
        setSpeech(`${petName()} 安靜地待在沙發上陪著你，什麼都不做也很好。`);
      } else {
        movePetTo('nest');
        setPose('nest', 'anim-breathe');
        setSpeech(`${petName()} 回到牠的小窩趴著休息，偶爾抬頭看看你。`);
      }
      onSofa = !onSofa;
    };
    rotateSpot();
    companionTimer = setInterval(rotateSpot, 7500);
  },
  goToScene(sceneId) {
    clearTimersAndEffects();
    hideSubMenu();
    zzzEl.classList.add('hidden');
    sleepChoicesEl.classList.add('hidden');
    currentScene = sceneId;
    soundManager.setBgmScene(sceneId);
    sceneBgEl.src = SCENES[sceneId].bg;
    sceneBgEl.alt = `${SCENES[sceneId].name}背景`;
    renderActionBar();

    if (sceneId === 'park') {
      if (videoReady) {
        videoManager.enqueueBackground([
          ...POSE_TO_VIDEO_IDS.walk,
          ...POSE_TO_VIDEO_IDS.ball
        ]);
      }
      movePetTo('center');
      setPose('walk', 'anim-greet');
      setSpeech(`來到公園了，${petName()} 在微風裡開心地張望。`);
    } else {
      applyTimeAndGreeting(false);
    }
  },
  doWalk() {
    clearTimersAndEffects();
    const goSniff = Math.random() > 0.45;
    if (goSniff) {
      movePetTo('sniffGrass');
      setPose('walk', 'anim-eat');
      setSpeech(`${petName()} 沿著草地慢慢走，停下來聞聞味道、找了幾根嫩草。`);
    } else {
      movePetTo('walkLeft');
      setPose('walk', 'anim-breathe');
      setTimeout(() => movePetTo('walkRight'), 900);
      setSpeech(`${petName()} 沿著公園步道散步，腳步輕快。`);
    }

    // 隨機遇見其他小狗（不搶戲的插畫剪影）
    if (Math.random() > 0.45) {
      otherDogEl.classList.remove('hidden');
      const barks = Math.random() > 0.5;
      setTimeout(() => {
        if (barks) {
          soundManager.playBark(1);
          setSpeech(`前面遇見別隻小狗，${petName()} 汪汪叫了幾聲打招呼。`);
        } else {
          movePetTo('center');
          setSpeech(`前面遇見別隻小狗，${petName()} 往你的方向退了幾步躲在你身邊。`);
        }
      }, 950);
    }
  },
  doPlayBall() {
    clearTimersAndEffects();
    toyBallEl.style.left = '52%';
    toyBallEl.style.top = '74%';
    toyBallEl.classList.remove('hidden');

    setTimeout(() => {
      toyBallEl.style.left = '76%';
      toyBallEl.style.top = '69%';
      movePetTo('ballTarget');
      setPose('ball', 'anim-greet');
    }, 80);

    const bringsBack = Math.random() > 0.5;
    setTimeout(() => {
      if (bringsBack) {
        toyBallEl.classList.add('hidden');
        movePetTo('center');
        setPose('ball', 'anim-breathe');
        setSpeech(`${petName()} 追到球後，乖乖地把球叼回來放在你面前。`);
      } else {
        toyBallEl.classList.add('hidden');
        movePetTo('center');
        setPose('ball', 'anim-chase');
        setSpeech(`${petName()} 叼著球不放，開心地左右跑給你追！`);
      }
    }, 1050);
  },
  openMemory() {
    renderMemoryGrid();
    memoryModal.classList.remove('hidden');
  }
};

function renderMemoryGrid() {
  memoryGrid.innerHTML = '';
  for (const item of MEMORY_PHOTOS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'memory-item';
    btn.innerHTML = `<img src="${item.src}" alt="${item.caption}" loading="lazy" />`;
    btn.addEventListener('click', () => {
      lightboxImg.src = item.src;
      lightboxCaption.textContent = item.caption;
      lightbox.classList.remove('hidden');
    });
    memoryGrid.appendChild(btn);
  }
}

// 滑鼠點擊或觸控拖曳移動 QQ（輕點仍維持撫摸互動）
let dragState = null;

petActorEl.addEventListener('pointerdown', (e) => {
  soundManager.unlock();
  const rect = stageEl.getBoundingClientRect();
  const curLeftPct = parseFloat(petActorEl.style.left) || 52;
  const curTopPct = parseFloat(petActorEl.style.top) || 84;
  dragState = {
    pointerId: e.pointerId,
    startX: e.clientX,
    startY: e.clientY,
    startLeftPct: curLeftPct,
    startTopPct: curTopPct,
    stageW: rect.width,
    stageH: rect.height,
    moved: false
  };
  petActorEl.setPointerCapture?.(e.pointerId);
});

petActorEl.addEventListener('pointermove', (e) => {
  if (!dragState || e.pointerId !== dragState.pointerId) return;
  const dx = e.clientX - dragState.startX;
  const dy = e.clientY - dragState.startY;
  if (!dragState.moved && Math.hypot(dx, dy) < 8) return;

  if (!dragState.moved) {
    dragState.moved = true;
    petActorEl.classList.add('dragging');
  }
  const nextLeft = Math.min(92, Math.max(8, dragState.startLeftPct + (dx / dragState.stageW) * 100));
  const nextTop = Math.min(95, Math.max(26, dragState.startTopPct + (dy / dragState.stageH) * 100));
  petActorEl.style.left = `${nextLeft.toFixed(2)}%`;
  petActorEl.style.top = `${nextTop.toFixed(2)}%`;
});

function finishDrag(e) {
  if (!dragState || e.pointerId !== dragState.pointerId) return;
  const wasMoved = dragState.moved;
  dragState = null;
  petActorEl.classList.remove('dragging');
  if (wasMoved) {
    setSpeech(`${petName()} 跟著你移到了喜歡的位置。`);
    return;
  }
  if (machineState === 'nap' || machineState === 'night') {
    spawnHearts(3);
    setSpeech(`你輕輕摸了摸熟睡中的 ${petName()}。`);
    return;
  }
  interactionCtx.doPet('head');
}

petActorEl.addEventListener('pointerup', finishDrag);
petActorEl.addEventListener('pointercancel', finishDrag);

sleepChoicesEl.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-sleep-action]');
  if (!btn) return;
  soundManager.unlock();
  const act = btn.dataset.sleepAction;
  if (act === 'watch') {
    setSpeech(`你就這樣安靜地待在旁邊，看著 ${petName()} 熟睡的樣子。`);
  } else if (act === 'pet') {
    spawnHearts(4);
    setSpeech(`你放輕動作摸摸 ${petName()}，牠沒有醒，只是安心地繼續睡。`);
  } else if (act === 'wake') {
    zzzEl.classList.add('hidden');
    sleepChoicesEl.classList.add('hidden');
    machineState = 'awake';
    movePetTo('center');
    setPose('greet', 'anim-greet');
    soundManager.playBark(0);
    setSpeech(`${petName()} 伸了個懶腰醒來，跑過來迎接你。`);
  }
});

document.querySelectorAll('[data-time-mode]').forEach((btn) => {
  btn.addEventListener('click', () => {
    soundManager.unlock();
    document.querySelectorAll('[data-time-mode]').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    timeOverride = btn.dataset.timeMode;
    if (currentScene !== 'living') {
      interactionCtx.goToScene('living');
    } else {
      applyTimeAndGreeting(false);
    }
  });
});

muteBtn.addEventListener('click', () => {
  soundManager.unlock();
  const nextMuted = !soundManager.isMuted();
  soundManager.setMuted(nextMuted);
  muteBtn.setAttribute('aria-pressed', String(nextMuted));
  muteIcon.textContent = nextMuted ? '🔇' : '🔊';
  muteLabel.textContent = nextMuted ? '已靜音' : '聲音開啟';
});

function syncFullscreenUi() {
  const isNativeFs = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
  const isImmersive = document.body.classList.contains('immersive-fs');
  const isFs = isNativeFs || isImmersive;
  fullscreenBtn.setAttribute('aria-pressed', String(isFs));
  fullscreenIcon.textContent = isFs ? '🗗' : '⛶';
  fullscreenLabel.textContent = isFs ? '退出全螢幕' : '全螢幕';
}

if (fullscreenBtn) {
  fullscreenBtn.addEventListener('click', async () => {
    soundManager.unlock();
    const target = document.documentElement;
    const fsEnabled =
      document.fullscreenEnabled !== false &&
      document.webkitFullscreenEnabled !== false;
    const req = target.requestFullscreen || target.webkitRequestFullscreen;
    const isNativeFs = Boolean(document.fullscreenElement || document.webkitFullscreenElement);

    if (fsEnabled && req) {
      try {
        if (!isNativeFs) {
          await req.call(target, { navigationUI: 'hide' });
          screen.orientation?.lock?.('landscape').catch(() => {});
          return;
        }
        const exit = document.exitFullscreen || document.webkitExitFullscreen;
        await exit.call(document);
        return;
      } catch {
        // Fallback to immersive-fs below (e.g. iOS Safari)
      }
    }

    // iOS Safari 不支援標準 Fullscreen API，改用擬真滿版並觸發網址列收合
    const nextImmersive = !document.body.classList.contains('immersive-fs');
    document.body.classList.toggle('immersive-fs', nextImmersive);
    syncFullscreenUi();
    if (nextImmersive) {
      document.body.classList.add('ios-bar-collapse');
      requestAnimationFrame(() => {
        window.scrollTo(0, 1);
        setTimeout(() => {
          document.body.classList.remove('ios-bar-collapse');
        }, 350);
      });
      const isStandalone =
        window.navigator.standalone === true ||
        window.matchMedia('(display-mode: fullscreen)').matches ||
        window.matchMedia('(display-mode: standalone)').matches;
      if (!isStandalone) {
        setSpeech('已切換滿版！若 iPhone Safari 仍顯示網址列，請點分享 →「加入主畫面」即可完全隱藏。');
      }
    }
  });
  document.addEventListener('fullscreenchange', syncFullscreenUi);
  document.addEventListener('webkitfullscreenchange', syncFullscreenUi);
}

// 意見反饋彈窗（內嵌 Google 表單）
feedbackBtn?.addEventListener('click', () => {
  soundManager.unlock();
  feedbackModal.classList.remove('hidden');
});

closeFeedbackBtn?.addEventListener('click', () => {
  feedbackModal.classList.add('hidden');
});

closeMemoryBtn.addEventListener('click', () => memoryModal.classList.add('hidden'));
closeLightboxBtn.addEventListener('click', () => lightbox.classList.add('hidden'));

// 支援 Esc 鍵與點擊背景遮罩關閉彈窗
[memoryModal, feedbackModal, lightbox].forEach((modal) => {
  modal?.addEventListener('click', (e) => {
    if (e.target === modal) modal.classList.add('hidden');
  });
});

document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (!lightbox.classList.contains('hidden')) {
    lightbox.classList.add('hidden');
  } else if (!feedbackModal.classList.contains('hidden')) {
    feedbackModal.classList.add('hidden');
  } else if (!memoryModal.classList.contains('hidden')) {
    memoryModal.classList.add('hidden');
  } else if (timeDrawer && !timeDrawer.classList.contains('hidden')) {
    timeDrawer.classList.add('hidden');
    timeMenuBtn?.setAttribute('aria-expanded', 'false');
  }
});

timeMenuBtn?.addEventListener('click', () => {
  const isOpen = !timeDrawer.classList.contains('hidden');
  timeDrawer.classList.toggle('hidden', isOpen);
  timeMenuBtn.setAttribute('aria-expanded', String(!isOpen));
});

dismissPortraitBtn?.addEventListener('click', () => {
  portraitGuard?.classList.add('dismissed');
});

saveCustomBtn.addEventListener('click', async () => {
  const name = customNameInput.value.trim();
  const file = customPhotoInput.files?.[0];
  if (!name && !file) {
    customStatus.textContent = '請輸入毛孩名字並選擇一張照片。';
    return;
  }
  try {
    const dataUrl = file
      ? await processUploadedImageInBrowser(file)
      : customPet?.imageDataUrl;
    if (!dataUrl) {
      customStatus.textContent = '請選擇一張毛孩照片。';
      return;
    }
    customPet = saveCustomPet({ name: name || '毛孩', imageDataUrl: dataUrl });
    gameTitleEl.textContent = `${petName()}一直都在`;
    customStatus.textContent = `已套用「${petName()}」，資料僅存於您的瀏覽器。`;
    applyTimeAndGreeting(true);
  } catch (err) {
    customStatus.textContent = `處理失敗：${err.message}`;
  }
});

resetQqBtn.addEventListener('click', () => {
  clearCustomPet();
  customPet = null;
  customNameInput.value = '';
  customPhotoInput.value = '';
  gameTitleEl.textContent = 'QQ一直都在';
  customStatus.textContent = '已回到預設的 QQ。';
  applyTimeAndGreeting(true);
});

// Init
if (versionBadgeEl) {
  versionBadgeEl.textContent = '';
  versionBadgeEl.style.display = 'none';
  fetch('./version.json', { cache: 'no-store' })
    .then((res) => (res.ok ? res.json() : null))
    .then((data) => {
      if (data?.version) {
        versionBadgeEl.textContent = String(data.version);
        versionBadgeEl.style.display = '';
      }
    })
    .catch(() => {
      // 讀不到 version.json 時保持隱藏
    });
}
if (customPet?.name) {
  gameTitleEl.textContent = `${petName()}一直都在`;
  customNameInput.value = customPet.name;
}
renderActionBar();

// 註冊離線快取 Service Worker（加速影片二次載入）
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}

// 任何使用者點擊時確保影片正常播放（iOS 自動播放解鎖）
document.addEventListener('pointerdown', () => {
  videoPlayer?.resumeIfNeeded();
}, { passive: true });

// 分級預載：Tier 1 立即載入首屏與常用互動 -> Tier 2 背景預載全部 29 支影片
videoManager
  .init()
  .then(async (manifest) => {
    const tier1 = ['v01', 'v19', 'v17', 'v26', 'v07'];
    await videoManager.loadVideo('v01');
    videoReady = true;
    applyTimeAndGreeting(true);

    await videoManager.preloadPriority(tier1);
    const livingFirst = [
      ...POSE_TO_VIDEO_IDS.sofa,
      ...POSE_TO_VIDEO_IDS.nest,
      ...POSE_TO_VIDEO_IDS.sleepSide,
      ...POSE_TO_VIDEO_IDS.sleepCurl,
      ...POSE_TO_VIDEO_IDS.belly,
      ...POSE_TO_VIDEO_IDS.walk,
      ...POSE_TO_VIDEO_IDS.ball,
      ...Object.keys(manifest)
    ];
    videoManager.enqueueBackground([...new Set(livingFirst)]);
  })
  .catch(() => {
    loadAllRigManifest()
      .then(async () => {
        await loadRigById('17');
        rigReady = true;
        applyTimeAndGreeting(true);
      })
      .catch(() => {
        applyTimeAndGreeting(true);
      });
  });
