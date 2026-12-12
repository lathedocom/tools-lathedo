/**
 * AssetManager – Offline image asset library (PNG, JPEG, WebP, SVG) backed by IndexedDB.
 * Features:
 *   - Batched GPU-friendly Blob URL generation (preview <= 900px, thumb <= 180px) for mobile stability
 *   - Explicit canvas memory release after toBlob() to prevent mobile tab crashes
 *   - Auto-compression for large PNG files (> 2MB) into high-quality WebP preserving transparency
 *   - Unused asset detector & cleanup to keep .lcp project files compact
 */
class AssetManager {
  constructor(storage) {
    this.storage = storage;
    this.assets = []; // { id, name, category, mime, width, height, size, dataUrl, createdAt }
    this.urlCache = new Map(); // id -> { previewUrl, thumbUrl, lastUsed }
    this._pendingUrlTasks = new Map(); // id -> Promise
    this._pendingPreviewTasks = new Map(); // id -> Promise
    this.autoCompressLargePng = true;
    this.compressThresholdBytes = 2 * 1024 * 1024; // 2 MB
  }

  _shouldDehydrate() {
    return (typeof window !== 'undefined' && window.innerWidth <= 768) || this.assets.length > 10;
  }

  /**
   * Lưu metadata an toàn: tự ghép lại dataUrl từ IndexedDB nếu bản trong RAM đã được giải phóng.
   */
  async _saveAssetSafely(asset) {
    const clean = this._stripTransientFields(asset);
    if (!clean.dataUrl) {
      const stored = await this.storage.getAsset(clean.id);
      if (stored && stored.dataUrl) clean.dataUrl = stored.dataUrl;
    }
    await this.storage.saveAsset(clean);
  }

  /**
   * Nạp lại dataUrl gốc từ IndexedDB vào RAM cho danh sách assetId cần xuất bản / đóng gói .lcp.
   */
  async hydrateAssets(ids = null) {
    const targetList = ids
      ? this.assets.filter(a => ids.includes(a.id))
      : this.assets;
    for (const a of targetList) {
      if (!a.dataUrl) {
        const stored = await this.storage.getAsset(a.id);
        if (stored && stored.dataUrl) a.dataUrl = stored.dataUrl;
      }
    }
  }

  /**
   * Giải phóng chuỗi base64 dataUrl khỏi RAM sau khi xong tác vụ (dữ liệu gốc vẫn nằm an toàn trong IndexedDB).
   */
  dehydrateAssets(ids = null) {
    if (!this._shouldDehydrate()) return;
    const targetList = ids
      ? this.assets.filter(a => ids.includes(a.id))
      : this.assets;
    for (const a of targetList) {
      if (this.urlCache.has(a.id)) {
        a.dataUrl = null;
      }
    }
  }

  async loadAll() {
    this.assets = await this.storage.getAllAssets();
    const batchSize = 3;
    for (let i = 0; i < this.assets.length; i += batchSize) {
      const batch = this.assets.slice(i, i + batchSize);
      await Promise.all(batch.map(a => this._ensureCachedUrls(a)));
      // Giải phóng dataUrl khỏi RAM ngay sau mỗi lô để tránh tăng đỉnh RAM khi mở trang
      if (this._shouldDehydrate()) {
        batch.forEach(a => { a.dataUrl = null; });
      }
      await new Promise(r => setTimeout(r, 0));
    }
    return this.assets;
  }

  /**
   * Nạp hàng loạt ảnh từ tệp .lcp: ghi theo lô vào IndexedDB, tạo thumb nền không khóa UI.
   */
  async addRawAssetsBatch(rawAssets) {
    if (!rawAssets || !rawAssets.length) return;
    const cleaned = rawAssets.map(a => this._stripTransientFields(a));
    await this.storage.saveAssetsBatch(cleaned);

    for (const clean of cleaned) {
      const existing = this.getById(clean.id);
      if (existing) {
        this._revokeCachedUrls(clean.id);
        Object.assign(existing, clean);
      } else {
        this.assets.push(clean);
      }
    }

    // Tạo thumb nhanh theo lô nhỏ rồi giải phóng dataUrl khỏi RAM ngay
    const dehydrate = this._shouldDehydrate();
    for (let i = 0; i < cleaned.length; i++) {
      const target = this.getById(cleaned[i].id);
      if (!target) continue;
      await this._ensureCachedUrls(target);
      if (dehydrate) target.dataUrl = null;
      if (i % 2 === 1) await new Promise(r => setTimeout(r, 0));
    }
  }

