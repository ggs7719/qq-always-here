import { RIG_CONFIGS } from './rig-manifest.js';

export const POSE_TO_RIG_IDS = {
  greet: ['04', '05', '06', '07', '09a', '12', '13', '16', '18', '24', '26a', '26b'],
  sofa: ['06', '07', '09a', '09b', '09c', '09d', '11', '13', '14', '18', '21', '25', '26a', '26b'],
  nest: ['09b', '10', '19', '21', '25'],
  pet: ['17', '08'],
  belly: ['12'],
  sleepSide: ['02', '03'],
  ball: ['23'],
  walk: ['01', '05', '09c', '22']
};

export function getRigById(id) {
  return RIG_CONFIGS[id] || null;
}

export function preloadRigImages(id) {
  const cfg = RIG_CONFIGS[id];
  if (!cfg) return;
  for (const part of cfg.parts) {
    const img = new Image();
    img.src = part.src;
  }
}

export async function renderPhotoRig(containerEl, config) {
  const frag = document.createDocumentFragment();
  const decodeTasks = [];

  for (const part of config.parts) {
    const img = document.createElement('img');
    img.src = part.src;
    img.alt = '';
    img.draggable = false;
    img.className = `rig-part rig-part-${part.id}`;
    img.style.left = `${part.leftPct}%`;
    img.style.top = `${part.topPct}%`;
    img.style.width = `${part.widthPct}%`;
    img.style.height = `${part.heightPct}%`;
    img.style.transformOrigin = part.origin;
    img.style.zIndex = String(part.zIndex);
    frag.appendChild(img);
    if (typeof img.decode === 'function') {
      decodeTasks.push(img.decode().catch(() => {}));
    }
  }

  // 等待全部圖層解碼完成再一次替換，避免半載入閃爍或破圖
  await Promise.all(decodeTasks);
  containerEl.innerHTML = '';
  containerEl.style.aspectRatio = `${config.width} / ${config.height}`;
  containerEl.appendChild(frag);
}

export function setRigAnimation(containerEl, mode = 'idle') {
  containerEl.classList.remove('rig-idle', 'rig-happy', 'rig-eat');
  containerEl.classList.add(`rig-${mode}`);
}
