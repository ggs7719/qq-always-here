const rigCache = new Map();
let manifestCache = null;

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

export async function loadAllRigManifest() {
  if (manifestCache) return manifestCache;
  const res = await fetch('./assets/rigs/manifest.json');
  if (!res.ok) throw new Error('無法載入 2D 骨架清單');
  manifestCache = await res.json();
  return manifestCache;
}

export async function loadRigById(id) {
  if (rigCache.has(id)) return rigCache.get(id);
  const manifest = await loadAllRigManifest();
  const url = manifest[id];
  if (!url) return null;
  const res = await fetch(url);
  if (!res.ok) return null;
  const cfg = await res.json();
  rigCache.set(id, cfg);
  return cfg;
}

export function renderPhotoRig(containerEl, config) {
  containerEl.innerHTML = '';
  containerEl.style.aspectRatio = `${config.width} / ${config.height}`;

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
    containerEl.appendChild(img);
  }
}

export function setRigAnimation(containerEl, mode = 'idle') {
  containerEl.classList.remove('rig-idle', 'rig-happy', 'rig-eat');
  containerEl.classList.add(`rig-${mode}`);
}
