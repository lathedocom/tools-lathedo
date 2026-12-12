/**
 * ExportManager – High-DPI PNG/JPEG (1x-4x), Multi-page PDF, Batch Pages ZIP,
 * Batch Panels ZIP, and mobile-safe .lcp (Lathedo Comic Project) packaging.
 */
class ExportManager {
  constructor(app) {
    this.app = app;
  }

  sanitizeFilename(name, fallback = 'comic') {
    const clean = String(name || fallback)
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D')
      .replace(/[^a-zA-Z0-9_\-]+/g, '_')
      .replace(/^_+|_+$/g, '');
    return clean || fallback;
  }

  _releaseCanvas(canvas) {
    if (!canvas) return;
    canvas.width = 0;
    canvas.height = 0;
  }

  /**
   * Decodes a data: URL directly into Uint8Array without network fetch() overhead.
   * Keeps .lcp packaging fast and synchronous to preserve mobile user-gesture activation.
   */
  _dataUrlToBytes(dataUrl) {
    const str = String(dataUrl || '');
    const commaIdx = str.indexOf(',');
    if (commaIdx === -1) return new Uint8Array(0);
    const header = str.slice(0, commaIdx);
    const body = str.slice(commaIdx + 1);

    if (header.includes(';base64')) {
      const bin = atob(body);
      const len = bin.length;
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i++) {
        bytes[i] = bin.charCodeAt(i);
      }
      return bytes;
    }
    return new TextEncoder().encode(decodeURIComponent(body));
  }

  /**
   * Triggers a browser file download.
   * Keeps Blob URL alive for 60s so slower mobile download managers finish reading it.
   */
  downloadBlob(blob, filename, options = {}) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.rel = 'noopener';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => a.remove(), 150);

    if (!options.keepUrl) {
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    }
    return url;
  }

  canShareFile(blob, filename) {
    if (typeof navigator === 'undefined' || !navigator.share || !navigator.canShare || typeof File === 'undefined') {
      return false;
    }
    try {
      const file = new File([blob], filename, { type: blob.type || 'application/octet-stream' });
      return navigator.canShare({ files: [file] });
    } catch (_) {
      return false;
    }
  }

  async shareBlobFile(blob, filename) {
    const file = new File([blob], filename, { type: blob.type || 'application/octet-stream' });
    await navigator.share({
      files: [file],
      title: filename
    });
  }

  async renderPageToCanvas(page, scale = 2, transparentBg = false, quality = 'full') {
    const pageAssetIds = quality === 'full'
      ? [...new Set((page.objects || []).filter(o => o.type === 'image' && o.assetId).map(o => o.assetId))]
      : [];
    if (pageAssetIds.length) {
      await this.app.assetManager.hydrateAssets(pageAssetIds);
    }

    let svgStr = '';
    try {
      svgStr = this.app.renderEngine.buildPageSvgString(page, {
        showSelection: false,
        transparentBg,
        quality,
        idPrefix: 'exp_'
      });
    } finally {
      if (pageAssetIds.length) {
        this.app.assetManager.dehydrateAssets(pageAssetIds);
      }
    }
    const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    try {
      const img = await new Promise((resolve, reject) => {
        const i = new Image();
        i.onload = () => resolve(i);
        i.onerror = () => reject(new Error('Không thể kết xuất hình ảnh trang truyện.'));
        i.src = url;
      });
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(page.width * scale));
      canvas.height = Math.max(1, Math.round(page.height * scale));
      const ctx = canvas.getContext('2d');
      if (!transparentBg) {
        ctx.fillStyle = page.background || '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      return canvas;
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  async canvasToUint8Array(canvas, mime = 'image/png', quality = 0.94) {
    const blob = await new Promise((resolve, reject) => {
      canvas.toBlob(b => (b ? resolve(b) : reject(new Error('Không thể mã hóa ảnh đầu ra.'))), mime, quality);
    });
    return new Uint8Array(await blob.arrayBuffer());
  }

  async exportSinglePageImage(page, format = 'png', scale = 2, transparentBg = false) {
    const mime = format === 'jpeg' ? 'image/jpeg' : 'image/png';
    const canvas = await this.renderPageToCanvas(page, scale, format === 'png' && transparentBg);
    try {
      const bytes = await this.canvasToUint8Array(canvas, mime, 0.95);
      const safeName = this.sanitizeFilename(page.name, 'trang');
      this.downloadBlob(new Blob([bytes], { type: mime }), `${safeName}_${scale}x.${format}`);
    } finally {
      this._releaseCanvas(canvas);
    }
  }

  async exportPdf(pages, scale = 2) {
    const pdfPages = [];
    for (const page of pages) {
      const canvas = await this.renderPageToCanvas(page, scale, false);
      try {
        const jpegBytes = await this.canvasToUint8Array(canvas, 'image/jpeg', 0.92);
        pdfPages.push({
          jpegBytes,
          widthPx: canvas.width,
          heightPx: canvas.height,
          widthPt: page.width * 0.75,
          heightPt: page.height * 0.75
        });
      } finally {
        this._releaseCanvas(canvas);
      }
    }
    const blob = PdfEngine.buildPdf(pdfPages);
    const name = this.sanitizeFilename(this.app.projectManager.project.name, 'truyen_tranh');
    this.downloadBlob(blob, `${name}.pdf`);
  }

  async exportAllPagesZip(format = 'png', scale = 2) {
    const mime = format === 'jpeg' ? 'image/jpeg' : 'image/png';
    const files = [];
    const pages = this.app.projectManager.project.pages;
    for (let i = 0; i < pages.length; i++) {
      const canvas = await this.renderPageToCanvas(pages[i], scale, false);
      try {
        const bytes = await this.canvasToUint8Array(canvas, mime, 0.94);
        files.push({ name: `trang_${String(i + 1).padStart(2, '0')}.${format}`, data: bytes });
      } finally {
        this._releaseCanvas(canvas);
      }
    }
    const zipBlob = ZipEngine.createZip(files);
    const name = this.sanitizeFilename(this.app.projectManager.project.name, 'truyen_tranh');
    this.downloadBlob(zipBlob, `${name}_tat_ca_trang.zip`);
  }

  async exportPanelsZip(page, scale = 2) {
    const panels = page.objects.filter(o => o.type === 'panel' && o.visible !== false);
    if (!panels.length) {
      this.app.uiManager.toast('Trang hiện tại không có khung nào để xuất.');
      return;
    }
    const fullCanvas = await this.renderPageToCanvas(page, scale, false);
    const files = [];
    try {
      for (let i = 0; i < panels.length; i++) {
        const p = panels[i];
        const pc = document.createElement('canvas');
        pc.width = Math.max(1, Math.round(p.w * scale));
        pc.height = Math.max(1, Math.round(p.h * scale));
        try {
          const ctx = pc.getContext('2d');
          ctx.drawImage(
            fullCanvas,
            Math.round(p.x * scale), Math.round(p.y * scale), pc.width, pc.height,
            0, 0, pc.width, pc.height
          );
          const bytes = await this.canvasToUint8Array(pc, 'image/png', 0.95);
          files.push({ name: `khung_${String(i + 1).padStart(2, '0')}.png`, data: bytes });
        } finally {
          this._releaseCanvas(pc);
        }
      }
    } finally {
      this._releaseCanvas(fullCanvas);
    }
    const zipBlob = ZipEngine.createZip(files);
    this.downloadBlob(zipBlob, `${this.sanitizeFilename(page.name, 'trang')}_khung.zip`);
  }

  _bytesToDataUrl(bytes, mime) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(new Blob([bytes], { type: mime || 'image/png' }));
    });
  }

  /**
   * Synchronously packages the entire project, assets, and custom templates into a .lcp Blob.
   * Uses application/octet-stream so Android/iOS browsers preserve the .lcp extension.
   */
  buildLcpPackage(customName = null) {
    const project = this.app.projectManager.project;
    const files = [];
    const assetManifest = [];

    for (const asset of this.app.assetManager.assets) {
      if (!asset || !asset.dataUrl) continue;
      const ext = ((asset.mime || 'image/png').split('/')[1] || 'png').replace('svg+xml', 'svg');
      const folder = ['characters', 'backgrounds', 'objects', 'effects'].includes(asset.category)
        ? asset.category
        : 'objects';
      const relPath = `assets/${folder}/${asset.id}.${ext}`;
      const bytes = this._dataUrlToBytes(asset.dataUrl);
      if (!bytes.length) continue;

      files.push({ name: relPath, data: bytes });
      assetManifest.push({
        id: asset.id,
        name: asset.name,
        fileName: asset.fileName,
        category: asset.category,
        characterGroup: asset.characterGroup || '',
        expressionLabel: asset.expressionLabel || '',
        mime: asset.mime,
        width: asset.width,
        height: asset.height,
        size: bytes.length,
        path: relPath
      });
    }

    const customTemplates = this.app.templateManager.customTemplates || [];
    files.push({ name: 'templates/custom_templates.json', data: JSON.stringify(customTemplates, null, 2) });
    files.push({
      name: 'project.json',
      data: JSON.stringify({ ...project, format: 'lcp', assetManifest }, null, 2)
    });

    const zipBlob = ZipEngine.createZip(files);
    const lcpBlob = new Blob([zipBlob], { type: 'application/octet-stream' });
    const safeName = this.sanitizeFilename(customName || project.name, 'truyen_tranh');
    return {
      blob: lcpBlob,
      filename: `${safeName}.lcp`,
      size: lcpBlob.size
    };
  }

  exportLcp(customName = null, options = {}) {
    const pkg = this.buildLcpPackage(customName);
    const url = this.downloadBlob(pkg.blob, pkg.filename, options);
    return { ...pkg, url };
  }

  async importLcp(file) {
    const buffer = await file.arrayBuffer();
    const map = await ZipEngine.readZip(buffer);
    const projBytes = map.get('project.json');
    if (!projBytes) throw new Error('Không tìm thấy project.json trong tệp .lcp');

    const projData = JSON.parse(new TextDecoder('utf-8').decode(projBytes));
    const manifest = projData.assetManifest || [];

    const chunkSize = 5;
    for (let i = 0; i < manifest.length; i += chunkSize) {
      const slice = manifest.slice(i, i + chunkSize);
      const batchRecords = [];

      for (const meta of slice) {
        const bytes = map.get(meta.path);
        if (!bytes) continue;
        // Xóa ngay buffer gốc khỏi map sau khi đọc để giải phóng RAM tức thì
        map.delete(meta.path);
        const dataUrl = await this._bytesToDataUrl(bytes, meta.mime);
        batchRecords.push({ ...meta, dataUrl });
      }

      if (batchRecords.length) {
        await this.app.assetManager.addRawAssetsBatch(batchRecords);
      }
      // Nhả luồng chính giữa các lô để trình duyệt mobile không treo UI
      await new Promise(r => setTimeout(r, 0));
    }

    const tplBytes = map.get('templates/custom_templates.json');
    if (tplBytes) {
      const tpls = JSON.parse(new TextDecoder('utf-8').decode(tplBytes));
      for (const t of tpls) await this.app.templateManager.saveCustomTemplate(t);
    }

    delete projData.assetManifest;
    return projData;
  }
}
