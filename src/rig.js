export async function loadRigConfig() {
  const res = await fetch('./assets/rig/rig-config.json');
  if (!res.ok) throw new Error('無法載入 2D 骨架設定');
  return res.json();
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
