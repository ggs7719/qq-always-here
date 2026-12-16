/**
 * VideoManager: 分級預載與 Blob URL 記憶體快取，確保點擊動作按鈕時 0 等待切換。
 */
export class VideoManager {
  constructor() {
    this.manifest = null;
    this.blobUrlCache = new Map();
    this.inFlight = new Map();
    this.queue = [];
    this.activeWorkers = 0;
    this.maxConcurrency = 2;
  }

  async init() {
    if (this.manifest) return this.manifest;
    const res = await fetch('./assets/videos/manifest.json');
    if (!res.ok) throw new Error('無法載入影片清單');
    this.manifest = await res.json();
    return this.manifest;
  }

  getMeta(id) {
    return this.manifest?.[id] || null;
  }

  getCachedUrl(id) {
    return this.blobUrlCache.get(id) || null;
  }

  async loadVideo(id) {
    if (this.blobUrlCache.has(id)) return this.blobUrlCache.get(id);
    if (this.inFlight.has(id)) return this.inFlight.get(id);

    const meta = this.getMeta(id);
    if (!meta) return null;

    const promise = (async () => {
      try {
        const res = await fetch(meta.src);
        if (!res.ok) return null;
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        this.blobUrlCache.set(id, url);
        return url;
      } catch {
        return null;
      } finally {
        this.inFlight.delete(id);
      }
    })();

    this.inFlight.set(id, promise);
    return promise;
  }

  /**
   * 優先從候選清單挑選已快取的影片，若尚未快取則挑選第一支並立即載入
   */
  pickReadyId(candidates = []) {
    if (!candidates.length) return null;
    const ready = candidates.filter((id) => this.blobUrlCache.has(id));
    if (ready.length > 0) {
      return ready[Math.floor(Math.random() * ready.length)];
    }
    return candidates[Math.floor(Math.random() * candidates.length)];
  }

  /**
   * Tier 1：首頁與核心按鈕代表影片優先並行預載
   */
  async preloadPriority(ids = []) {
    await Promise.all(ids.map((id) => this.loadVideo(id)));
  }

  /**
   * Tier 2：依場景順序在背景靜默預載剩餘影片
   */
  enqueueBackground(ids = []) {
    for (const id of ids) {
      if (!this.blobUrlCache.has(id) && !this.queue.includes(id)) {
        this.queue.push(id);
      }
    }
    this.#pumpQueue();
  }

  #pumpQueue() {
    while (this.activeWorkers < this.maxConcurrency && this.queue.length > 0) {
      const nextId = this.queue.shift();
      if (this.blobUrlCache.has(nextId)) continue;
      this.activeWorkers += 1;

      const run = () => {
        this.loadVideo(nextId).finally(() => {
          this.activeWorkers -= 1;
          this.#pumpQueue();
        });
      };

      if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
        window.requestIdleCallback(run, { timeout: 600 });
      } else {
        setTimeout(run, 40);
      }
    }
  }
}