  getById(id) {
    return this.assets.find(a => a.id === id) || null;
  }

  getByCategory(category) {
    return this.assets.filter(a => a.category === category);
  }

  getDisplayUrl(asset, quality = 'preview') {
    if (!asset) return '';
    if (quality === 'full') return asset.dataUrl || '';
    const cached = this.urlCache.get(asset.id);
    if (cached) {
      cached.lastUsed = Date.now();
      if (quality === 'thumb' && cached.thumbUrl) return cached.thumbUrl;
      if (cached.previewUrl) return cached.previewUrl;
      // Kích hoạt tạo preview nền nếu chưa có và dùng tạm thumbUrl để không giải mã dataUrl gốc
      this._ensurePreviewUrl(asset);
      if (cached.thumbUrl) return cached.thumbUrl;
    }
    return asset.dataUrl || '';
  }

  _stripTransientFields(asset) {
    const { previewUrl, thumbUrl, ...persisted } = asset;
    return persisted;
  }

  _releaseCanvas(canvas) {
    if (!canvas) return;
    canvas.width = 0;
    canvas.height = 0;
  }

  _dataUrlToBlob(dataUrl, fallbackMime = 'image/png') {
    const str = String(dataUrl || '');
    const commaIdx = str.indexOf(',');
    if (commaIdx === -1) return null;
    const header = str.slice(0, commaIdx);
    const body = str.slice(commaIdx + 1);
    const mimeMatch = header.match(/data:([^;]+)/i);
    const mime = mimeMatch ? mimeMatch[1] : fallbackMime;

    if (header.includes(';base64')) {
      const bin = atob(body);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return new Blob([bytes], { type: mime });
    }
    return new Blob([decodeURIComponent(body)], { type: mime });
  }

