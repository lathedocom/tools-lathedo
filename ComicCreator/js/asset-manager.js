/**
 * AssetManager – Offline image asset library (PNG, JPEG, WebP, SVG) backed by IndexedDB.
 * Automatically generates lightweight GPU-friendly Blob URLs (previewUrl <= 900px, thumbUrl <= 180px)
 * so editing pages with many large images stays smooth while exports retain full original quality.
 */
class AssetManager {
  constructor(storage) {
    this.storage = storage;
    this.assets = []; // { id, name, category, mime, width, height, size, dataUrl, createdAt }
    this.urlCache = new Map(); // id -> { previewUrl, thumbUrl }
  }

  async loadAll() {
    this.assets = await this.storage.getAllAssets();
    await Promise.all(this.assets.map(a => this._ensureCachedUrls(a)));
    return this.assets;
  }

  getById(id) {
    return this.assets.find(a => a.id === id) || null;
  }

  getByCategory(category) {
    return this.assets.filter(a => a.category === category);
  }

  /**
   * Returns the best URL for the target usage:
   *  - 'full': original DataURL (for high-DPI PNG/JPEG/PDF export)
   *  - 'preview': downscaled <= 900px Blob URL (for fast 60fps canvas editing)
   *  - 'thumb': tiny <= 180px Blob URL (for sidebar & storyboard thumbnails)
   */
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

  async importFiles(fileList, category = 'characters') {
    const imported = [];
    for (const file of Array.from(fileList)) {
      const dataUrl = await this._fileToDataUrl(file);
      const dims = await this._getImageDimensions(dataUrl);
      const asset = {
        id: 'asset_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6),
        name: file.name.replace(/\.[^.]+$/, ''),
        fileName: file.name,
        category,
        mime: file.type || 'image/png',
        width: dims.width,
        height: dims.height,
        size: file.size,
        dataUrl,
        createdAt: Date.now()
      };
      await this.storage.saveAsset(this._stripTransientFields(asset));
      await this._ensureCachedUrls(asset);
      this.assets.unshift(asset);
      imported.push(asset);
    }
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
      outlineColor: '#ffffff'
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
    try {
      // SVGs are already tiny vectors — wrap directly as Blob URL
      if (asset.mime === 'image/svg+xml' || asset.dataUrl.startsWith('data:image/svg')) {
        const blob = await (await fetch(asset.dataUrl)).blob();
        const url = URL.createObjectURL(blob);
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
          if (blob) resolve(URL.createObjectURL(blob));
          else resolve(asset.dataUrl);
        }, outMime, quality);
      });

      const [previewUrl, thumbUrl] = await Promise.all([
        makeScaledBlobUrl(900, 0.86),
        makeScaledBlobUrl(180, 0.78)
      ]);
      this.urlCache.set(asset.id, { previewUrl, thumbUrl });
    } catch (_) {
      this.urlCache.set(asset.id, { previewUrl: asset.dataUrl, thumbUrl: asset.dataUrl });
    }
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
