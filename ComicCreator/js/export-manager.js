/**
 * ExportManager – High-DPI PNG/JPEG (1x-4x), Multi-page PDF, Batch Pages ZIP, Batch Panels ZIP, and .lcp (Lathedo Comic Project).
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

  downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  async renderPageToCanvas(page, scale = 2, transparentBg = false, quality = 'full') {
    const svgStr = this.app.renderEngine.buildPageSvgString(page, {
      showSelection: false,
      transparentBg,
      quality,
      idPrefix: 'exp_'
    });
    const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    try {
      const img = await new Promise((resolve, reject) => {
        const i = new Image();
        i.onload = () => resolve(i);
        i.onerror = reject;
        i.src = url;
      });
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(page.width * scale);
      canvas.height = Math.round(page.height * scale);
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
    const blob = await new Promise(res => canvas.toBlob(res, mime, quality));
    return new Uint8Array(await blob.arrayBuffer());
  }

  async exportSinglePageImage(page, format = 'png', scale = 2, transparentBg = false) {
    const mime = format === 'jpeg' ? 'image/jpeg' : 'image/png';
    const canvas = await this.renderPageToCanvas(page, scale, format === 'png' && transparentBg);
    const bytes = await this.canvasToUint8Array(canvas, mime, 0.95);
    const safeName = this.sanitizeFilename(page.name, 'trang');
    this.downloadBlob(new Blob([bytes], { type: mime }), `${safeName}_${scale}x.${format}`);
  }

  async exportPdf(pages, scale = 2) {
    const pdfPages = [];
    for (const page of pages) {
      const canvas = await this.renderPageToCanvas(page, scale, false);
      const jpegBytes = await this.canvasToUint8Array(canvas, 'image/jpeg', 0.92);
      pdfPages.push({
        jpegBytes,
        widthPx: canvas.width,
        heightPx: canvas.height,
        widthPt: page.width * 0.75,
        heightPt: page.height * 0.75
      });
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
      const bytes = await this.canvasToUint8Array(canvas, mime, 0.94);
      files.push({ name: `trang_${String(i + 1).padStart(2, '0')}.${format}`, data: bytes });
    }
    const zipBlob = ZipEngine.createZip(files);
    const name = this.sanitizeFilename(this.app.projectManager.project.name, 'truyen_tranh');
    this.downloadBlob(zipBlob, `${name}_tat_ca_trang.zip`);
  }

  async exportPanelsZip(page, scale = 2) {
    const fullCanvas = await this.renderPageToCanvas(page, scale, false);
    const panels = page.objects.filter(o => o.type === 'panel' && o.visible !== false);
    if (!panels.length) {
      this.app.uiManager.toast('Trang hiện tại không có khung nào để xuất.');
      return;
    }
    const files = [];
    for (let i = 0; i < panels.length; i++) {
      const p = panels[i];
      const pc = document.createElement('canvas');
      pc.width = Math.max(1, Math.round(p.w * scale));
      pc.height = Math.max(1, Math.round(p.h * scale));
      const ctx = pc.getContext('2d');
      ctx.drawImage(
        fullCanvas,
        Math.round(p.x * scale), Math.round(p.y * scale), pc.width, pc.height,
        0, 0, pc.width, pc.height
      );
      const bytes = await this.canvasToUint8Array(pc, 'image/png', 0.95);
      files.push({ name: `khung_${String(i + 1).padStart(2, '0')}.png`, data: bytes });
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
   * Packages the entire project, assets, and custom templates into a .lcp (Lathedo Comic Project) ZIP archive.
   */
  async exportLcp() {
    const project = this.app.projectManager.project;
    const files = [];
    const assetManifest = [];

    for (const asset of this.app.assetManager.assets) {
      const ext = (asset.mime.split('/')[1] || 'png').replace('svg+xml', 'svg');
      const folder = ['characters', 'backgrounds', 'objects', 'effects'].includes(asset.category)
        ? asset.category
        : 'objects';
      const relPath = `assets/${folder}/${asset.id}.${ext}`;
      const res = await fetch(asset.dataUrl);
      const bytes = new Uint8Array(await res.arrayBuffer());
      files.push({ name: relPath, data: bytes });
      assetManifest.push({
        id: asset.id, name: asset.name, fileName: asset.fileName,
        category: asset.category, mime: asset.mime,
        width: asset.width, height: asset.height, size: asset.size, path: relPath
      });
    }

    const customTemplates = this.app.templateManager.customTemplates || [];
    files.push({ name: 'templates/custom_templates.json', data: JSON.stringify(customTemplates, null, 2) });
    files.push({
      name: 'project.json',
      data: JSON.stringify({ ...project, format: 'lcp', assetManifest }, null, 2)
    });

    const blob = ZipEngine.createZip(files);
    const safeName = this.sanitizeFilename(project.name, 'truyen_tranh');
    this.downloadBlob(blob, `${safeName}.lcp`);
  }

  async exportComicProj() {
    return this.exportLcp();
  }

  async importLcp(file) {
    const buffer = await file.arrayBuffer();
    const map = await ZipEngine.readZip(buffer);
    const projBytes = map.get('project.json');
    if (!projBytes) throw new Error('Không tìm thấy project.json trong tệp .lcp');

    const projData = JSON.parse(new TextDecoder('utf-8').decode(projBytes));
    const manifest = projData.assetManifest || [];

    for (const meta of manifest) {
      const bytes = map.get(meta.path);
      if (!bytes) continue;
      const dataUrl = await this._bytesToDataUrl(bytes, meta.mime);
      await this.app.assetManager.addRawAsset({ ...meta, dataUrl });
    }

    const tplBytes = map.get('templates/custom_templates.json');
    if (tplBytes) {
      const tpls = JSON.parse(new TextDecoder('utf-8').decode(tplBytes));
      for (const t of tpls) await this.app.templateManager.saveCustomTemplate(t);
    }

    delete projData.assetManifest;
    return projData;
  }

  async importComicProj(file) {
    return this.importLcp(file);
  }
}
