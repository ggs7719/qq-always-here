const STORAGE_KEY = 'qq_always_here_custom_pet_v1';

export function loadCustomPet() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.name || !parsed.imageDataUrl) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveCustomPet({ name, imageDataUrl }) {
  const payload = {
    name: name.trim() || '毛孩',
    imageDataUrl,
    updatedAt: Date.now()
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  return payload;
}

export function clearCustomPet() {
  localStorage.removeItem(STORAGE_KEY);
}

/**
 * 將使用者上傳的寵物照片縮放並加上白色貼紙框備援處理。
 * 僅在瀏覽器本地端執行，不上傳伺服器。
 */
export function processUploadedImageInBrowser(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('讀取圖片失敗'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('圖片格式不支援'));
      img.onload = () => {
        const maxSide = 480;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/webp', 0.85));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}
