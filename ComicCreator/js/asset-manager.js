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
    this.urlCache = new Map(); // id -> { previewUrl, thumbUrl }
    this._pendingUrlTasks = new Map(); // id -> Promise
    this.autoCompressLargePng = true;
    this.compressThresholdBytes = 2 * 1024 * 1024; // 2 MB
  }

  async loadAll() {
    this.assets = await this.storage.getAllAssets();
    // Xử lý theo lô nhỏ (4 ảnh/lần) để tránh quá tải RAM & Canvas trên thiết bị di động
    const batchSize = 4;
    for (let i = 0; i < this.assets.length; i += batchSize) {
      const batch = this.assets.slice(i, i + batchSize);
      await Promise.all(batch.map(a => this._ensureCachedUrls(a)));
    }
    return this.assets;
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
      if (quality === 'thumb' && cached.thumbUrl) return cached.thumbUrl;
      if (cached.previewUrl) return cached.previewUrl;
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
    await this.storage.saveAsset(this._stripTransientFields(a));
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
    await this.storage.saveAsset(this._stripTransientFields(a));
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
    const copy = {
      ...this._stripTransientFields(a),
      id: 'asset_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6),
      name: a.name + ' (Bản sao)',
      createdAt: Date.now()
    };
    await this.storage.saveAsset(copy);
    await this._ensureCachedUrls(copy);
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

        // Tạo tuần tự preview rồi thumb (giảm kích thước preview trên mobile để mượt GPU, không ảnh hưởng bản xuất)
        const isSmallScreen = typeof window !== 'undefined' && window.innerWidth <= 768;
        const previewUrl = await makeScaledBlobUrl(isSmallScreen ? 640 : 900, isSmallScreen ? 0.82 : 0.86);
        const thumbUrl = await makeScaledBlobUrl(160, 0.75);
        this.urlCache.set(asset.id, { previewUrl, thumbUrl });
      } catch (_) {
        this.urlCache.set(asset.id, { previewUrl: asset.dataUrl, thumbUrl: asset.dataUrl });
      } finally {
        this._pendingUrlTasks.delete(asset.id);
      }
    })();

    this._pendingUrlTasks.set(asset.id, task);
    return task;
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
