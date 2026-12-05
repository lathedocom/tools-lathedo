/**
 * AssetManager – Offline image asset library (PNG, JPEG, WebP, SVG) backed by IndexedDB & DataURLs.
 */
class AssetManager {
  constructor(storage) {
    this.storage = storage;
    this.assets = []; // { id, name, category, mime, width, height, size, dataUrl, createdAt }
  }

  async loadAll() {
    this.assets = await this.storage.getAllAssets();
    return this.assets;
  }

  getById(id) {
    return this.assets.find(a => a.id === id) || null;
  }

  getByCategory(category) {
    return this.assets.filter(a => a.category === category);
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
      await this.storage.saveAsset(asset);
      this.assets.unshift(asset);
      imported.push(asset);
    }
    return imported;
  }

  async addRawAsset(asset) {
    const existing = this.getById(asset.id);
    if (existing) {
      Object.assign(existing, asset);
    } else {
      this.assets.push(asset);
    }
    await this.storage.saveAsset(asset);
  }

  async renameAsset(id, newName) {
    const a = this.getById(id);
    if (!a) return;
    a.name = newName.trim() || a.name;
    await this.storage.saveAsset(a);
  }

  async duplicateAsset(id) {
    const a = this.getById(id);
    if (!a) return null;
    const copy = {
      ...a,
      id: 'asset_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6),
      name: a.name + ' (Bản sao)',
      createdAt: Date.now()
    };
    await this.storage.saveAsset(copy);
    this.assets.unshift(copy);
    return copy;
  }

  async deleteAsset(id) {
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
      cropLeft: 0
    };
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