  async _compressPngToWebp(dataUrl, dims) {
    let canvas = null;
    try {
      const img = await new Promise((resolve, reject) => {
        const i = new Image();
        i.onload = () => resolve(i);
        i.onerror = reject;
        i.src = dataUrl;
      });
      canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth || dims.width || 300;
      canvas.height = img.naturalHeight || dims.height || 300;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      const webpBlob = await new Promise(res => canvas.toBlob(res, 'image/webp', 0.92));
      this._releaseCanvas(canvas);
      canvas = null;
      if (!webpBlob || webpBlob.type !== 'image/webp') return null;

      const webpDataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(webpBlob);
      });
      return { dataUrl: webpDataUrl, size: webpBlob.size, mime: 'image/webp' };
    } catch (_) {
      this._releaseCanvas(canvas);
      return null;
    }
  }

  async importFiles(fileList, category = 'characters') {
    const imported = [];
    let compressedCount = 0;
    let savedBytes = 0;

    for (const file of Array.from(fileList)) {
      let dataUrl = await this._fileToDataUrl(file);
      const dims = await this._getImageDimensions(dataUrl);
      let mime = file.type || 'image/png';
      let size = file.size;

      // Tự động nén ảnh PNG > 2MB sang WebP sắc nét giữ trong suốt
      if (this.autoCompressLargePng && mime === 'image/png' && file.size > this.compressThresholdBytes) {
        const compressed = await this._compressPngToWebp(dataUrl, dims);
        if (compressed && compressed.size < file.size) {
          savedBytes += (file.size - compressed.size);
          compressedCount++;
          dataUrl = compressed.dataUrl;
          mime = compressed.mime;
          size = compressed.size;
        }
      }

      const asset = {
        id: 'asset_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6),
        name: file.name.replace(/\.[^.]+$/, ''),
        fileName: file.name,
        category,
        mime,
        width: dims.width,
        height: dims.height,
        size,
        dataUrl,
        createdAt: Date.now()
      };
      await this.storage.saveAsset(this._stripTransientFields(asset));
      await this._ensureCachedUrls(asset);
      if (this._shouldDehydrate()) asset.dataUrl = null;
      this.assets.unshift(asset);
      imported.push(asset);
    }

    imported.compressedCount = compressedCount;
    imported.savedBytes = savedBytes;
    return imported;
  }

  async addRawAsset(asset) {
    const clean = this._stripTransientFields(asset);
    const existing = this.getById(clean.id);
    if (existing) {
      this._revokeCachedUrls(clean.id);
      Object.assign(existing, clean);
      await this._ensureCachedUrls(existing);
    } else {
      await this._ensureCachedUrls(clean);
      this.assets.push(clean);
    }
    await this.storage.saveAsset(clean);
  }

  async renameAsset(id, newName) {
    const a = this.getById(id);
    if (!a) return;
    a.name = newName.trim() || a.name;
    await this._saveAssetSafely(a);
  }

  /**
   * Gợi ý tên bộ nhân vật & nhãn biểu cảm từ tên tệp (VD: "Nam - Vui" hoặc "Nam_Gian")
   */
  suggestGroupFromName(name) {
    const raw = String(name || '').trim();
    const m = raw.match(/^(.+?)\s*[-–_:/]\s*(.+)$/);
    if (m) return { group: m[1].trim(), label: m[2].trim() };
    return { group: raw, label: 'Mặc định' };
  }

  async setAssetExpressionGroup(id, groupName, expressionLabel = '') {
    const a = this.getById(id);
    if (!a) return null;
    const cleanGroup = String(groupName || '').trim();
    a.characterGroup = cleanGroup;
    a.expressionLabel = cleanGroup ? (String(expressionLabel || '').trim() || a.name) : '';
    await this._saveAssetSafely(a);
    return a;
  }

  getCharacterGroups() {
    const set = new Set();
    this.assets.forEach(a => {
      if (a.characterGroup && a.characterGroup.trim()) {
        set.add(a.characterGroup.trim());
      }
    });
    return Array.from(set);
  }

  getExpressionSiblings(assetId) {
    const current = this.getById(assetId);
    if (!current || !current.characterGroup) return [];
    const target = current.characterGroup.trim().toLowerCase();
    return this.assets
      .filter(a => a.characterGroup && a.characterGroup.trim().toLowerCase() === target)
      .sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
  }

  async duplicateAsset(id) {
    const a = this.getById(id);
    if (!a) return null;
    let sourceDataUrl = a.dataUrl;
    if (!sourceDataUrl) {
      const stored = await this.storage.getAsset(a.id);
      sourceDataUrl = stored ? stored.dataUrl : null;
    }
    const copy = {
      ...this._stripTransientFields(a),
      dataUrl: sourceDataUrl,
      id: 'asset_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6),
      name: a.name + ' (Bản sao)',
      createdAt: Date.now()
    };
    await this.storage.saveAsset(copy);
    await this._ensureCachedUrls(copy);
    if (this._shouldDehydrate()) copy.dataUrl = null;
    this.assets.unshift(copy);
    return copy;
  }

  async deleteAsset(id) {
    this._revokeCachedUrls(id);
    this.assets = this.assets.filter(a => a.id !== id);
    await this.storage.deleteAsset(id);
  }

  findUnusedAssets(project, customTemplates = []) {
    const usedIds = new Set();
    if (project && Array.isArray(project.pages)) {
      project.pages.forEach(p => {
        (p.objects || []).forEach(o => {
          if (o.type === 'image' && o.assetId) usedIds.add(o.assetId);
        });
      });
    }
    (customTemplates || []).forEach(tpl => {
      if (tpl.data && tpl.data.assetId) usedIds.add(tpl.data.assetId);
    });
    return this.assets.filter(a => !usedIds.has(a.id));
  }

  async cleanUnusedAssets(project, customTemplates = []) {
    const unused = this.findUnusedAssets(project, customTemplates);
    let savedBytes = 0;
    for (const a of unused) {
      savedBytes += a.size || (a.dataUrl ? Math.round(a.dataUrl.length * 0.75) : 0);
      await this.deleteAsset(a.id);
    }
    return { removedCount: unused.length, savedBytes };
  }

  createImageObject(asset, x = 100, y = 100, panelId = null) {
    const maxDim = 280;
    const ratio = asset.width / Math.max(1, asset.height);
    let w = asset.width, h = asset.height;
    if (w > maxDim || h > maxDim) {
      if (ratio >= 1) { w = maxDim; h = Math.round(maxDim / ratio); }
      else { h = maxDim; w = Math.round(maxDim * ratio); }
    }
    return {
      id: 'obj_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6),
      type: 'image',
      name: asset.name,
      assetId: asset.id,
      panelId: panelId || null,
      x: Math.round(x),
      y: Math.round(y),
      w, h,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      flipH: false,
      flipV: false,
      lockAspect: true,
      cropTop: 0,
      cropRight: 0,
      cropBottom: 0,
      cropLeft: 0,
      outlineWidth: 0,
      outlineColor: '#ffffff',
      filterPreset: 'none',
      brightness: 100,
      contrast: 100,
      saturate: 100
    };
  }

  _revokeCachedUrls(id) {
    const rec = this.urlCache.get(id);
    if (!rec) return;
    if (rec.previewUrl && rec.previewUrl.startsWith('blob:')) URL.revokeObjectURL(rec.previewUrl);
    if (rec.thumbUrl && rec.thumbUrl.startsWith('blob:') && rec.thumbUrl !== rec.previewUrl) {
      URL.revokeObjectURL(rec.thumbUrl);
    }
    this.urlCache.delete(id);
  }

  async _ensureCachedUrls(asset) {
    if (!asset || !asset.dataUrl || this.urlCache.has(asset.id)) return;
    if (this._pendingUrlTasks.has(asset.id)) {
      return this._pendingUrlTasks.get(asset.id);
    }

    const task = (async () => {
      try {
        if (asset.mime === 'image/svg+xml' || asset.dataUrl.startsWith('data:image/svg')) {
          const blob = this._dataUrlToBlob(asset.dataUrl, 'image/svg+xml');
          const url = blob ? URL.createObjectURL(blob) : asset.dataUrl;
          this.urlCache.set(asset.id, { previewUrl: url, thumbUrl: url });
          return;
        }

        const img = await new Promise((resolve, reject) => {
          const i = new Image();
          i.onload = () => resolve(i);
          i.onerror = reject;
          i.src = asset.dataUrl;
        });

        const makeScaledBlobUrl = (maxSide, quality) => new Promise((resolve) => {
          const w = img.naturalWidth || asset.width || 300;
          const h = img.naturalHeight || asset.height || 300;
          const scale = Math.min(1, maxSide / Math.max(w, h));
          const cw = Math.max(1, Math.round(w * scale));
          const ch = Math.max(1, Math.round(h * scale));
          const canvas = document.createElement('canvas');
          canvas.width = cw;
          canvas.height = ch;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, cw, ch);
          const outMime = asset.mime === 'image/jpeg' ? 'image/jpeg' : 'image/webp';
          canvas.toBlob((blob) => {
            this._releaseCanvas(canvas);
            if (blob) resolve(URL.createObjectURL(blob));
            else resolve(asset.dataUrl);
          }, outMime, quality);
        });

        // Khi khởi động chỉ tạo thumb nhỏ (160px) để tiết kiệm RAM GPU trên mobile
        const thumbUrl = await makeScaledBlobUrl(160, 0.75);
        this.urlCache.set(asset.id, { previewUrl: null, thumbUrl, lastUsed: Date.now() });
      } catch (_) {
        this.urlCache.set(asset.id, { previewUrl: asset.dataUrl, thumbUrl: asset.dataUrl, lastUsed: Date.now() });
      } finally {
        this._pendingUrlTasks.delete(asset.id);
      }
    })();

    this._pendingUrlTasks.set(asset.id, task);
    return task;
  }

  _evictOldPreviewsIfNeeded() {
    const isSmall = typeof window !== 'undefined' && window.innerWidth <= 768;
    const limit = isSmall ? 10 : 36;
    const active = [];
    this.urlCache.forEach((rec, id) => {
      if (rec.previewUrl && rec.previewUrl.startsWith('blob:') && rec.previewUrl !== rec.thumbUrl) {
        active.push({ id, rec });
      }
    });
    if (active.length <= limit) return;
    active.sort((a, b) => (a.rec.lastUsed || 0) - (b.rec.lastUsed || 0));
    const toRemove = active.length - limit;
    for (let i = 0; i < toRemove; i++) {
      const { rec } = active[i];
      URL.revokeObjectURL(rec.previewUrl);
      rec.previewUrl = null;
    }
  }

  _ensurePreviewUrl(asset) {
    if (!asset) return;
    const existing = this.urlCache.get(asset.id);
    if (existing && existing.previewUrl) return;
    if (this._pendingPreviewTasks.has(asset.id)) return;

    const task = (async () => {
      let canvas = null;
      try {
        let srcDataUrl = asset.dataUrl;
        if (!srcDataUrl) {
          const stored = await this.storage.getAsset(asset.id);
          srcDataUrl = stored ? stored.dataUrl : null;
        }
        if (!srcDataUrl) return;

        const img = await new Promise((resolve, reject) => {
          const i = new Image();
          i.onload = () => resolve(i);
          i.onerror = reject;
          i.src = srcDataUrl;
        });

        const isSmall = typeof window !== 'undefined' && window.innerWidth <= 768;
        const isBg = asset.category === 'backgrounds';
        const maxSide = isSmall ? (isBg ? 520 : 640) : 900;
        const quality = isSmall ? (isBg ? 0.78 : 0.82) : 0.86;

        const w = img.naturalWidth || asset.width || 300;
        const h = img.naturalHeight || asset.height || 300;
        const scale = Math.min(1, maxSide / Math.max(w, h));
        const cw = Math.max(1, Math.round(w * scale));
        const ch = Math.max(1, Math.round(h * scale));

        canvas = document.createElement('canvas');
        canvas.width = cw;
        canvas.height = ch;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, cw, ch);

        const outMime = asset.mime === 'image/jpeg' ? 'image/jpeg' : 'image/webp';
        const blob = await new Promise((res) => canvas.toBlob(res, outMime, quality));
        this._releaseCanvas(canvas);
        canvas = null;

        const previewUrl = blob ? URL.createObjectURL(blob) : asset.dataUrl;
        const rec = this.urlCache.get(asset.id) || { thumbUrl: previewUrl };
        rec.previewUrl = previewUrl;
        rec.lastUsed = Date.now();
        this.urlCache.set(asset.id, rec);
        this._evictOldPreviewsIfNeeded();

        // Cập nhật trực tiếp vào thẻ <image> đang hiển thị trên canvas mà không dựng lại toàn bộ SVG
        document.querySelectorAll(`image[data-asset-href="${CSS.escape(asset.id)}"]`).forEach((el) => {
          el.setAttribute('href', previewUrl);
        });
      } catch (_) {
        this._releaseCanvas(canvas);
      } finally {
        this._pendingPreviewTasks.delete(asset.id);
      }
    })();

    this._pendingPreviewTasks.set(asset.id, task);
  }

  _fileToDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(file);
    });
  }

  _getImageDimensions(dataUrl) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve({ width: img.naturalWidth || 300, height: img.naturalHeight || 300 });
      img.onerror = () => resolve({ width: 300, height: 300 });
      img.src = dataUrl;
    });
  }
}
